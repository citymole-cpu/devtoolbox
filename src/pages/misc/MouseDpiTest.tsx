import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import {
  AlertTriangle,
  Crosshair,
  Info,
  MousePointerClick,
  Move,
  RotateCcw,
  Ruler,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  DISTANCE_PRESETS,
  DEFAULT_DISTANCE_UNIT,
  DEFAULT_DISTANCE_VALUE,
  MAX_MEASUREMENT_RECORDS,
  MIN_VALID_PIXEL_DISPLACEMENT,
  calculateDpi,
  computeDpiStats,
  convertDistance,
  createMeasurementRecord,
  createTrace,
  distanceToCm,
  distanceToInches,
  formatDistance,
  formatDpi,
  formatDpiReport,
  formatPixels,
  getMetricPixels,
  parseDistanceInput,
  summarizeTrace,
  updateTrace,
  type ActiveTraceState,
  type DisplacementMetric,
  type DistanceUnit,
  type DpiInputError,
  type DpiMeasurementRecord,
  type MeasurementMode,
  type TierConfidence,
} from '../../lib/mouseDpiTest'

interface DpiLocale {
  privacyBadge: string
  privacyNote: string
  warningTitle: string
  warningBody: string
  envHint: (dpr: string) => string
  distanceLabel: string
  customInputPlaceholder: string
  unitCm: string
  unitInch: string
  distanceConvertedHint: (other: string) => string
  modeLabel: string
  modeDrag: string
  modeClick: string
  metricLabel: string
  metricStraight: string
  metricHorizontal: string
  metricPath: string
  metricDesc: Record<DisplacementMetric, string>
  errors: Record<DpiInputError, string>
  zoneIdleDrag: string
  zoneIdleClick: string
  zoneActiveDrag: string
  zoneActiveClick: string
  zoneSubHintDrag: string
  zoneSubHintClick: string
  cancelBtn: string
  clearBtn: string
  copyBtn: string
  liveDisplacement: string
  liveDpi: string
  liveDelta: (dx: string, dy: string) => string
  livePath: (px: string) => string
  tooShortNotice: string
  maxRecordsNotice: (max: number) => string
  statLatest: string
  statMean: string
  statMedian: string
  statStdDev: string
  statNearestTier: string
  statEstimateTag: string
  statRangeLabel: (min: string, max: string) => string
  statCvLabel: (cv: string) => string
  statCountLabel: (n: number) => string
  statEmpty: string
  confidenceLabels: Record<TierConfidence, string>
  deltaFromTier: (deltaPct: number) => string
  recordsTitle: string
  recordsEmpty: string
  colIndex: string
  colDpi: string
  colPixels: string
  colDistance: string
  colDelta: string
  colMeta: string
  colAction: string
  deleteOneAria: (seq: number) => string
  guideTitle: string
  guideItems: string[]
  formulaNote: string
  reportTitle: string
  reportTargetDistance: string
  reportMetric: string
  reportMode: string
  reportCount: string
  reportMean: string
  reportMedian: string
  reportMinMax: string
  reportStdDev: string
  reportCv: string
  reportNearestTier: string
  reportConfidence: string
  reportMeasurements: string
  reportDisclaimer: string
}

const LOCALES: Record<Language, DpiLocale> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 零上传零保存',
    privacyNote:
      '所有指针坐标、位移与测量记录仅在当前浏览器内存中计算，零网络请求，不写入 localStorage，不上传、不保存，刷新页面即清空。',
    warningTitle: '测量前请关闭系统鼠标加速（结果为估算值）',
    warningBody:
      'Windows 用户请关闭“提高指针精确度”（控制面板 → 鼠标 → 指针选项，速度保持默认 6/11），macOS / Linux 请关闭指针加速。浏览器指针事件受系统缩放与页面缩放影响，测得 DPI 与就近档位均为估算值。',
    envHint: (dpr) => `当前屏幕 devicePixelRatio：${dpr}（建议保持浏览器缩放 100% 沿直尺匀速移动）`,
    distanceLabel: '物理移动距离',
    customInputPlaceholder: '输入正数距离',
    unitCm: '厘米 (cm)',
    unitInch: '英寸 (in)',
    distanceConvertedHint: (other) => `≈ ${other}`,
    modeLabel: '操作方式',
    modeDrag: '按住拖动',
    modeClick: '点击起止点',
    metricLabel: '位移算法',
    metricStraight: '直线距离',
    metricHorizontal: '水平位移',
    metricPath: '累计路径',
    metricDesc: {
      straight: '√(Δx² + Δy²)，直尺略倾斜仍准确',
      horizontal: '|Δx|，忽略轻微上下抖动',
      path: '轨迹各段累加，仅作参考',
    },
    errors: {
      empty: '请输入有效的物理移动距离',
      invalid_distance: '物理距离必须是有限数字',
      negative_distance: '物理距离不能为负数',
      zero_distance: '物理距离必须大于 0',
      invalid_pixels: '像素位移数值无效',
      negative_pixels: '像素位移不能为负数',
      zero_pixels: '像素位移为 0，请沿直尺移动鼠标后再松开或点击终点',
    },
    zoneIdleDrag: '在此按住鼠标左键，沿直尺直线移动设定距离后松开',
    zoneIdleClick: '单击确定起点，沿直尺直线移动设定距离后再次单击确定终点',
    zoneActiveDrag: '正在测量… 保持匀速直线移动到目标刻度后松开',
    zoneActiveClick: '已锁定起点… 移动到目标刻度后单击锁定终点（Esc 取消）',
    zoneSubHintDrag: '可多次测量取中位数以降低手动误差',
    zoneSubHintClick: '适合不方便按住左键直移的场景',
    cancelBtn: '取消本次',
    clearBtn: '清空记录',
    copyBtn: '复制报告',
    liveDisplacement: '当前位移',
    liveDpi: '实时 DPI（估算）',
    liveDelta: (dx, dy) => `Δx ${dx} px · Δy ${dy} px`,
    livePath: (px) => `路径 ${px} px`,
    tooShortNotice: '移动距离太短（不足 1 px），未记入测量列表。',
    maxRecordsNotice: (max) => `已保留最近 ${max} 条记录，新测量会自动替换最早一条。`,
    statLatest: '最近/实时 DPI',
    statMean: '平均值',
    statMedian: '中位数',
    statStdDev: '标准差',
    statNearestTier: '就近常见档位',
    statEstimateTag: '估算值',
    statRangeLabel: (min, max) => `范围 ${min} – ${max}`,
    statCvLabel: (cv) => `变异系数 ${cv}%`,
    statCountLabel: (n) => `共 ${n} 次测量`,
    statEmpty: '完成至少 1 次测量后显示统计',
    confidenceLabels: {
      high: '匹配度高',
      medium: '接近',
      low: '偏差较大',
    },
    deltaFromTier: (pct) => `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}% 偏差`,
    recordsTitle: '测量记录',
    recordsEmpty: '暂无测量记录，在上方测试区完成一次拖动或点击起止点即可添加。',
    colIndex: '#',
    colDpi: 'DPI（估算）',
    colPixels: '位移 (px)',
    colDistance: '物理距离',
    colDelta: 'Δx / Δy',
    colMeta: '方式 / 算法',
    colAction: '操作',
    deleteOneAria: (seq) => `删除第 ${seq} 条记录`,
    guideTitle: '测量步骤与说明',
    guideItems: [
      '在桌面上放一把直尺，鼠标一侧贴紧直尺边缘以保证直线移动。',
      '选择物理移动距离（推荐 5 cm、10 cm 或 4 inch），距离越长手动误差占比越低。',
      '关闭系统鼠标加速并将浏览器缩放保持在 100%，在测试区按住拖动或点击起止点完成移动。',
      '建议重复测量 3–5 次，观察中位数与标准差来判断当前鼠标实际 DPI。',
      '本工具测得的是光标在浏览器坐标系中的像素位移换算值，受系统显示缩放与指针速度设置影响，仅作参考。',
    ],
    formulaNote: '换算公式：DPI = 像素位移 ÷ 英寸距离（1 inch = 2.54 cm）',
    reportTitle: 'DevToolBox 鼠标 DPI 测试报告（估算值）',
    reportTargetDistance: '目标物理距离',
    reportMetric: '位移算法',
    reportMode: '操作方式',
    reportCount: '有效测量次数',
    reportMean: '平均 DPI',
    reportMedian: '中位 DPI',
    reportMinMax: '最小 / 最大',
    reportStdDev: '标准差',
    reportCv: '变异系数',
    reportNearestTier: '就近常见档位（估算）',
    reportConfidence: '匹配度',
    reportMeasurements: '测量明细',
    reportDisclaimer:
      '说明：结果基于浏览器像素位移估算，请关闭系统鼠标加速（指针精确度）并在 100% 缩放下测量。零上传、零保存。',
  },
  'en-US': {
    privacyBadge: 'Client-side Only · Zero Upload & No Save',
    privacyNote:
      'All pointer coordinates, displacements, and measurement records are computed strictly in browser memory. Zero network requests, no localStorage, cleared on page reload.',
    warningTitle: 'Disable OS mouse acceleration first (estimates only)',
    warningBody:
      'On Windows, turn off "Enhance pointer precision" (Pointer Options, keep speed at default 6/11). Disable mouse acceleration on macOS/Linux. Browser pointer coordinates can be affected by display scaling and zoom, so measured DPI and nearest tiers are estimates.',
    envHint: (dpr) =>
      `Current devicePixelRatio: ${dpr} (keep browser zoom at 100% and move steadily along a ruler)`,
    distanceLabel: 'Physical move distance',
    customInputPlaceholder: 'Enter positive distance',
    unitCm: 'Centimeters (cm)',
    unitInch: 'Inches (in)',
    distanceConvertedHint: (other) => `≈ ${other}`,
    modeLabel: 'Interaction mode',
    modeDrag: 'Hold & drag',
    modeClick: 'Click start → end',
    metricLabel: 'Displacement metric',
    metricStraight: 'Straight-line',
    metricHorizontal: 'Horizontal',
    metricPath: 'Total path',
    metricDesc: {
      straight: '√(Δx² + Δy²), tolerant to slight ruler angle',
      horizontal: '|Δx|, ignores minor vertical hand drift',
      path: 'Cumulative path length, reference only',
    },
    errors: {
      empty: 'Please enter a valid physical distance',
      invalid_distance: 'Distance must be a finite number',
      negative_distance: 'Distance cannot be negative',
      zero_distance: 'Distance must be greater than 0',
      invalid_pixels: 'Pixel displacement is invalid',
      negative_pixels: 'Pixel displacement cannot be negative',
      zero_pixels: 'Displacement is 0 px — move the mouse along your ruler before finishing',
    },
    zoneIdleDrag: 'Press and hold left button here, drag straight along your ruler, then release',
    zoneIdleClick: 'Click once to set start point, move straight along your ruler, click again to finish',
    zoneActiveDrag: 'Measuring… keep moving straight to the target mark and release',
    zoneActiveClick: 'Start locked… move to the target mark and click to finish (Esc to cancel)',
    zoneSubHintDrag: 'Take multiple runs and use the median to reduce hand error',
    zoneSubHintClick: 'Helpful when holding the button steady feels awkward',
    cancelBtn: 'Cancel run',
    clearBtn: 'Clear all',
    copyBtn: 'Copy report',
    liveDisplacement: 'Displacement',
    liveDpi: 'Live DPI (est.)',
    liveDelta: (dx, dy) => `Δx ${dx} px · Δy ${dy} px`,
    livePath: (px) => `Path ${px} px`,
    tooShortNotice: 'Movement was shorter than 1 px and was not recorded.',
    maxRecordsNotice: (max) => `Showing the latest ${max} records; older entries are dropped automatically.`,
    statLatest: 'Latest / Live DPI',
    statMean: 'Mean DPI',
    statMedian: 'Median DPI',
    statStdDev: 'Std Dev',
    statNearestTier: 'Nearest Tier',
    statEstimateTag: 'Estimate',
    statRangeLabel: (min, max) => `Range ${min} – ${max}`,
    statCvLabel: (cv) => `CV ${cv}%`,
    statCountLabel: (n) => `${n} run${n === 1 ? '' : 's'}`,
    statEmpty: 'Complete at least 1 measurement to view stats',
    confidenceLabels: {
      high: 'Close match',
      medium: 'Moderate',
      low: 'Far',
    },
    deltaFromTier: (pct) => `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}% vs tier`,
    recordsTitle: 'Measurement Records',
    recordsEmpty: 'No measurements yet. Drag or click start/end points in the test area above.',
    colIndex: '#',
    colDpi: 'DPI (est.)',
    colPixels: 'Distance (px)',
    colDistance: 'Physical',
    colDelta: 'Δx / Δy',
    colMeta: 'Mode / Metric',
    colAction: 'Action',
    deleteOneAria: (seq) => `Delete record #${seq}`,
    guideTitle: 'How to Measure & Notes',
    guideItems: [
      'Place a physical ruler on your desk and slide the mouse straight along its edge.',
      'Choose a target distance (5 cm, 10 cm, or 4 in recommended). Longer moves reduce hand error.',
      'Disable OS mouse acceleration, keep browser zoom at 100%, and complete a drag or two-click move.',
      'Repeat 3–5 times and look at the median and standard deviation for a reliable estimate.',
      'This tool computes DPI from browser CSS pixel displacement; OS scaling and pointer speed settings affect the result.',
    ],
    formulaNote: 'Formula: DPI = pixels ÷ inches (1 inch = 2.54 cm)',
    reportTitle: 'DevToolBox Mouse DPI Test Report (Estimate)',
    reportTargetDistance: 'Target distance',
    reportMetric: 'Metric',
    reportMode: 'Mode',
    reportCount: 'Measurements',
    reportMean: 'Mean DPI',
    reportMedian: 'Median DPI',
    reportMinMax: 'Min / Max',
    reportStdDev: 'Std Dev',
    reportCv: 'Variation (CV)',
    reportNearestTier: 'Nearest standard tier (est.)',
    reportConfidence: 'Confidence',
    reportMeasurements: 'Records',
    reportDisclaimer:
      'Note: Estimate based on browser pixel displacement. Disable OS mouse acceleration and measure at 100% browser zoom. Zero uploads, zero storage.',
  },
  'ja-JP': {
    privacyBadge: 'ローカル実行 · 送信なし・保存なし',
    privacyNote:
      'ポインター座標・移動量・計測履歴はすべてブラウザのメモリ上でのみ処理されます。外部送信や localStorage 保存は行わず、ページ再読み込みで消去されます。',
    warningTitle: '計測前に OS のマウス加速をオフにしてください（推定値）',
    warningBody:
      'Windows は「ポインターの精度を高める」をオフ（速度は既定の 6/11）、macOS / Linux も加速をオフにしてください。ブラウザの表示倍率やズームの影響を受けるため、算出 DPI と近い定番値は推定値です。',
    envHint: (dpr) =>
      `現在の devicePixelRatio: ${dpr}（ブラウザズーム 100% で定規に沿って移動してください）`,
    distanceLabel: '物理移動距離',
    customInputPlaceholder: '正の距離を入力',
    unitCm: 'センチ (cm)',
    unitInch: 'インチ (in)',
    distanceConvertedHint: (other) => `≈ ${other}`,
    modeLabel: '操作方式',
    modeDrag: 'ドラッグ計測',
    modeClick: '始点・終点クリック',
    metricLabel: '移動量の計算',
    metricStraight: '直線距離',
    metricHorizontal: '水平移動',
    metricPath: '総移動経路',
    metricDesc: {
      straight: '√(Δx² + Δy²)、定規が少し傾いても正確',
      horizontal: '|Δx|、わずかな上下のブレを除外',
      path: '軌跡の累積長（参考値）',
    },
    errors: {
      empty: '有効な物理移動距離を入力してください',
      invalid_distance: '距離は有限の数値で入力してください',
      negative_distance: '距離に負の値は指定できません',
      zero_distance: '距離は 0 より大きい値にしてください',
      invalid_pixels: 'ピクセル移動量が無効です',
      negative_pixels: 'ピクセル移動量は負の値にできません',
      zero_pixels: '移動量が 0 px です。定規に沿って動かしてから完了してください',
    },
    zoneIdleDrag: 'ここで左ボタンを押したまま定規に沿って移動し、離して確定します',
    zoneIdleClick: '1 回目のクリックで始点を決め、定規に沿って移動して 2 回目で終点を確定します',
    zoneActiveDrag: '計測中… 目標の目盛りまでまっすぐ移動して離してください',
    zoneActiveClick: '始点を固定中… 目標の目盛りでクリックして確定（Esc でキャンセル）',
    zoneSubHintDrag: '複数回計測して中央値を見ると誤差を抑えられます',
    zoneSubHintClick: '左ボタンを押し続けにくい場合におすすめです',
    cancelBtn: 'キャンセル',
    clearBtn: '履歴をクリア',
    copyBtn: 'レポートをコピー',
    liveDisplacement: '移動量',
    liveDpi: 'リアルタイム DPI（推定）',
    liveDelta: (dx, dy) => `Δx ${dx} px · Δy ${dy} px`,
    livePath: (px) => `経路 ${px} px`,
    tooShortNotice: '移動量が 1 px 未満のため記録しませんでした。',
    maxRecordsNotice: (max) => `最新 ${max} 件を保持し、古い記録は自動的に置き換えられます。`,
    statLatest: '最新 / リアルタイム DPI',
    statMean: '平均 DPI',
    statMedian: '中央値 DPI',
    statStdDev: '標準偏差',
    statNearestTier: '近い定番 DPI',
    statEstimateTag: '推定値',
    statRangeLabel: (min, max) => `範囲 ${min} – ${max}`,
    statCvLabel: (cv) => `変動係数 ${cv}%`,
    statCountLabel: (n) => `${n} 回計測`,
    statEmpty: '1 回以上計測すると統計を表示します',
    confidenceLabels: {
      high: '一致度高',
      medium: '近い',
      low: '乖離あり',
    },
    deltaFromTier: (pct) => `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}% 差`,
    recordsTitle: '計測履歴',
    recordsEmpty: 'まだ記録がありません。上のテストエリアでドラッグまたは始点・終点クリックを行ってください。',
    colIndex: '#',
    colDpi: 'DPI（推定）',
    colPixels: '移動量 (px)',
    colDistance: '物理距離',
    colDelta: 'Δx / Δy',
    colMeta: '方式 / 計算',
    colAction: '操作',
    deleteOneAria: (seq) => `${seq} 件目の記録を削除`,
    guideTitle: '計測手順と注意点',
    guideItems: [
      '机に定規を置き、マウスの側面を沿わせてまっすぐ動かします。',
      '物理距離（5 cm / 10 cm / 4 in 推奨）を選びます。距離が長いほど手動誤差が小さくなります。',
      'OS のマウス加速をオフにし、ブラウザズーム 100% でドラッグまたは 2 点クリックで計測します。',
      '3〜5 回繰り返して中央値と標準偏差を確認すると目安が安定します。',
      'ブラウザの CSS ピクセル移動量から算出するため、OS の表示スケールやポインター速度設定の影響を受けます。',
    ],
    formulaNote: '計算式：DPI = ピクセル移動量 ÷ インチ距離（1 inch = 2.54 cm）',
    reportTitle: 'DevToolBox マウス DPI テストレポート（推定値）',
    reportTargetDistance: '目標物理距離',
    reportMetric: '移動量の計算',
    reportMode: '操作方式',
    reportCount: '有効計測回数',
    reportMean: '平均 DPI',
    reportMedian: '中央値 DPI',
    reportMinMax: '最小 / 最大',
    reportStdDev: '標準偏差',
    reportCv: '変動係数',
    reportNearestTier: '近い定番 DPI（推定）',
    reportConfidence: '一致度',
    reportMeasurements: '計測明細',
    reportDisclaimer:
      '注記：ブラウザのピクセル移動量に基づく推定値です。OS のマウス加速をオフにし、ズーム 100% で計測してください。外部送信・保存なし。',
  },
}

const CONFIDENCE_STYLES: Record<TierConfidence, string> = {
  high: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  medium: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  low: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
}

export default function MouseDpiTest() {
  const { language } = useI18n()
  const copy = LOCALES[language] ?? LOCALES['zh-CN']

  const [distanceInput, setDistanceInput] = useState<string>(String(DEFAULT_DISTANCE_VALUE))
  const [unit, setUnit] = useState<DistanceUnit>(DEFAULT_DISTANCE_UNIT)
  const [mode, setMode] = useState<MeasurementMode>('drag')
  const [metric, setMetric] = useState<DisplacementMetric>('straight')

  const [activeTrace, setActiveTrace] = useState<ActiveTraceState | null>(null)
  const [lastTrace, setLastTrace] = useState<ActiveTraceState | null>(null)
  const [records, setRecords] = useState<DpiMeasurementRecord[]>([])
  const [notice, setNotice] = useState<string | null>(null)

  const zoneRef = useRef<HTMLDivElement | null>(null)
  const isDraggingRef = useRef(false)
  const activePointerIdRef = useRef<number | null>(null)
  const nextSeqRef = useRef(1)
  const nextIdRef = useRef(1)

  const dprText = useMemo(() => {
    if (typeof window === 'undefined' || !Number.isFinite(window.devicePixelRatio)) return '1'
    return Number(window.devicePixelRatio.toFixed(2)).toString()
  }, [])

  const parsedDistance = useMemo(() => parseDistanceInput(distanceInput), [distanceInput])
  const validDistanceValue = parsedDistance.ok ? parsedDistance.value : null

  const convertedDistanceLabel = useMemo(() => {
    if (validDistanceValue === null) return null
    if (unit === 'cm') {
      const inches = distanceToInches(validDistanceValue, 'cm')
      return inches !== null ? `${inches.toFixed(2)} in` : null
    }
    const cm = distanceToCm(validDistanceValue, 'inch')
    return cm !== null ? `${cm.toFixed(2)} cm` : null
  }, [validDistanceValue, unit])

  const getLocalCoords = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    const rect = zoneRef.current?.getBoundingClientRect()
    if (!rect) return { x: e.clientX, y: e.clientY }
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    }
  }, [])

  const commitTrace = useCallback(
    (trace: ActiveTraceState) => {
      setLastTrace(trace)
      if ('error' in parsedDistance) {
        setNotice(copy.errors[parsedDistance.error])
        return
      }
      const summary = summarizeTrace(trace)
      const px = getMetricPixels(summary, metric)
      if (!Number.isFinite(px) || px < MIN_VALID_PIXEL_DISPLACEMENT) {
        setNotice(copy.tooShortNotice)
        return
      }

      const id = nextIdRef.current++
      const seq = nextSeqRef.current++
      const built = createMeasurementRecord({
        id,
        seq,
        summary,
        distanceValue: parsedDistance.value,
        unit,
        mode,
        metric,
      })

      if ('error' in built) {
        setNotice(copy.errors[built.error])
        return
      }

      setNotice(null)
      setRecords(prev => {
        const next = [built.record, ...prev]
        return next.length > MAX_MEASUREMENT_RECORDS
          ? next.slice(0, MAX_MEASUREMENT_RECORDS)
          : next
      })
    },
    [copy.errors, copy.tooShortNotice, metric, mode, parsedDistance, unit]
  )

  const cancelActive = useCallback(() => {
    isDraggingRef.current = false
    activePointerIdRef.current = null
    setActiveTrace(null)
  }, [])

  // Cancel active run on Escape or mode switch
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && activeTrace) {
        cancelActive()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeTrace, cancelActive])

  const handleModeChange = useCallback(
    (nextMode: MeasurementMode) => {
      setMode(nextMode)
      cancelActive()
      setNotice(null)
    },
    [cancelActive]
  )

  const handleUnitChange = useCallback(
    (nextUnit: DistanceUnit) => {
      if (nextUnit === unit) return
      if (parsedDistance.ok) {
        const converted = convertDistance(parsedDistance.value, unit, nextUnit)
        if (converted !== null) {
          setDistanceInput(Number(converted.toFixed(2)).toString())
        }
      }
      setUnit(nextUnit)
      setNotice(null)
    },
    [parsedDistance, unit]
  )

  const handlePresetClick = useCallback((value: number, presetUnit: DistanceUnit) => {
    setDistanceInput(String(value))
    setUnit(presetUnit)
    setNotice(null)
  }, [])

  const handlePointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return
      if ('error' in parsedDistance) {
        setNotice(copy.errors[parsedDistance.error])
        return
      }
      const { x, y } = getLocalCoords(e)
      setNotice(null)

      if (mode === 'drag') {
        const trace = createTrace(x, y)
        if (!trace) return
        isDraggingRef.current = true
        activePointerIdRef.current = e.pointerId
        setActiveTrace(trace)
        try {
          e.currentTarget.setPointerCapture(e.pointerId)
        } catch {
          // Ignore capture failure on unsupported environments
        }
      } else {
        if (!activeTrace) {
          const trace = createTrace(x, y)
          if (!trace) return
          setActiveTrace(trace)
        } else {
          const finalTrace = updateTrace(activeTrace, x, y)
          setActiveTrace(null)
          commitTrace(finalTrace)
        }
      }
    },
    [activeTrace, commitTrace, copy.errors, getLocalCoords, mode, parsedDistance]
  )

  const handlePointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!activeTrace) return
      if (mode === 'drag') {
        if (!isDraggingRef.current) return
        if (activePointerIdRef.current !== null && e.pointerId !== activePointerIdRef.current) return
      }
      const { x, y } = getLocalCoords(e)
      setActiveTrace(prev => (prev ? updateTrace(prev, x, y) : prev))
    },
    [activeTrace, getLocalCoords, mode]
  )

  const handlePointerUp = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (mode !== 'drag' || !isDraggingRef.current || !activeTrace) return
      if (activePointerIdRef.current !== null && e.pointerId !== activePointerIdRef.current) return
      const { x, y } = getLocalCoords(e)
      const finalTrace = updateTrace(activeTrace, x, y)
      isDraggingRef.current = false
      activePointerIdRef.current = null
      setActiveTrace(null)
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId)
        }
      } catch {
        // Ignore capture release errors
      }
      commitTrace(finalTrace)
    },
    [activeTrace, commitTrace, getLocalCoords, mode]
  )

  const handlePointerCancel = useCallback(() => {
    if (mode === 'drag' && isDraggingRef.current) {
      cancelActive()
    }
  }, [cancelActive, mode])

  const handleDeleteRecord = useCallback((id: number) => {
    setRecords(prev => prev.filter(r => r.id !== id))
  }, [])

  const handleClearAll = useCallback(() => {
    cancelActive()
    setLastTrace(null)
    setRecords([])
    setNotice(null)
    nextSeqRef.current = 1
  }, [cancelActive])

  const displayTrace = activeTrace ?? lastTrace
  const displaySummary = useMemo(
    () => (displayTrace ? summarizeTrace(displayTrace) : null),
    [displayTrace]
  )
  const displayMetricPx = useMemo(
    () => (displaySummary ? getMetricPixels(displaySummary, metric) : 0),
    [displaySummary, metric]
  )
  const liveCalc = useMemo(() => {
    if (!displaySummary || validDistanceValue === null) return null
    const res = calculateDpi(displayMetricPx, validDistanceValue, unit)
    return res.ok ? res : null
  }, [displayMetricPx, displaySummary, unit, validDistanceValue])

  const stats = useMemo(
    () => computeDpiStats(records.map(r => r.dpi)),
    [records]
  )

  const maxRecordDpi = useMemo(
    () => records.reduce((m, r) => (r.dpi > m ? r.dpi : m), 0),
    [records]
  )

  const metricLabelOf = useCallback(
    (m: DisplacementMetric) => {
      if (m === 'horizontal') return copy.metricHorizontal
      if (m === 'path') return copy.metricPath
      return copy.metricStraight
    },
    [copy.metricHorizontal, copy.metricPath, copy.metricStraight]
  )

  const modeLabelOf = useCallback(
    (m: MeasurementMode) => (m === 'click' ? copy.modeClick : copy.modeDrag),
    [copy.modeClick, copy.modeDrag]
  )

  const reportText = useMemo(() => {
    if (validDistanceValue === null) return ''
    return formatDpiReport({
      labels: {
        title: copy.reportTitle,
        targetDistance: copy.reportTargetDistance,
        metric: copy.reportMetric,
        mode: copy.reportMode,
        count: copy.reportCount,
        mean: copy.reportMean,
        median: copy.reportMedian,
        minMax: copy.reportMinMax,
        stdDev: copy.reportStdDev,
        cv: copy.reportCv,
        nearestTier: copy.reportNearestTier,
        confidence: copy.reportConfidence,
        measurements: copy.reportMeasurements,
        disclaimer: copy.reportDisclaimer,
      },
      distanceValue: validDistanceValue,
      unit,
      metricLabel: metricLabelOf(metric),
      modeLabel: modeLabelOf(mode),
      confidenceLabel: stats?.nearestTier
        ? copy.confidenceLabels[stats.nearestTier.confidence]
        : undefined,
      stats,
      records,
    })
  }, [copy, metric, metricLabelOf, mode, modeLabelOf, records, stats, unit, validDistanceValue])

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Privacy & Acceleration Warning */}
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 rounded-lg px-3 py-2">
            <ShieldCheck className="w-4 h-4 flex-shrink-0" />
            <span className="font-semibold">{copy.privacyBadge}</span>
            <span className="text-emerald-600/90 dark:text-emerald-400/90">{copy.privacyNote}</span>
          </div>

          <div className="flex items-start gap-2.5 text-sm text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-900 rounded-lg px-3.5 py-2.5">
            <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <div className="flex flex-col gap-0.5 min-w-0">
              <span className="font-semibold">{copy.warningTitle}</span>
              <span className="text-xs leading-relaxed text-amber-800/90 dark:text-amber-300/90">
                {copy.warningBody}
              </span>
              <span className="text-xs text-amber-700/80 dark:text-amber-400/80 mt-0.5">
                {copy.envHint(dprText)}
              </span>
            </div>
          </div>
        </div>

        {/* Controls Card */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex flex-col gap-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Physical Distance */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="dpi-distance-input"
                  className="text-sm font-medium text-gray-800 dark:text-gray-200 inline-flex items-center gap-1.5"
                >
                  <Ruler className="w-4 h-4 text-brand-500" />
                  {copy.distanceLabel}
                </label>
                {convertedDistanceLabel && (
                  <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                    {copy.distanceConvertedHint(convertedDistanceLabel)}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <input
                  id="dpi-distance-input"
                  type="number"
                  min="0.01"
                  step="any"
                  inputMode="decimal"
                  value={distanceInput}
                  onChange={e => {
                    setDistanceInput(e.target.value)
                    setNotice(null)
                  }}
                  placeholder={copy.customInputPlaceholder}
                  aria-invalid={!parsedDistance.ok}
                  className={`w-full rounded-lg border px-3 py-1.5 text-sm font-mono bg-white dark:bg-gray-950 focus:outline-none focus:ring-2 focus:ring-brand-500 ${
                    parsedDistance.ok
                      ? 'border-gray-300 dark:border-gray-700 text-gray-900 dark:text-gray-100'
                      : 'border-rose-400 dark:border-rose-600 text-rose-700 dark:text-rose-300'
                  }`}
                />
                <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden flex-shrink-0">
                  {(['cm', 'inch'] as const).map(u => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => handleUnitChange(u)}
                      className={`px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        unit === u
                          ? 'bg-brand-600 text-white'
                          : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                      }`}
                    >
                      {u === 'cm' ? 'cm' : 'in'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {DISTANCE_PRESETS.map(p => {
                  const selected =
                    validDistanceValue !== null &&
                    unit === p.unit &&
                    Math.abs(validDistanceValue - p.value) < 1e-6
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handlePresetClick(p.value, p.unit)}
                      className={`px-2 py-0.5 rounded-md text-xs font-mono border transition-colors ${
                        selected
                          ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 font-semibold'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-brand-300 dark:hover:border-brand-700'
                      }`}
                    >
                      {p.label}
                    </button>
                  )
                })}
              </div>

              {'error' in parsedDistance && (
                <p className="text-xs text-rose-600 dark:text-rose-400" role="alert">
                  {copy.errors[parsedDistance.error]}
                </p>
              )}
            </div>

            {/* Mode Selector */}
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium text-gray-800 dark:text-gray-200 inline-flex items-center gap-1.5">
                <MousePointerClick className="w-4 h-4 text-brand-500" />
                {copy.modeLabel}
              </span>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'drag', label: copy.modeDrag, Icon: Move },
                    { id: 'click', label: copy.modeClick, Icon: Crosshair },
                  ] as const
                ).map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleModeChange(id)}
                    aria-pressed={mode === id}
                    className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                      mode === id
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-600 dark:text-gray-400 hover:border-brand-300 dark:hover:border-brand-700'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {mode === 'drag' ? copy.zoneSubHintDrag : copy.zoneSubHintClick}
              </p>
            </div>

            {/* Metric Selector */}
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium text-gray-800 dark:text-gray-200 inline-flex items-center gap-1.5">
                <Crosshair className="w-4 h-4 text-brand-500" />
                {copy.metricLabel}
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {(['straight', 'horizontal', 'path'] as const).map(m => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMetric(m)}
                    aria-pressed={metric === m}
                    className={`rounded-lg border px-2 py-2 text-xs font-medium transition-colors ${
                      metric === m
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-600 dark:text-gray-400 hover:border-brand-300 dark:hover:border-brand-700'
                    }`}
                  >
                    {metricLabelOf(m)}
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">{copy.metricDesc[metric]}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
            <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">
              {copy.formulaNote}
            </span>
            <div className="flex items-center gap-2">
              {activeTrace && (
                <button
                  type="button"
                  onClick={cancelActive}
                  className="btn-ghost btn-sm inline-flex items-center gap-1 text-rose-600 dark:text-rose-400"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>{copy.cancelBtn}</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleClearAll}
                disabled={records.length === 0 && !displayTrace}
                className="btn-ghost btn-sm inline-flex items-center gap-1 disabled:opacity-40"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{copy.clearBtn}</span>
              </button>
              <CopyButton text={records.length > 0 ? reportText : ''} label={copy.copyBtn} />
            </div>
          </div>
        </section>

        {/* Interactive Test Area */}
        <section className="flex flex-col gap-2">
          <div
            ref={zoneRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerCancel}
            onContextMenu={e => e.preventDefault()}
            role="region"
            aria-label={mode === 'drag' ? copy.zoneIdleDrag : copy.zoneIdleClick}
            className={`relative w-full h-72 sm:h-80 rounded-xl border-2 border-dashed select-none touch-none overflow-hidden transition-colors cursor-crosshair ${
              activeTrace
                ? 'border-brand-500 bg-brand-50/40 dark:bg-brand-950/25'
                : 'border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/70 hover:border-brand-400 dark:hover:border-brand-600'
            }`}
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(148,163,184,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.16) 1px, transparent 1px)',
              backgroundSize: '32px 32px',
            }}
          >
            {/* SVG trace overlay */}
            {displaySummary && (
              <svg className="absolute inset-0 w-full h-full pointer-events-none">
                {/* Horizontal & vertical projection */}
                <line
                  x1={displaySummary.startX}
                  y1={displaySummary.startY}
                  x2={displaySummary.endX}
                  y2={displaySummary.startY}
                  className={activeTrace ? 'stroke-sky-500/70' : 'stroke-sky-500/35'}
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                />
                <line
                  x1={displaySummary.endX}
                  y1={displaySummary.startY}
                  x2={displaySummary.endX}
                  y2={displaySummary.endY}
                  className={activeTrace ? 'stroke-sky-500/70' : 'stroke-sky-500/35'}
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                />
                {/* Straight line vector */}
                <line
                  x1={displaySummary.startX}
                  y1={displaySummary.startY}
                  x2={displaySummary.endX}
                  y2={displaySummary.endY}
                  className={activeTrace ? 'stroke-brand-600 dark:stroke-brand-400' : 'stroke-brand-500/45'}
                  strokeWidth={2.5}
                />
                {/* Start marker */}
                <circle
                  cx={displaySummary.startX}
                  cy={displaySummary.startY}
                  r={6}
                  className="fill-emerald-500 stroke-white dark:stroke-gray-900"
                  strokeWidth={2}
                />
                {/* End / current marker */}
                <circle
                  cx={displaySummary.endX}
                  cy={displaySummary.endY}
                  r={6}
                  className={
                    activeTrace
                      ? 'fill-brand-600 stroke-white dark:stroke-gray-900'
                      : 'fill-brand-500/60 stroke-white dark:stroke-gray-900'
                  }
                  strokeWidth={2}
                />
              </svg>
            )}

            {/* Center Prompt & Live Readout */}
            <div className="absolute inset-0 flex flex-col items-center justify-center p-4 pointer-events-none text-center gap-2">
              <div className="rounded-xl bg-white/85 dark:bg-gray-950/80 backdrop-blur-sm border border-gray-200/80 dark:border-gray-800/80 px-4 py-3 shadow-sm max-w-md">
                <p className="text-sm font-medium text-gray-800 dark:text-gray-100">
                  {activeTrace
                    ? mode === 'drag'
                      ? copy.zoneActiveDrag
                      : copy.zoneActiveClick
                    : mode === 'drag'
                      ? copy.zoneIdleDrag
                      : copy.zoneIdleClick}
                </p>

                {displaySummary && (
                  <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs font-mono text-gray-700 dark:text-gray-300">
                    <span>
                      {copy.liveDisplacement}:{' '}
                      <strong className="text-gray-900 dark:text-white">
                        {formatPixels(displayMetricPx)} px
                      </strong>
                    </span>
                    <span>
                      {copy.liveDpi}:{' '}
                      <strong className="text-brand-600 dark:text-brand-400">
                        {liveCalc ? `${formatDpi(liveCalc.dpi)} DPI` : '—'}
                      </strong>
                    </span>
                  </div>
                )}

                {displaySummary && (
                  <div className="mt-1 flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                    <span>
                      {copy.liveDelta(
                        displaySummary.deltaX.toFixed(0),
                        displaySummary.deltaY.toFixed(0)
                      )}
                    </span>
                    <span>{copy.livePath(formatPixels(displaySummary.pathPx))}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {notice && (
            <p className="text-xs text-amber-700 dark:text-amber-300 px-1" role="status">
              {notice}
            </p>
          )}
        </section>

        {/* Stats Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Live / Latest */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex flex-col gap-1">
            <span className="text-xs text-gray-500 dark:text-gray-400">{copy.statLatest}</span>
            <span className="text-2xl font-bold font-mono text-brand-600 dark:text-brand-400">
              {liveCalc
                ? formatDpi(liveCalc.dpi)
                : records[0]
                  ? formatDpi(records[0].dpi)
                  : '—'}
            </span>
            <span className="text-[11px] text-gray-500 dark:text-gray-400 font-mono">
              {displaySummary
                ? `${formatPixels(displayMetricPx)} px`
                : validDistanceValue !== null
                  ? formatDistance(validDistanceValue, unit)
                  : '—'}
            </span>
          </div>

          {/* Mean */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex flex-col gap-1">
            <span className="text-xs text-gray-500 dark:text-gray-400">{copy.statMean}</span>
            <span className="text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
              {stats ? formatDpi(stats.meanDpi) : '—'}
            </span>
            <span className="text-[11px] text-gray-500 dark:text-gray-400">
              {stats ? copy.statCountLabel(stats.count) : copy.statEmpty}
            </span>
          </div>

          {/* Median */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex flex-col gap-1">
            <span className="text-xs text-gray-500 dark:text-gray-400">{copy.statMedian}</span>
            <span className="text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
              {stats ? formatDpi(stats.medianDpi) : '—'}
            </span>
            <span className="text-[11px] text-gray-500 dark:text-gray-400 font-mono">
              {stats
                ? copy.statRangeLabel(formatDpi(stats.minDpi), formatDpi(stats.maxDpi))
                : '—'}
            </span>
          </div>

          {/* Std Dev */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex flex-col gap-1">
            <span className="text-xs text-gray-500 dark:text-gray-400">{copy.statStdDev}</span>
            <span className="text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
              {stats ? `±${stats.stdDevDpi.toFixed(1)}` : '—'}
            </span>
            <span className="text-[11px] text-gray-500 dark:text-gray-400 font-mono">
              {stats ? copy.statCvLabel(stats.cvPercent.toFixed(1)) : '—'}
            </span>
          </div>

          {/* Nearest Tier */}
          <div className="col-span-2 lg:col-span-1 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex flex-col gap-1">
            <div className="flex items-center justify-between gap-1">
              <span className="text-xs text-gray-500 dark:text-gray-400">{copy.statNearestTier}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                {copy.statEstimateTag}
              </span>
            </div>
            <span className="text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
              {stats?.nearestTier ? `~${stats.nearestTier.tierDpi}` : '—'}
            </span>
            {stats?.nearestTier ? (
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span
                  className={`px-1.5 py-0.5 rounded font-medium ${CONFIDENCE_STYLES[stats.nearestTier.confidence]}`}
                >
                  {copy.confidenceLabels[stats.nearestTier.confidence]}
                </span>
                <span className="text-gray-500 dark:text-gray-400 font-mono">
                  {copy.deltaFromTier(stats.nearestTier.deltaPercent)}
                </span>
              </div>
            ) : (
              <span className="text-[11px] text-gray-500 dark:text-gray-400">—</span>
            )}
          </div>
        </section>

        {/* Measurement Records Table */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-gray-200 dark:border-gray-800">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {copy.recordsTitle} ({records.length})
            </h2>
            {records.length >= MAX_MEASUREMENT_RECORDS && (
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {copy.maxRecordsNotice(MAX_MEASUREMENT_RECORDS)}
              </span>
            )}
          </div>

          {records.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-gray-500 dark:text-gray-400">
              {copy.recordsEmpty}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 dark:bg-gray-950/60 text-xs text-gray-500 dark:text-gray-400">
                  <tr>
                    <th className="px-4 py-2 font-medium">{copy.colIndex}</th>
                    <th className="px-4 py-2 font-medium">{copy.colDpi}</th>
                    <th className="px-4 py-2 font-medium">{copy.colPixels}</th>
                    <th className="px-4 py-2 font-medium">{copy.colDistance}</th>
                    <th className="px-4 py-2 font-medium">{copy.colDelta}</th>
                    <th className="px-4 py-2 font-medium">{copy.colMeta}</th>
                    <th className="px-4 py-2 font-medium text-right">{copy.colAction}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {records.map(r => {
                    const barWidth =
                      maxRecordDpi > 0 ? Math.max(4, Math.min(100, (r.dpi / maxRecordDpi) * 100)) : 0
                    return (
                      <tr
                        key={r.id}
                        className="hover:bg-gray-50/80 dark:hover:bg-gray-800/40 transition-colors"
                      >
                        <td className="px-4 py-2.5 font-mono text-xs text-gray-500 dark:text-gray-400">
                          #{r.seq}
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2 min-w-[140px]">
                            <span className="font-mono font-semibold text-gray-900 dark:text-gray-100 w-16">
                              {formatDpi(r.dpi)}
                            </span>
                            <div className="flex-1 h-1.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-brand-500"
                                style={{ width: `${barWidth}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-2.5 font-mono text-xs text-gray-700 dark:text-gray-300">
                          {formatPixels(r.pixels)}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-xs text-gray-700 dark:text-gray-300">
                          {formatDistance(r.distanceValue, r.unit)}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-xs text-gray-500 dark:text-gray-400">
                          {r.deltaX.toFixed(0)} / {r.deltaY.toFixed(0)}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-gray-600 dark:text-gray-400">
                          {modeLabelOf(r.mode)} · {metricLabelOf(r.metric)}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteRecord(r.id)}
                            aria-label={copy.deleteOneAria(r.seq)}
                            title={copy.deleteOneAria(r.seq)}
                            className="inline-flex items-center justify-center p-1.5 rounded-md text-gray-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Guide */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex flex-col gap-2.5">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 inline-flex items-center gap-1.5">
            <Info className="w-4 h-4 text-brand-500" />
            {copy.guideTitle}
          </h2>
          <ol className="list-decimal list-inside space-y-1.5 text-xs leading-relaxed text-gray-600 dark:text-gray-400">
            {copy.guideItems.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ol>
        </section>
      </div>
    </ToolPage>
  )
}
