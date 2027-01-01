import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  BUFFER_CAPACITY_OPTIONS,
  DEFAULT_BUFFER_CAPACITY,
  DEFAULT_DROP_THRESHOLD_MS,
  DEFAULT_MAX_INTERVAL_MS,
  DEFAULT_MIN_INTERVAL_MS,
  DEFAULT_SLIDING_WINDOW,
  DROP_THRESHOLD_OPTIONS,
  LOAD_LEVEL_CONFIGS,
  LOAD_LEVEL_ORDER,
  SLIDING_WINDOW_OPTIONS,
  computeFpsReportStats,
  formatFpsReport,
  formatNumberSafe,
  getLoadLevelConfig,
  isRafAvailable,
  pushFrameInterval,
  type LoadComparisonEntry,
  type LoadLevel,
} from '../../lib/fpsTest'
import {
  Activity,
  AlertTriangle,
  BarChart2,
  Check,
  Copy,
  EyeOff,
  Flame,
  Info,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react'

interface LocaleText {
  privacyNote: string
  capNotice: string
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
  copyReportBtn: string
  copiedBtn: string
  dropThresholdLabel: string
  bufferLabel: string
  slidingWindowLabel: string
  framesUnit: string
  loadSectionTitle: string
  loadSectionDesc: string
  loadNames: Record<LoadLevel, string>
  loadDescs: Record<LoadLevel, string>
  loadElementsLabel: string
  stageIdleHint: string
  currentFpsLabel: string
  slidingFpsLabel: string
  overallAvgLabel: string
  onePercentLowLabel: string
  onePercentLowHint: string
  droppedFramesLabel: string
  frameStatsTitle: string
  avgFrameTimeLabel: string
  medianFrameTimeLabel: string
  p95FrameTimeLabel: string
  minFrameTimeLabel: string
  maxFrameTimeLabel: string
  jitterLabel: string
  smoothnessLabel: string
  fpsRangeLabel: string
  validSamplesLabel: string
  filteredStatsLabel: string
  trendTitle: string
  trendEmpty: string
  trendLegendLine: string
  trendLegendMedian: string
  trendLegendThreshold: string
  histogramTitle: string
  histogramEmpty: string
  histogramBucketCol: string
  histogramCountCol: string
  histogramShareCol: string
  comparisonTitle: string
  comparisonDesc: string
  comparisonLoadCol: string
  comparisonSamplesCol: string
  comparisonAvgCol: string
  comparisonLowCol: string
  comparisonP95Col: string
  comparisonDropsCol: string
  comparisonEmpty: string
  notesTitle: string
  notes: { title: string; body: string }[]
}

const TEXT: Record<Language, LocaleText> = {
  'zh-CN': {
    privacyNote: '100% 浏览器本地运行，零上传、零外部素材、零持久化（数据仅存当前内存，不写入 localStorage）。',
    capNotice: '提示：本工具测量的是本机浏览器实际渲染帧率（FPS），通常受显示器刷新率上限（VSync）及省电策略限制，不同于显示器硬件刷新率估算。',
    rafUnsupportedTitle: '当前浏览器不支持 requestAnimationFrame',
    rafUnsupportedDesc: '无法进行实时渲染帧率采样。请更换或升级至现代浏览器（Chrome / Edge / Firefox / Safari）。',
    autoPausedTitle: '标签页切至后台，已自动暂停采样',
    autoPausedDesc: '隐藏标签页会被浏览器节流，已自动暂停以避免异常长帧污染统计。切回后点击「继续」恢复。',
    statusRunning: '实时采样中',
    statusPaused: '已暂停',
    statusIdle: '未开始',
    startBtn: '开始测试',
    resumeBtn: '继续',
    pauseBtn: '暂停',
    resetBtn: '重置',
    copyReportBtn: '复制报告',
    copiedBtn: '已复制',
    dropThresholdLabel: '掉帧阈值',
    bufferLabel: '缓冲上限',
    slidingWindowLabel: '滑动窗口',
    framesUnit: '帧',
    loadSectionTitle: '渲染负载档位对比',
    loadSectionDesc: '在纯前端 Canvas 上动态绘制不同数量的旋转几何体与阴影层，对比轻/中/重负载下的实际帧率与帧时间抖动。',
    loadNames: {
      none: '无负载',
      light: '轻度',
      medium: '中度',
      heavy: '重度',
    },
    loadDescs: {
      none: '空载基线（仅统计 rAF 回调节奏）',
      light: '48 个几何元素 + 2 组轨道线',
      medium: '180 个多层元素 + 阴影模糊 + 6 组轨道',
      heavy: '480 个高复杂度元素 + 重阴影 + 12 组轨道',
    },
    loadElementsLabel: '个元素',
    stageIdleHint: '切换至轻/中/重档位并运行测试即可观察实时渲染负载画面',
    currentFpsLabel: '当前瞬时 FPS',
    slidingFpsLabel: '滑动平均 FPS',
    overallAvgLabel: '整体平均',
    onePercentLowLabel: '1% Low FPS',
    onePercentLowHint: '最慢 1% 帧的平均折算帧率（反映卡顿下限）',
    droppedFramesLabel: '掉帧计数',
    frameStatsTitle: '帧时间分布与稳定性统计',
    avgFrameTimeLabel: '平均帧时间',
    medianFrameTimeLabel: '中位帧时间',
    p95FrameTimeLabel: 'P95 帧时间',
    minFrameTimeLabel: '最小帧时间',
    maxFrameTimeLabel: '最大帧时间',
    jitterLabel: '抖动（标准差）',
    smoothnessLabel: '流畅度评分',
    fpsRangeLabel: 'FPS 范围（最低–最高）',
    validSamplesLabel: '有效样本数',
    filteredStatsLabel: '已过滤（非法 / 倒序 / 零间隔 / 异常）',
    trendTitle: '帧时间实时走势图 (ms)',
    trendEmpty: '点击「开始测试」后将实时绘制最近帧时间曲线',
    trendLegendLine: '帧时间 (ms)',
    trendLegendMedian: '中位数',
    trendLegendThreshold: '掉帧阈值',
    histogramTitle: '帧时间区间分布',
    histogramEmpty: '暂无有效样本数据',
    histogramBucketCol: '区间',
    histogramCountCol: '帧数',
    histogramShareCol: '占比',
    comparisonTitle: '各负载档位实测对比（仅内存）',
    comparisonDesc: '每切换一次负载档位，自动保留上一档位的采样快照（刷新即清空），方便直观比较掉帧与 1% Low 变化。',
    comparisonLoadCol: '档位',
    comparisonSamplesCol: '样本',
    comparisonAvgCol: '平均 FPS',
    comparisonLowCol: '1% Low',
    comparisonP95Col: 'P95 (ms)',
    comparisonDropsCol: '掉帧 (率)',
    comparisonEmpty: '在不同档位各采集几秒后，对比记录将自动显示在这里。',
    notesTitle: '指标说明与注意事项',
    notes: [
      {
        title: '受限于显示器刷新率上限',
        body: '浏览器通常按屏幕 VSync 节奏触发 requestAnimationFrame。在 60Hz 屏幕上，无负载时的渲染帧率上限约为 60 FPS；这并不代表你的 GPU 性能只有 60 FPS。',
      },
      {
        title: '为什么需要关注 1% Low FPS 与 P95？',
        body: '平均帧率相近时，如果 1% Low FPS 明显偏低或 P95 帧时间飙升，说明渲染过程中出现周期性卡顿或掉帧，实际观感仍会不流畅。',
      },
      {
        title: '与「刷新率测试」的区别',
        body: '本工具专注于测量真实渲染负载（无/轻/中/重）下的实际 FPS、帧时间分布直方图与 1% Low 稳定性；如需估算显示器硬件 Hz 档位及平滑运动条对照，可使用「刷新率测试」工具。',
      },
      {
        title: '影响准确度的常见因素',
        body: '省电模式、笔记本电池供电、浏览器后台标签页节流、开启过多标签页或硬件加速被禁用，都会显著拉低实测帧率。',
      },
    ],
  },
  'en-US': {
    privacyNote: '100% local in your browser — zero uploads, zero external assets, and zero persistence (in-memory only, no localStorage).',
    capNotice: 'Note: This tool measures your browser’s actual rendering FPS, which is typically capped by your display’s refresh rate (VSync) and power-saving settings.',
    rafUnsupportedTitle: 'requestAnimationFrame is not supported',
    rafUnsupportedDesc: 'Live rendering FPS sampling is unavailable. Please upgrade or switch to a modern browser (Chrome, Edge, Firefox, Safari).',
    autoPausedTitle: 'Paused automatically while tab is hidden',
    autoPausedDesc: 'Browsers throttle hidden tabs. Sampling paused automatically to keep bogus long gaps out of your stats. Click Resume to continue.',
    statusRunning: 'Sampling',
    statusPaused: 'Paused',
    statusIdle: 'Idle',
    startBtn: 'Start Test',
    resumeBtn: 'Resume',
    pauseBtn: 'Pause',
    resetBtn: 'Reset',
    copyReportBtn: 'Copy Report',
    copiedBtn: 'Copied',
    dropThresholdLabel: 'Drop Threshold',
    bufferLabel: 'Buffer Cap',
    slidingWindowLabel: 'Sliding Window',
    framesUnit: 'frames',
    loadSectionTitle: 'Rendering Load Comparison',
    loadSectionDesc: 'Draws varying numbers of rotating procedural shapes and shadow layers on a local Canvas to compare real FPS and frame-time jitter across loads.',
    loadNames: {
      none: 'None',
      light: 'Light',
      medium: 'Medium',
      heavy: 'Heavy',
    },
    loadDescs: {
      none: 'Idle baseline (measures rAF cadence only)',
      light: '48 geometric elements + 2 orbit rings',
      medium: '180 layered elements + shadow blur + 6 rings',
      heavy: '480 complex elements + heavy shadows + 12 rings',
    },
    loadElementsLabel: 'elements',
    stageIdleHint: 'Select Light, Medium, or Heavy and start the test to visualize rendering load',
    currentFpsLabel: 'Instant FPS',
    slidingFpsLabel: 'Sliding Avg FPS',
    overallAvgLabel: 'Overall Avg',
    onePercentLowLabel: '1% Low FPS',
    onePercentLowHint: 'Average FPS of the slowest 1% frames (reflects stutter floor)',
    droppedFramesLabel: 'Dropped Frames',
    frameStatsTitle: 'Frame Time & Stability Stats',
    avgFrameTimeLabel: 'Mean Frame Time',
    medianFrameTimeLabel: 'Median Frame Time',
    p95FrameTimeLabel: 'P95 Frame Time',
    minFrameTimeLabel: 'Min Frame Time',
    maxFrameTimeLabel: 'Max Frame Time',
    jitterLabel: 'Jitter (Std Dev)',
    smoothnessLabel: 'Smoothness Score',
    fpsRangeLabel: 'FPS Range (Min–Max)',
    validSamplesLabel: 'Valid Samples',
    filteredStatsLabel: 'Filtered (invalid / out-of-order / zero / outlier)',
    trendTitle: 'Live Frame Time Trend (ms)',
    trendEmpty: 'Click Start Test to plot live frame-time samples',
    trendLegendLine: 'Frame time (ms)',
    trendLegendMedian: 'Median',
    trendLegendThreshold: 'Drop threshold',
    histogramTitle: 'Frame Time Distribution',
    histogramEmpty: 'No valid samples yet',
    histogramBucketCol: 'Bucket',
    histogramCountCol: 'Frames',
    histogramShareCol: 'Share',
    comparisonTitle: 'Load Level Snapshots (In-Memory Only)',
    comparisonDesc: 'Switching load levels saves the previous level’s snapshot in memory (cleared on refresh) so you can compare FPS, 1% Low, and frame drops.',
    comparisonLoadCol: 'Load',
    comparisonSamplesCol: 'Samples',
    comparisonAvgCol: 'Avg FPS',
    comparisonLowCol: '1% Low',
    comparisonP95Col: 'P95 (ms)',
    comparisonDropsCol: 'Drops (%)',
    comparisonEmpty: 'Switch between load levels after sampling a few seconds to build a side-by-side comparison.',
    notesTitle: 'Understanding the Metrics',
    notes: [
      {
        title: 'Capped by display refresh rate',
        body: 'Browsers pace requestAnimationFrame with display VSync. On a 60Hz monitor, an idle baseline caps around 60 FPS even on very fast hardware.',
      },
      {
        title: 'Why 1% Low FPS and P95 matter',
        body: 'Two runs can share the same average FPS while feeling completely different. Low 1% Low FPS or high P95 frame times expose micro-stutters and frame pacing drops.',
      },
      {
        title: 'How this differs from Refresh Rate Test',
        body: 'This tool focuses on actual rendering FPS under selectable loads (None/Light/Medium/Heavy), frame-time distribution histograms, and 1% Low stability. Use Refresh Rate Test to estimate monitor Hz tiers.',
      },
      {
        title: 'Factors that affect results',
        body: 'Power-saving modes, battery operation, occluded/background tabs, disabled hardware acceleration, or heavy background apps can all lower measured FPS.',
      },
    ],
  },
  'ja-JP': {
    privacyNote: '100% ブラウザ内でローカル動作。外部送信・外部素材・localStorage 保存なし（メモリ内のみ保持）。',
    capNotice: '注意：本ツールはローカルブラウザの実際の描画 FPS を計測します。通常はディスプレイのリフレッシュレート上限（VSync）や省電力設定の影響を受けます。',
    rafUnsupportedTitle: 'requestAnimationFrame に非対応のブラウザです',
    rafUnsupportedDesc: 'リアルタイムの FPS 計測が利用できません。Chrome / Edge / Firefox / Safari などの最新ブラウザでお試しください。',
    autoPausedTitle: 'タブが非表示になったため自動一時停止しました',
    autoPausedDesc: '非表示タブでは描画が制限されるため、異常な長間隔の混入を防ぐよう自動停止しました。「再開」を押して計測を続けてください。',
    statusRunning: '計測中',
    statusPaused: '一時停止',
    statusIdle: '待機中',
    startBtn: 'テスト開始',
    resumeBtn: '再開',
    pauseBtn: '一時停止',
    resetBtn: 'リセット',
    copyReportBtn: 'レポートをコピー',
    copiedBtn: 'コピー済み',
    dropThresholdLabel: 'ドロップ閾値',
    bufferLabel: 'バッファ上限',
    slidingWindowLabel: '移動平均窓',
    framesUnit: 'フレーム',
    loadSectionTitle: '描画負荷レベル比較',
    loadSectionDesc: 'ローカル Canvas 上に回転する図形やシャドウ層を描画し、負荷（なし／軽／中／重）ごとの実測 FPS とフレーム時間の揺れを比較できます。',
    loadNames: {
      none: '負荷なし',
      light: '軽負荷',
      medium: '中負荷',
      heavy: '重負荷',
    },
    loadDescs: {
      none: 'ベースライン（rAF コールバック間隔のみ）',
      light: '図形 48 個＋軌道リング 2 本',
      medium: '多層図形 180 個＋影ぼかし＋軌道 6 本',
      heavy: '高負荷図形 480 個＋強シャドウ＋軌道 12 本',
    },
    loadElementsLabel: '要素',
    stageIdleHint: '軽／中／重の負荷を選んでテストを開始すると描画負荷プレビューが表示されます',
    currentFpsLabel: '現在 FPS（瞬間値）',
    slidingFpsLabel: '移動平均 FPS',
    overallAvgLabel: '全体平均',
    onePercentLowLabel: '1% Low FPS',
    onePercentLowHint: '最も遅い 1% フレームの平均換算 FPS（カクつき下限の指標）',
    droppedFramesLabel: 'フレーム落ち',
    frameStatsTitle: 'フレーム時間・安定性統計',
    avgFrameTimeLabel: '平均フレーム時間',
    medianFrameTimeLabel: '中央値フレーム時間',
    p95FrameTimeLabel: 'P95 フレーム時間',
    minFrameTimeLabel: '最小フレーム時間',
    maxFrameTimeLabel: '最大フレーム時間',
    jitterLabel: 'ジッター（標準偏差）',
    smoothnessLabel: '滑らかさスコア',
    fpsRangeLabel: 'FPS 範囲（最小–最大）',
    validSamplesLabel: '有効サンプル数',
    filteredStatsLabel: '除外（無効 / 逆順 / 0間隔 / 外れ値）',
    trendTitle: 'フレーム時間リアルタイム推移 (ms)',
    trendEmpty: '「テスト開始」をクリックするとフレーム時間グラフを描画します',
    trendLegendLine: 'フレーム時間 (ms)',
    trendLegendMedian: '中央値',
    trendLegendThreshold: 'ドロップ閾値',
    histogramTitle: 'フレーム時間分布ヒストグラム',
    histogramEmpty: '有効なサンプルがまだありません',
    histogramBucketCol: '区間',
    histogramCountCol: 'フレーム数',
    histogramShareCol: '割合',
    comparisonTitle: '負荷レベル別スナップショット（メモリのみ）',
    comparisonDesc: '負荷を切り替えると直前の結果をメモリ内に記録（再読み込みで消去）し、FPS や 1% Low の違いを比較できます。',
    comparisonLoadCol: '負荷',
    comparisonSamplesCol: 'サンプル',
    comparisonAvgCol: '平均 FPS',
    comparisonLowCol: '1% Low',
    comparisonP95Col: 'P95 (ms)',
    comparisonDropsCol: 'ドロップ (%)',
    comparisonEmpty: '各負荷レベルで数秒計測してから切り替えると、比較一覧がここに表示されます。',
    notesTitle: '指標の見方と注意点',
    notes: [
      {
        title: 'モニターのリフレッシュレート上限に影響されます',
        body: 'requestAnimationFrame は原則ディスプレイの VSync に同期します。60Hz 環境では負荷なしでも約 60 FPS が上限になります。',
      },
      {
        title: '1% Low FPS と P95 が重要な理由',
        body: '平均 FPS が高くても 1% Low が極端に低い、または P95 が高い場合は体感上のカクつきや引っ掛かりが生じやすくなります。',
      },
      {
        title: '「リフレッシュレートテスト」との違い',
        body: '本ツールは描画負荷（なし／軽／中／重）での実測 FPS・フレーム時間分布・1% Low の比較に特化しています。モニターの Hz 推定は「リフレッシュレートテスト」をご利用ください。',
      },
      {
        title: '計測結果に影響する要因',
        body: '省電力モード・バッテリー駆動・バックグラウンドタブの制限・ハードウェアアクセラレーション無効化などにより数値が低下することがあります。',
      },
    ],
  },
}

interface ParticleSeed {
  orbitRatio: number
  phase: number
  speed: number
  radius: number
  sides: number
  hue: number
}

function createParticleSeeds(count: number): ParticleSeed[] {
  const seeds: ParticleSeed[] = []
  let state = 1337
  const nextRand = () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 0xffffffff
  }
  for (let i = 0; i < count; i += 1) {
    seeds.push({
      orbitRatio: 0.12 + nextRand() * 0.82,
      phase: nextRand() * Math.PI * 2,
      speed: (0.4 + nextRand() * 1.4) * (nextRand() > 0.5 ? 1 : -1),
      radius: 4 + nextRand() * 10,
      sides: 3 + Math.floor(nextRand() * 4),
      hue: Math.floor((i * 37) % 360),
    })
  }
  return seeds
}

const MAX_SEEDS = createParticleSeeds(LOAD_LEVEL_CONFIGS.heavy.particleCount)

function drawPolygon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  sides: number,
  rotation: number,
) {
  ctx.beginPath()
  for (let i = 0; i < sides; i += 1) {
    const angle = rotation + (i * Math.PI * 2) / sides
    const x = cx + Math.cos(angle) * radius
    const y = cy + Math.sin(angle) * radius
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
}

function drawLoadScene(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  loadLevel: LoadLevel,
  timeSec: number,
) {
  const cfg = getLoadLevelConfig(loadLevel)
  ctx.clearRect(0, 0, width, height)

  const grad = ctx.createLinearGradient(0, 0, width, height)
  grad.addColorStop(0, '#0f172a')
  grad.addColorStop(1, '#1e293b')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, width, height)

  if (cfg.particleCount === 0) {
    return
  }

  const cx = width / 2
  const cy = height / 2
  const maxR = Math.min(width, height) * 0.46

  // Orbit rings
  ctx.save()
  ctx.lineWidth = 1
  for (let r = 1; r <= cfg.orbitRings; r += 1) {
    const radius = (maxR * r) / cfg.orbitRings
    ctx.strokeStyle = `hsla(${(r * 35 + timeSec * 20) % 360}, 70%, 65%, 0.18)`
    ctx.beginPath()
    ctx.ellipse(
      cx,
      cy,
      radius,
      radius * (0.65 + 0.15 * Math.sin(timeSec * 0.6 + r)),
      timeSec * 0.15 * (r % 2 === 0 ? 1 : -1),
      0,
      Math.PI * 2,
    )
    ctx.stroke()
  }
  ctx.restore()

  // Procedural animated polygons
  const count = Math.min(cfg.particleCount, MAX_SEEDS.length)
  for (let i = 0; i < count; i += 1) {
    const p = MAX_SEEDS[i]
    const angle = p.phase + timeSec * p.speed
    const px = cx + Math.cos(angle) * (maxR * p.orbitRatio)
    const py = cy + Math.sin(angle * 1.15) * (maxR * p.orbitRatio * 0.72)
    const hue = (p.hue + timeSec * 40) % 360

    ctx.save()
    if (cfg.shadowBlur > 0) {
      ctx.shadowBlur = cfg.shadowBlur
      ctx.shadowColor = `hsla(${hue}, 90%, 60%, 0.7)`
    }

    for (let layer = 0; layer < cfg.layers; layer += 1) {
      const layerScale = 1 - layer * 0.25
      drawPolygon(
        ctx,
        px,
        py,
        p.radius * layerScale,
        p.sides,
        timeSec * (1.2 + layer * 0.6) + p.phase,
      )
      ctx.fillStyle = `hsla(${(hue + layer * 25) % 360}, 85%, ${55 + layer * 8}%, ${0.65 - layer * 0.15})`
      ctx.fill()
      if (cfg.strokeComplexity >= 6) {
        ctx.strokeStyle = `hsla(${(hue + 90) % 360}, 95%, 85%, 0.35)`
        ctx.lineWidth = 0.8
        ctx.stroke()
      }
    }
    ctx.restore()
  }
}

const CHART_W = 760
const CHART_H = 190
const PAD_L = 44
const PAD_R = 14
const PAD_T = 16
const PAD_B = 24

export default function FpsTest() {
  const { language } = useI18n()
  const txt = TEXT[language] ?? TEXT['zh-CN']

  const rafSupported = useMemo(() => isRafAvailable(), [])
  const [loadLevel, setLoadLevel] = useState<LoadLevel>('none')
  const [dropThresholdMs, setDropThresholdMs] = useState<number>(DEFAULT_DROP_THRESHOLD_MS)
  const [bufferCapacity, setBufferCapacity] = useState<number>(DEFAULT_BUFFER_CAPACITY)
  const [slidingWindow, setSlidingWindow] = useState<number>(DEFAULT_SLIDING_WINDOW)
  const [isRunning, setIsRunning] = useState<boolean>(false)
  const [autoPausedByHidden, setAutoPausedByHidden] = useState<boolean>(false)
  const [copied, setCopied] = useState<boolean>(false)

  const [intervals, setIntervals] = useState<number[]>([])
  const [counters, setCounters] = useState({
    invalidCount: 0,
    outOfOrderCount: 0,
    zeroDeltaCount: 0,
    outlierCount: 0,
  })
  const [snapshots, setSnapshots] = useState<Partial<Record<LoadLevel, LoadComparisonEntry>>>({})

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const rafIdRef = useRef<number | null>(null)
  const lastTsRef = useRef<number | null>(null)
  const startTsRef = useRef<number>(0)
  const lastCommitTsRef = useRef<number>(0)
  const intervalsRef = useRef<number[]>([])
  const countersRef = useRef({
    invalidCount: 0,
    outOfOrderCount: 0,
    zeroDeltaCount: 0,
    outlierCount: 0,
  })
  const loadLevelRef = useRef<LoadLevel>(loadLevel)
  const bufferCapRef = useRef<number>(bufferCapacity)
  const dropThresholdRef = useRef<number>(dropThresholdMs)
  const slidingWindowRef = useRef<number>(slidingWindow)

  useEffect(() => {
    loadLevelRef.current = loadLevel
  }, [loadLevel])

  useEffect(() => {
    bufferCapRef.current = bufferCapacity
    if (intervalsRef.current.length > bufferCapacity) {
      intervalsRef.current = intervalsRef.current.slice(-bufferCapacity)
      setIntervals([...intervalsRef.current])
    }
  }, [bufferCapacity])

  useEffect(() => {
    dropThresholdRef.current = dropThresholdMs
  }, [dropThresholdMs])

  useEffect(() => {
    slidingWindowRef.current = slidingWindow
  }, [slidingWindow])

  const stopLoop = useCallback(() => {
    if (rafIdRef.current !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafIdRef.current)
      rafIdRef.current = null
    }
    lastTsRef.current = null
    lastCommitTsRef.current = 0
  }, [])

  // Clear canvas neatly when idle on 'none'
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    if (!isRunning) {
      drawLoadScene(ctx, canvas.width, canvas.height, loadLevel, 0.8)
    }
  }, [isRunning, loadLevel])

  // Auto-pause on tab hide to prevent distorted background deltas
  useEffect(() => {
    if (typeof document === 'undefined') return
    const onVisibility = () => {
      if (document.hidden) {
        stopLoop()
        setIsRunning(prev => {
          if (prev) setAutoPausedByHidden(true)
          return false
        })
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [stopLoop])

  // Main requestAnimationFrame measurement & procedural render loop
  useEffect(() => {
    if (!isRunning || !rafSupported) {
      stopLoop()
      return
    }
    let cancelled = false

    const tick = (ts: number) => {
      if (cancelled) return
      if (startTsRef.current === 0) startTsRef.current = ts
      const timeSec = (ts - startTsRef.current) / 1000

      // Render load scene on local Canvas
      const canvas = canvasRef.current
      if (canvas) {
        const ctx = canvas.getContext('2d')
        if (ctx) {
          drawLoadScene(ctx, canvas.width, canvas.height, loadLevelRef.current, timeSec)
        }
      }

      const prevTs = lastTsRef.current
      if (typeof ts !== 'number' || !Number.isFinite(ts)) {
        countersRef.current.invalidCount += 1
      } else if (prevTs === null) {
        lastTsRef.current = ts
      } else {
        const delta = ts - prevTs
        if (!Number.isFinite(delta)) {
          countersRef.current.invalidCount += 1
        } else if (delta < 0) {
          countersRef.current.outOfOrderCount += 1
        } else if (delta === 0) {
          countersRef.current.zeroDeltaCount += 1
        } else {
          lastTsRef.current = ts
          if (delta < DEFAULT_MIN_INTERVAL_MS || delta > DEFAULT_MAX_INTERVAL_MS) {
            countersRef.current.outlierCount += 1
          } else {
            intervalsRef.current = pushFrameInterval(
              intervalsRef.current,
              delta,
              bufferCapRef.current,
            )
          }
        }
      }

      // Throttle UI updates (~10 Hz) so React renders don't pollute measurements
      if (lastCommitTsRef.current === 0 || ts - lastCommitTsRef.current >= 100) {
        lastCommitTsRef.current = ts
        setIntervals([...intervalsRef.current])
        setCounters({ ...countersRef.current })
      }

      rafIdRef.current = requestAnimationFrame(tick)
    }

    rafIdRef.current = requestAnimationFrame(tick)
    return () => {
      cancelled = true
      stopLoop()
    }
  }, [isRunning, rafSupported, stopLoop])

  const stats = useMemo(
    () =>
      computeFpsReportStats(
        {
          intervals,
          invalidCount: counters.invalidCount,
          outOfOrderCount: counters.outOfOrderCount,
          zeroDeltaCount: counters.zeroDeltaCount,
          outlierCount: counters.outlierCount,
        },
        {
          slidingWindow,
          dropThresholdMs,
          maxCapacity: bufferCapacity,
          filterOutliers: false,
        },
      ),
    [intervals, counters, slidingWindow, dropThresholdMs, bufferCapacity],
  )

  const recordCurrentSnapshot = useCallback(() => {
    const current = intervalsRef.current
    if (current.length < 10) return
    const snapStats = computeFpsReportStats(
      { intervals: current, ...countersRef.current },
      {
        slidingWindow: slidingWindowRef.current,
        dropThresholdMs: dropThresholdRef.current,
        maxCapacity: bufferCapRef.current,
        filterOutliers: false,
      },
    )
    const level = loadLevelRef.current
    setSnapshots(prev => ({
      ...prev,
      [level]: {
        loadLevel: level,
        sampleCount: snapStats.sampleCount,
        avgFps: snapStats.avgFps,
        onePercentLowFps: snapStats.onePercentLowFps,
        p95FrameTimeMs: snapStats.p95FrameTimeMs,
        dropCount: snapStats.dropCount,
        dropRatePercent: snapStats.dropRatePercent,
      },
    }))
  }, [])

  const handleLoadChange = useCallback(
    (nextLevel: LoadLevel) => {
      if (nextLevel === loadLevelRef.current) return
      recordCurrentSnapshot()
      intervalsRef.current = []
      countersRef.current = {
        invalidCount: 0,
        outOfOrderCount: 0,
        zeroDeltaCount: 0,
        outlierCount: 0,
      }
      lastTsRef.current = null
      lastCommitTsRef.current = 0
      setIntervals([])
      setCounters({ ...countersRef.current })
      setLoadLevel(nextLevel)
    },
    [recordCurrentSnapshot],
  )

  const handleToggleRun = useCallback(() => {
    if (!rafSupported) return
    setAutoPausedByHidden(false)
    setIsRunning(prev => {
      if (prev) {
        recordCurrentSnapshot()
      }
      return !prev
    })
  }, [rafSupported, recordCurrentSnapshot])

  const handleReset = useCallback(() => {
    stopLoop()
    setIsRunning(false)
    setAutoPausedByHidden(false)
    intervalsRef.current = []
    countersRef.current = {
      invalidCount: 0,
      outOfOrderCount: 0,
      zeroDeltaCount: 0,
      outlierCount: 0,
    }
    startTsRef.current = 0
    setIntervals([])
    setCounters({ ...countersRef.current })
    setSnapshots({})
  }, [stopLoop])

  const handleCopyReport = useCallback(async () => {
    const report = formatFpsReport(stats, {
      language,
      loadLevel,
      loadLabel: txt.loadNames[loadLevel],
      bufferCapacity,
      slidingWindow,
    })
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(report)
        setCopied(true)
        window.setTimeout(() => setCopied(false), 1800)
      }
    } catch {
      // Clipboard may be blocked by browser policy; silently ignore
    }
  }, [stats, language, loadLevel, txt, bufferCapacity, slidingWindow])

  const totalFiltered =
    stats.invalidCount + stats.outOfOrderCount + stats.zeroDeltaCount + stats.outlierCount
  const hasSamples = intervals.length > 0

  const statusText = isRunning
    ? txt.statusRunning
    : hasSamples
      ? txt.statusPaused
      : txt.statusIdle

  const statusDotClass = isRunning
    ? 'bg-emerald-500 animate-pulse'
    : hasSamples
      ? 'bg-amber-500'
      : 'bg-gray-400'

  // SVG trend line geometry
  const plotW = CHART_W - PAD_L - PAD_R
  const plotH = CHART_H - PAD_T - PAD_B
  const chartModel = useMemo(() => {
    const visible = intervals.slice(-180)
    if (visible.length === 0) {
      return {
        visible: [] as number[],
        maxY: Math.max(40, dropThresholdMs * 1.4),
        points: '',
        medianY: null as number | null,
        thresholdY: null as number | null,
      }
    }
    const maxSample = Math.max(...visible)
    const maxY = Math.max(25, Math.ceil(Math.max(maxSample, dropThresholdMs * 1.25) / 5) * 5)
    const toY = (ms: number) => PAD_T + plotH - (Math.min(ms, maxY) / maxY) * plotH
    const points = visible
      .map((ms, i) => {
        const x = visible.length === 1 ? PAD_L + plotW / 2 : PAD_L + (i / (visible.length - 1)) * plotW
        const y = toY(ms)
        return `${x.toFixed(1)},${y.toFixed(1)}`
      })
      .join(' ')
    return {
      visible,
      maxY,
      points,
      medianY: stats.medianFrameTimeMs > 0 ? toY(stats.medianFrameTimeMs) : null,
      thresholdY: dropThresholdMs <= maxY ? toY(dropThresholdMs) : null,
    }
  }, [intervals, dropThresholdMs, plotH, plotW, stats.medianFrameTimeMs])

  const comparisonList = LOAD_LEVEL_ORDER.map(level => snapshots[level]).filter(
    (entry): entry is LoadComparisonEntry => Boolean(entry),
  )

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Privacy & scope banners */}
        <div className="space-y-2.5">
          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200">
            <ShieldCheck className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>{txt.privacyNote}</span>
          </div>
          <div className="flex items-start gap-2.5 rounded-xl border border-sky-200 dark:border-sky-900/60 bg-sky-50/70 dark:bg-sky-950/30 px-4 py-3 text-sm text-sky-800 dark:text-sky-200">
            <Info className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>{txt.capNotice}</span>
          </div>
        </div>

        {/* Unsupported browser notice */}
        {!rafSupported && (
          <div className="flex items-start gap-2.5 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/80 dark:bg-red-950/30 px-4 py-3 text-sm text-red-800 dark:text-red-200">
            <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-semibold">{txt.rafUnsupportedTitle}</p>
              <p className="mt-0.5 opacity-90">{txt.rafUnsupportedDesc}</p>
            </div>
          </div>
        )}

        {/* Background tab auto-pause notice */}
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

        {/* Control bar */}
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
                <span>{isRunning ? txt.pauseBtn : hasSamples ? txt.resumeBtn : txt.startBtn}</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-800 dark:text-gray-200 font-medium text-sm transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{txt.resetBtn}</span>
              </button>
              <button
                type="button"
                disabled={!hasSamples}
                onClick={handleCopyReport}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-45 text-gray-800 dark:text-gray-200 font-medium text-sm transition-colors"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? txt.copiedBtn : txt.copyReportBtn}</span>
              </button>
              <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-xs font-medium text-gray-700 dark:text-gray-300">
                <span className={`w-2 h-2 rounded-full ${statusDotClass}`} />
                <span>{statusText}</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-sm">
              <label className="inline-flex items-center gap-1.5 text-gray-600 dark:text-gray-300">
                <span>{txt.dropThresholdLabel}</span>
                <select
                  value={dropThresholdMs}
                  onChange={e => setDropThresholdMs(Number(e.target.value))}
                  className="rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-2 py-1.5 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  {DROP_THRESHOLD_OPTIONS.map(opt => (
                    <option key={opt} value={opt}>
                      {opt} ms
                    </option>
                  ))}
                </select>
              </label>

              <label className="inline-flex items-center gap-1.5 text-gray-600 dark:text-gray-300">
                <span>{txt.slidingWindowLabel}</span>
                <select
                  value={slidingWindow}
                  onChange={e => setSlidingWindow(Number(e.target.value))}
                  className="rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-2 py-1.5 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  {SLIDING_WINDOW_OPTIONS.map(opt => (
                    <option key={opt} value={opt}>
                      {opt} {txt.framesUnit}
                    </option>
                  ))}
                </select>
              </label>

              <label className="inline-flex items-center gap-1.5 text-gray-600 dark:text-gray-300">
                <span>{txt.bufferLabel}</span>
                <select
                  value={bufferCapacity}
                  onChange={e => setBufferCapacity(Number(e.target.value))}
                  className="rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-2 py-1.5 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  {BUFFER_CAPACITY_OPTIONS.map(opt => (
                    <option key={opt} value={opt}>
                      {opt} {txt.framesUnit}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        </div>

        {/* Hero KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-brand-200 dark:border-brand-900/70 bg-gradient-to-br from-brand-50/80 to-white dark:from-brand-950/40 dark:to-gray-900 p-5 shadow-sm flex flex-col justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-brand-700 dark:text-brand-300">
              {txt.currentFpsLabel}
            </span>
            <div className="mt-3 flex items-baseline gap-1.5">
              <Activity className="w-6 h-6 text-brand-600 dark:text-brand-400 self-center mr-1" />
              <span className="text-4xl font-bold font-mono tracking-tight text-gray-900 dark:text-white">
                {formatNumberSafe(stats.instantFps, 1)}
              </span>
              <span className="text-sm font-medium text-gray-500 dark:text-gray-400">FPS</span>
            </div>
            <div className="mt-2.5 text-xs font-mono text-gray-500 dark:text-gray-400">
              {formatNumberSafe(stats.instantFps > 0 ? 1000 / stats.instantFps : 0, 2)} ms / frame
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm flex flex-col justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
              {txt.slidingFpsLabel}
            </span>
            <div className="mt-3 flex items-baseline gap-1.5">
              <span className="text-4xl font-bold font-mono tracking-tight text-gray-900 dark:text-white">
                {formatNumberSafe(stats.slidingAvgFps, 1)}
              </span>
              <span className="text-sm font-medium text-gray-500 dark:text-gray-400">FPS</span>
            </div>
            <div className="mt-2.5 text-xs font-mono text-gray-500 dark:text-gray-400">
              {txt.overallAvgLabel}: {formatNumberSafe(stats.avgFps, 1)} FPS
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm flex flex-col justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
              {txt.onePercentLowLabel}
            </span>
            <div className="mt-3 flex items-baseline gap-1.5">
              <span className="text-4xl font-bold font-mono tracking-tight text-gray-900 dark:text-white">
                {formatNumberSafe(stats.onePercentLowFps, 1)}
              </span>
              <span className="text-sm font-medium text-gray-500 dark:text-gray-400">FPS</span>
            </div>
            <div className="mt-2.5 text-xs text-gray-500 dark:text-gray-400">
              {txt.onePercentLowHint}
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                {txt.droppedFramesLabel}
              </span>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                &gt;{dropThresholdMs} ms
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span
                className={`text-4xl font-bold font-mono tracking-tight ${
                  stats.dropCount > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-gray-900 dark:text-white'
                }`}
              >
                {stats.dropCount}
              </span>
              <span className="text-sm font-mono text-gray-500 dark:text-gray-400">
                ({formatNumberSafe(stats.dropRatePercent, 1, true)}%)
              </span>
            </div>
            <div className="mt-2.5 text-xs font-mono text-gray-500 dark:text-gray-400">
              {txt.smoothnessLabel}: {hasSamples ? `${stats.smoothnessScore}/100` : '--'}
            </div>
          </div>
        </div>

        {/* Load stress selector & local Canvas stage */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                <Flame className="w-4 h-4 text-amber-500" />
                <span>{txt.loadSectionTitle}</span>
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{txt.loadSectionDesc}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {LOAD_LEVEL_ORDER.map(level => {
                const cfg = LOAD_LEVEL_CONFIGS[level]
                const active = loadLevel === level
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => handleLoadChange(level)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      active
                        ? 'border-brand-600 bg-brand-600 text-white'
                        : 'border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                    }`}
                  >
                    {txt.loadNames[level]} ({cfg.particleCount})
                  </button>
                )
              })}
            </div>
          </div>

          <div className="relative rounded-xl overflow-hidden border border-gray-200 dark:border-gray-800 bg-slate-900">
            <canvas
              ref={canvasRef}
              width={960}
              height={220}
              className="w-full h-[180px] sm:h-[220px] block"
            />
            <div className="absolute bottom-2.5 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
              <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-black/55 text-gray-100 backdrop-blur-sm">
                {txt.loadNames[loadLevel]} · {LOAD_LEVEL_CONFIGS[loadLevel].particleCount} {txt.loadElementsLabel} — {txt.loadDescs[loadLevel]}
              </span>
              {loadLevel === 'none' && !isRunning && (
                <span className="text-[11px] px-2.5 py-1 rounded-full bg-black/45 text-gray-300">
                  {txt.stageIdleHint}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Frame time live trend chart */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-brand-500" />
              <span>{txt.trendTitle}</span>
            </h2>
            <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-brand-500 inline-block" />
                {txt.trendLegendLine}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-emerald-500 border-t border-dashed inline-block" />
                {txt.trendLegendMedian}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-rose-500 inline-block" />
                {txt.trendLegendThreshold} ({dropThresholdMs} ms)
              </span>
            </div>
          </div>

          {chartModel.visible.length === 0 ? (
            <div className="h-[190px] rounded-xl border border-dashed border-gray-300 dark:border-gray-700 flex items-center justify-center text-sm text-gray-500 dark:text-gray-400">
              {txt.trendEmpty}
            </div>
          ) : (
            <svg
              viewBox={`0 0 ${CHART_W} ${CHART_H}`}
              className="w-full h-auto block select-none"
              role="img"
              aria-label={txt.trendTitle}
            >
              {/* Grid lines */}
              {[0, 0.25, 0.5, 0.75, 1].map(frac => {
                const y = PAD_T + plotH * (1 - frac)
                const labelVal = chartModel.maxY * frac
                return (
                  <g key={frac}>
                    <line
                      x1={PAD_L}
                      y1={y}
                      x2={CHART_W - PAD_R}
                      y2={y}
                      className="stroke-gray-200 dark:stroke-gray-800"
                      strokeWidth={1}
                    />
                    <text
                      x={PAD_L - 6}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-gray-500 dark:fill-gray-400 text-[10px] font-mono"
                    >
                      {labelVal.toFixed(0)}
                    </text>
                  </g>
                )
              })}

              {/* Median reference line */}
              {chartModel.medianY !== null && (
                <line
                  x1={PAD_L}
                  y1={chartModel.medianY}
                  x2={CHART_W - PAD_R}
                  y2={chartModel.medianY}
                  stroke="#10b981"
                  strokeWidth={1.2}
                  strokeDasharray="4 4"
                />
              )}

              {/* Drop threshold line */}
              {chartModel.thresholdY !== null && (
                <line
                  x1={PAD_L}
                  y1={chartModel.thresholdY}
                  x2={CHART_W - PAD_R}
                  y2={chartModel.thresholdY}
                  stroke="#f43f5e"
                  strokeWidth={1.4}
                  strokeDasharray="6 3"
                />
              )}

              {/* Frame time polyline */}
              <polyline
                fill="none"
                stroke="#6366f1"
                strokeWidth={1.8}
                strokeLinejoin="round"
                strokeLinecap="round"
                points={chartModel.points}
              />

              <text
                x={CHART_W - PAD_R}
                y={CHART_H - 6}
                textAnchor="end"
                className="fill-gray-400 text-[10px] font-mono"
              >
                {chartModel.visible.length} {txt.framesUnit}
              </text>
            </svg>
          )}
        </div>

        {/* Distribution Histogram + Detailed Stats */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Histogram */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white flex items-center gap-2 mb-4">
              <BarChart2 className="w-4 h-4 text-brand-500" />
              <span>{txt.histogramTitle}</span>
            </h2>
            {!hasSamples ? (
              <div className="py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                {txt.histogramEmpty}
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="grid grid-cols-12 text-xs font-medium text-gray-500 dark:text-gray-400 pb-1 border-b border-gray-100 dark:border-gray-800">
                  <span className="col-span-4">{txt.histogramBucketCol}</span>
                  <span className="col-span-5" />
                  <span className="col-span-3 text-right">
                    {txt.histogramCountCol} / {txt.histogramShareCol}
                  </span>
                </div>
                {stats.histogram.map(bucket => {
                  const pct = bucket.ratio * 100
                  const barColor =
                    bucket.minMs >= dropThresholdMs
                      ? 'bg-rose-500'
                      : bucket.minMs >= 18
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                  return (
                    <div key={bucket.id} className="grid grid-cols-12 items-center gap-2 text-xs">
                      <span className="col-span-4 font-mono text-gray-700 dark:text-gray-300">
                        {bucket.label}
                      </span>
                      <div className="col-span-5 h-3 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-150 ${barColor}`}
                          style={{ width: `${Math.min(100, pct).toFixed(1)}%` }}
                        />
                      </div>
                      <span className="col-span-3 text-right font-mono text-gray-600 dark:text-gray-400">
                        {bucket.count} ({pct.toFixed(1)}%)
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Detailed stats table */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-4">
              {txt.frameStatsTitle}
            </h2>
            <div className="grid grid-cols-2 gap-3 text-sm">
              {[
                { label: txt.avgFrameTimeLabel, value: `${formatNumberSafe(stats.avgFrameTimeMs, 2)} ms` },
                { label: txt.medianFrameTimeLabel, value: `${formatNumberSafe(stats.medianFrameTimeMs, 2)} ms` },
                { label: txt.p95FrameTimeLabel, value: `${formatNumberSafe(stats.p95FrameTimeMs, 2)} ms` },
                { label: txt.maxFrameTimeLabel, value: `${formatNumberSafe(stats.maxFrameTimeMs, 2)} ms` },
                { label: txt.minFrameTimeLabel, value: `${formatNumberSafe(stats.minFrameTimeMs, 2)} ms` },
                { label: txt.jitterLabel, value: `${formatNumberSafe(stats.jitterStdDevMs, 2, true)} ms` },
                {
                  label: txt.fpsRangeLabel,
                  value: `${formatNumberSafe(stats.minFps, 1)}–${formatNumberSafe(stats.maxFps, 1)}`,
                },
                { label: txt.validSamplesLabel, value: String(stats.sampleCount) },
              ].map(item => (
                <div
                  key={item.label}
                  className="rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/50 px-3 py-2.5"
                >
                  <div className="text-xs text-gray-500 dark:text-gray-400">{item.label}</div>
                  <div className="mt-1 font-mono font-semibold text-gray-900 dark:text-white">
                    {item.value}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-3 rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/50 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-gray-500 dark:text-gray-400">{txt.filteredStatsLabel}</span>
              <span className="font-mono text-gray-700 dark:text-gray-300">
                {totalFiltered} ({stats.invalidCount} / {stats.outOfOrderCount} / {stats.zeroDeltaCount} / {stats.outlierCount})
              </span>
            </div>
          </div>
        </div>

        {/* In-memory Load Comparison Table */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">
            {txt.comparisonTitle}
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 mb-4">{txt.comparisonDesc}</p>
          {comparisonList.length === 0 ? (
            <div className="text-sm text-gray-500 dark:text-gray-400 py-4 text-center border border-dashed border-gray-200 dark:border-gray-800 rounded-xl">
              {txt.comparisonEmpty}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                    <th className="py-2 pr-4 font-medium">{txt.comparisonLoadCol}</th>
                    <th className="py-2 px-3 font-medium text-right">{txt.comparisonSamplesCol}</th>
                    <th className="py-2 px-3 font-medium text-right">{txt.comparisonAvgCol}</th>
                    <th className="py-2 px-3 font-medium text-right">{txt.comparisonLowCol}</th>
                    <th className="py-2 px-3 font-medium text-right">{txt.comparisonP95Col}</th>
                    <th className="py-2 pl-3 font-medium text-right">{txt.comparisonDropsCol}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800 font-mono">
                  {comparisonList.map(entry => (
                    <tr key={entry.loadLevel}>
                      <td className="py-2.5 pr-4 font-sans font-medium text-gray-900 dark:text-white">
                        {txt.loadNames[entry.loadLevel]}
                      </td>
                      <td className="py-2.5 px-3 text-right text-gray-600 dark:text-gray-300">
                        {entry.sampleCount}
                      </td>
                      <td className="py-2.5 px-3 text-right text-gray-900 dark:text-white font-semibold">
                        {formatNumberSafe(entry.avgFps, 1)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-gray-700 dark:text-gray-200">
                        {formatNumberSafe(entry.onePercentLowFps, 1)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-gray-700 dark:text-gray-200">
                        {formatNumberSafe(entry.p95FrameTimeMs, 2)}
                      </td>
                      <td className="py-2.5 pl-3 text-right text-gray-700 dark:text-gray-200">
                        {entry.dropCount} ({formatNumberSafe(entry.dropRatePercent, 1, true)}%)
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Explanatory Notes */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-4">
            {txt.notesTitle}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {txt.notes.map(note => (
              <div
                key={note.title}
                className="rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-800/40 p-4"
              >
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white">{note.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-gray-600 dark:text-gray-400">
                  {note.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
