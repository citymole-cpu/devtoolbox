import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Copy,
  Check,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  Square,
  Circle,
  Sliders,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import { copyToClipboard } from '../../lib/utils'
import type { Language } from '../../lib/i18n'
import {
  EASING_PRESETS,
  EXAMPLE_SCENARIOS,
  MAX_DURATION_MS,
  MAX_X,
  MAX_Y_SLIDER,
  MIN_DURATION_MS,
  MIN_X,
  MIN_Y_SLIDER,
  findMatchingPreset,
  formatCubicBezier,
  formatNumber,
  generateEasingCss,
  hasOvershoot,
  parseCubicBezierString,
  roundCoord,
  sampleBezierCurve,
  solveCubicBezierY,
  validateEasingConfig,
  type BezierControlPoints,
  type EasingConfig,
  type EasingPreset,
  type EasingPresetCategory,
  type ExampleScenario,
  type PreviewMode,
} from '../../lib/cssEasingGenerator'

interface UiCopy {
  curveTitle: string
  curveHint: string
  overshootBadge: string
  standardRangeBadge: string
  dragLegendP1: string
  dragLegendP2: string
  axisTime: string
  axisProgress: string
  controlsTitle: string
  p1Label: string
  p2Label: string
  durationLabel: string
  pasteLabel: string
  pastePlaceholder: string
  pasteApplyBtn: string
  pasteInvalidMsg: string
  resetBtn: string
  previewTitle: string
  previewHint: string
  replayBtn: string
  pauseBtn: string
  resumeBtn: string
  autoLoopLabel: string
  compareLinearLabel: string
  shapeBall: string
  shapeBox: string
  previewModes: Record<PreviewMode, string>
  customCurveTrackLabel: string
  linearTrackLabel: string
  scenariosTitle: string
  scenariosHint: string
  cssOutputTitle: string
  cssValueLabel: string
  transitionPropLabel: string
  animationPropLabel: string
  fullSnippetLabel: string
  presetsTitle: string
  presetsCount: (count: number) => string
  categories: Record<'all' | EasingPresetCategory, string>
  errorBannerTitle: string
  errX1: (val: string) => string
  errX2: (val: string) => string
  errY1: string
  errY2: string
  errDuration: string
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    curveTitle: 'Cubic-Bezier 缓动曲线',
    curveHint: '拖拽 P1（靛蓝）或 P2（玫红）控制点实时调参，y 可超出 0–1 实现回弹效果',
    overshootBadge: '含回弹 / 过冲 (y 超出 0–1)',
    standardRangeBadge: '标准区间 (0 ≤ y ≤ 1)',
    dragLegendP1: 'P1 起始手柄',
    dragLegendP2: 'P2 结束手柄',
    axisTime: '时间 Progress (t: 0 → 1)',
    axisProgress: '动画进度 (y)',
    controlsTitle: '控制点与时长参数',
    p1Label: '控制点 P1 (x1, y1)',
    p2Label: '控制点 P2 (x2, y2)',
    durationLabel: '持续时长 (ms)',
    pasteLabel: '快速导入 cubic-bezier',
    pastePlaceholder: '例如 cubic-bezier(0.34, 1.56, 0.64, 1)',
    pasteApplyBtn: '应用',
    pasteInvalidMsg: '格式无效或 x 超出 0–1，请输入如 cubic-bezier(0.4, 0, 0.2, 1)',
    resetBtn: '重置默认',
    previewTitle: '动画实时预览',
    previewHint: '下方运动条与上方曲线进度点同步，可对比匀速 linear 参考轨',
    replayBtn: '重播',
    pauseBtn: '暂停',
    resumeBtn: '继续',
    autoLoopLabel: '自动循环',
    compareLinearLabel: '对比 linear',
    shapeBall: '小球',
    shapeBox: '方块',
    previewModes: {
      translate: '水平位移',
      scale: '缩放弹跳',
      opacity: '淡入淡出',
      rotate: '旋转角度',
    },
    customCurveTrackLabel: '当前缓动',
    linearTrackLabel: 'linear 参考',
    scenariosTitle: '示例场景一键填入',
    scenariosHint: '点击场景卡片自动填入控制点、时长并切换对应预览效果',
    cssOutputTitle: '生成的 CSS 代码',
    cssValueLabel: '曲线值',
    transitionPropLabel: 'Transition 属性',
    animationPropLabel: 'Animation 属性',
    fullSnippetLabel: '完整 CSS 片段（可直接用于 transition / animation）',
    presetsTitle: '内置缓动预设库',
    presetsCount: count => `${count} 款经典缓动曲线，点击一键应用`,
    categories: {
      all: '全部',
      standard: '标准',
      sine: '正弦 Sine',
      cubic: '三次方 Cubic',
      expo: '指数 Expo',
      back: '回弹 Back',
    },
    errorBannerTitle: '控制点或参数校验未通过，预览将保持上一组有效曲线：',
    errX1: val => `x1 必须在 0 到 1 之间（当前输入：${val}）`,
    errX2: val => `x2 必须在 0 到 1 之间（当前输入：${val}）`,
    errY1: 'y1 必须是有效数字（支持超出 0–1 做回弹效果）',
    errY2: 'y2 必须是有效数字（支持超出 0–1 做回弹效果）',
    errDuration: `持续时长必须在 ${MIN_DURATION_MS} 到 ${MAX_DURATION_MS} ms 之间`,
  },
  'en-US': {
    curveTitle: 'Cubic-Bezier Curve Editor',
    curveHint: 'Drag P1 (indigo) or P2 (rose) handles directly; y may exceed 0–1 for bounce/overshoot',
    overshootBadge: 'Overshoot / Bounce (y outside 0–1)',
    standardRangeBadge: 'Standard Range (0 ≤ y ≤ 1)',
    dragLegendP1: 'P1 Start Handle',
    dragLegendP2: 'P2 End Handle',
    axisTime: 'Time Progress (t: 0 → 1)',
    axisProgress: 'Output Progress (y)',
    controlsTitle: 'Control Points & Duration',
    p1Label: 'Handle P1 (x1, y1)',
    p2Label: 'Handle P2 (x2, y2)',
    durationLabel: 'Duration (ms)',
    pasteLabel: 'Import cubic-bezier',
    pastePlaceholder: 'e.g. cubic-bezier(0.34, 1.56, 0.64, 1)',
    pasteApplyBtn: 'Apply',
    pasteInvalidMsg: 'Invalid syntax or x outside 0–1. Try cubic-bezier(0.4, 0, 0.2, 1)',
    resetBtn: 'Reset',
    previewTitle: 'Live Animation Preview',
    previewHint: 'Synced with the curve dot above; toggle linear reference track to compare',
    replayBtn: 'Replay',
    pauseBtn: 'Pause',
    resumeBtn: 'Resume',
    autoLoopLabel: 'Auto Loop',
    compareLinearLabel: 'Compare linear',
    shapeBall: 'Ball',
    shapeBox: 'Box',
    previewModes: {
      translate: 'Translate',
      scale: 'Scale',
      opacity: 'Opacity',
      rotate: 'Rotate',
    },
    customCurveTrackLabel: 'Custom Easing',
    linearTrackLabel: 'linear Reference',
    scenariosTitle: 'Example Scenarios',
    scenariosHint: 'Click a scenario to populate control points, duration, and preview mode',
    cssOutputTitle: 'Generated CSS Code',
    cssValueLabel: 'Timing Function',
    transitionPropLabel: 'Transition Property',
    animationPropLabel: 'Animation Property',
    fullSnippetLabel: 'Full CSS Snippet (ready for transition / animation)',
    presetsTitle: 'Built-in Easing Presets',
    presetsCount: count => `${count} classic easing curves — click to apply`,
    categories: {
      all: 'All',
      standard: 'Standard',
      sine: 'Sine',
      cubic: 'Cubic',
      expo: 'Expo',
      back: 'Back',
    },
    errorBannerTitle: 'Validation failed — preview keeps the last valid curve:',
    errX1: val => `x1 must be between 0 and 1 (got: ${val})`,
    errX2: val => `x2 must be between 0 and 1 (got: ${val})`,
    errY1: 'y1 must be a finite number (values outside 0–1 are allowed for overshoot)',
    errY2: 'y2 must be a finite number (values outside 0–1 are allowed for overshoot)',
    errDuration: `Duration must be between ${MIN_DURATION_MS} and ${MAX_DURATION_MS} ms`,
  },
  'ja-JP': {
    curveTitle: 'Cubic-Bezier カーブエディタ',
    curveHint: 'P1（藍）・P2（ローズ）をドラッグして調整。y は 0〜1 を超えてバウンス表現が可能',
    overshootBadge: 'オーバーシュート / バウンス (y が 0〜1 外)',
    standardRangeBadge: '標準範囲 (0 ≤ y ≤ 1)',
    dragLegendP1: 'P1 開始ハンドル',
    dragLegendP2: 'P2 終了ハンドル',
    axisTime: '時間進行 (t: 0 → 1)',
    axisProgress: '出力進行 (y)',
    controlsTitle: '制御点と再生時間',
    p1Label: '制御点 P1 (x1, y1)',
    p2Label: '制御点 P2 (x2, y2)',
    durationLabel: '再生時間 (ms)',
    pasteLabel: 'cubic-bezier を読み込む',
    pastePlaceholder: '例: cubic-bezier(0.34, 1.56, 0.64, 1)',
    pasteApplyBtn: '適用',
    pasteInvalidMsg: '形式が不正か x が 0〜1 範囲外です。例: cubic-bezier(0.4, 0, 0.2, 1)',
    resetBtn: 'リセット',
    previewTitle: 'リアルタイムアニメーションプレビュー',
    previewHint: '上のカーブ上の点と連動し、linear（等速）との比較もできます',
    replayBtn: '再生',
    pauseBtn: '一時停止',
    resumeBtn: '再開',
    autoLoopLabel: '自動ループ',
    compareLinearLabel: 'linear 比較',
    shapeBall: 'ボール',
    shapeBox: 'ボックス',
    previewModes: {
      translate: '水平移動',
      scale: '拡大縮小',
      opacity: 'フェード',
      rotate: '回転',
    },
    customCurveTrackLabel: '現在のイージング',
    linearTrackLabel: 'linear 基準',
    scenariosTitle: 'サンプルシナリオ（ワンクリック入力）',
    scenariosHint: 'クリックすると制御点・再生時間・プレビューモードを一括設定します',
    cssOutputTitle: '生成された CSS コード',
    cssValueLabel: 'カーブ値',
    transitionPropLabel: 'Transition プロパティ',
    animationPropLabel: 'Animation プロパティ',
    fullSnippetLabel: '完全な CSS スニペット（そのままコピーして使用可能）',
    presetsTitle: 'プリセットライブラリ',
    presetsCount: count => `${count} 種類の定番イージング（クリックで適用）`,
    categories: {
      all: 'すべて',
      standard: '標準',
      sine: 'Sine',
      cubic: 'Cubic',
      expo: 'Expo',
      back: 'Back（弾性）',
    },
    errorBannerTitle: '入力エラーがあります（プレビューは直前の有効な値を維持します）：',
    errX1: val => `x1 は 0〜1 の間で指定してください（現在値: ${val}）`,
    errX2: val => `x2 は 0〜1 の間で指定してください（現在値: ${val}）`,
    errY1: 'y1 は有効な数値で入力してください（0〜1 の範囲外もバウンス用に許可）',
    errY2: 'y2 は有効な数値で入力してください（0〜1 の範囲外もバウンス用に許可）',
    errDuration: `再生時間は ${MIN_DURATION_MS}〜${MAX_DURATION_MS} ms の間で指定してください`,
  },
}

const SVG_SIZE = 360
const SVG_PAD_X = 48
const SVG_PLOT_W = SVG_SIZE - SVG_PAD_X * 2 // 264
const SVG_PAD_Y = 32
const SVG_PLOT_H = SVG_SIZE - SVG_PAD_Y * 2 // 296
const QUICK_DURATIONS = [200, 350, 500, 800, 1200] as const

interface DraftFields {
  x1: string
  y1: string
  x2: string
  y2: string
  durationMs: string
}

function pointsToDrafts(p: BezierControlPoints, durationMs: number): DraftFields {
  return {
    x1: formatNumber(p.x1),
    y1: formatNumber(p.y1),
    x2: formatNumber(p.x2),
    y2: formatNumber(p.y2),
    durationMs: String(Math.round(durationMs)),
  }
}

function QuickInlineCopy({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  const handleCopy = async () => {
    const ok = await copyToClipboard(text)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    }
  }
  return (
    <button
      type="button"
      onClick={handleCopy}
      className="p-1.5 rounded-md text-gray-500 hover:text-brand-600 dark:text-gray-400 dark:hover:text-brand-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors shrink-0"
      title={text}
      aria-label="Copy"
    >
      {copied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
    </button>
  )
}

function PresetThumbnail({ points }: { points: BezierControlPoints }) {
  const minY = Math.min(0, points.y1, points.y2)
  const maxY = Math.max(1, points.y1, points.y2)
  const pad = Math.max(0.2, (maxY - minY) * 0.18)
  const yLo = minY - pad
  const yHi = maxY + pad
  const mapX = (x: number) => 8 + x * 40
  const mapY = (y: number) => 48 - ((y - yLo) / (yHi - yLo)) * 40

  const p0x = mapX(0)
  const p0y = mapY(0)
  const p1x = mapX(points.x1)
  const p1y = mapY(points.y1)
  const p2x = mapX(points.x2)
  const p2y = mapY(points.y2)
  const p3x = mapX(1)
  const p3y = mapY(1)

  return (
    <svg viewBox="0 0 56 56" className="w-12 h-12 shrink-0 rounded-lg bg-gray-50 dark:bg-gray-900/70 border border-gray-200 dark:border-gray-700/80">
      <line x1={p0x} y1={p0y} x2={p3x} y2={p3y} stroke="currentColor" strokeOpacity="0.15" strokeWidth="1" strokeDasharray="2 2" />
      <line x1={p0x} y1={p0y} x2={p1x} y2={p1y} stroke="#6366f1" strokeOpacity="0.45" strokeWidth="1" />
      <line x1={p3x} y1={p3y} x2={p2x} y2={p2y} stroke="#f43f5e" strokeOpacity="0.45" strokeWidth="1" />
      <path
        d={`M ${p0x} ${p0y} C ${p1x} ${p1y}, ${p2x} ${p2y}, ${p3x} ${p3y}`}
        fill="none"
        stroke="currentColor"
        className="text-brand-600 dark:text-brand-400"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx={p1x} cy={p1y} r="2.2" fill="#6366f1" />
      <circle cx={p2x} cy={p2y} r="2.2" fill="#f43f5e" />
    </svg>
  )
}

export default function CssEasingGenerator() {
  const { language } = useI18n()
  const copy = UI_COPY[language] ?? UI_COPY['zh-CN']

  const initialPreset = EASING_PRESETS.find(p => p.id === 'ease-out-back') ?? EASING_PRESETS[1]
  const [safePoints, setSafePoints] = useState<BezierControlPoints>(initialPreset.points)
  const [safeDurationMs, setSafeDurationMs] = useState<number>(600)
  const [draft, setDraft] = useState<DraftFields>(() => pointsToDrafts(initialPreset.points, 600))

  const [previewMode, setPreviewMode] = useState<PreviewMode>('translate')
  const [previewShape, setPreviewShape] = useState<'ball' | 'box'>('ball')
  const [autoLoop, setAutoLoop] = useState<boolean>(true)
  const [compareLinear, setCompareLinear] = useState<boolean>(true)
  const [isPlaying, setIsPlaying] = useState<boolean>(true)
  const [animPhase, setAnimPhase] = useState<'start' | 'end'>('start')
  const [curveTime, setCurveTime] = useState<number>(0)
  const [activeScenarioId, setActiveScenarioId] = useState<ExampleScenario['id'] | null>(null)
  const [presetCategory, setPresetCategory] = useState<'all' | EasingPresetCategory>('all')

  const [pasteInput, setPasteInput] = useState<string>('')
  const [pasteError, setPasteError] = useState<boolean>(false)

  const [draggingHandle, setDraggingHandle] = useState<'p1' | 'p2' | null>(null)
  const svgRef = useRef<SVGSVGElement | null>(null)
  const dragYBoundsRef = useRef<{ yMin: number; yMax: number } | null>(null)

  const parseDraftNumber = (str: string) => (str.trim() === '' ? NaN : Number(str))

  const rawConfigForValidation: EasingConfig = useMemo(
    () => ({
      x1: parseDraftNumber(draft.x1),
      y1: parseDraftNumber(draft.y1),
      x2: parseDraftNumber(draft.x2),
      y2: parseDraftNumber(draft.y2),
      durationMs: parseDraftNumber(draft.durationMs),
    }),
    [draft],
  )

  const validation = useMemo(
    () => validateEasingConfig(rawConfigForValidation),
    [rawConfigForValidation],
  )

  const validationMessages = useMemo(
    () =>
      validation.errors.map(err => {
        switch (err.code) {
          case 'invalid_x1':
            return copy.errX1(draft.x1.trim() || 'NaN')
          case 'invalid_x2':
            return copy.errX2(draft.x2.trim() || 'NaN')
          case 'invalid_y1':
            return copy.errY1
          case 'invalid_y2':
            return copy.errY2
          case 'invalid_duration':
            return copy.errDuration
        }
      }),
    [validation.errors, copy, draft.x1, draft.x2],
  )

  const invalidFields = useMemo(() => {
    const set = new Set<string>()
    validation.errors.forEach(e => set.add(e.field))
    return set
  }, [validation.errors])

  const safeConfig: EasingConfig = useMemo(
    () => ({ ...safePoints, durationMs: safeDurationMs }),
    [safePoints, safeDurationMs],
  )

  const generatedCss = useMemo(() => generateEasingCss(safeConfig), [safeConfig])
  const matchedPreset = useMemo(() => findMatchingPreset(safePoints), [safePoints])
  const overshootActive = useMemo(() => hasOvershoot(safePoints), [safePoints])

  const yBounds = useMemo(() => {
    if (draggingHandle && dragYBoundsRef.current) {
      return dragYBoundsRef.current
    }
    const minCoord = Math.min(safePoints.y1, safePoints.y2, 0)
    const maxCoord = Math.max(safePoints.y1, safePoints.y2, 1)
    const yMin = Math.min(-0.65, Math.floor((minCoord - 0.2) * 5) / 5)
    const yMax = Math.max(1.65, Math.ceil((maxCoord + 0.2) * 5) / 5)
    return { yMin, yMax }
  }, [safePoints.y1, safePoints.y2, draggingHandle])

  const toSvgX = useCallback((x: number) => SVG_PAD_X + x * SVG_PLOT_W, [])
  const toSvgY = useCallback(
    (y: number) => SVG_PAD_Y + ((yBounds.yMax - y) / (yBounds.yMax - yBounds.yMin)) * SVG_PLOT_H,
    [yBounds],
  )

  const handleCoordInputChange = (field: keyof BezierControlPoints, text: string) => {
    setActiveScenarioId(null)
    setDraft(prev => ({ ...prev, [field]: text }))
    if (text.trim() === '') return
    const num = Number(text)
    if (!Number.isFinite(num)) return
    if ((field === 'x1' || field === 'x2') && (num < MIN_X || num > MAX_X)) {
      return
    }
    setSafePoints(prev => ({ ...prev, [field]: roundCoord(num) }))
  }

  const handleCoordSliderChange = (field: keyof BezierControlPoints, val: number) => {
    setActiveScenarioId(null)
    const clamped =
      field === 'x1' || field === 'x2'
        ? Math.min(MAX_X, Math.max(MIN_X, roundCoord(val, 2)))
        : Math.min(MAX_Y_SLIDER, Math.max(MIN_Y_SLIDER, roundCoord(val, 2)))
    setSafePoints(prev => ({ ...prev, [field]: clamped }))
    setDraft(prev => ({ ...prev, [field]: formatNumber(clamped, 2) }))
  }

  const handleDurationInputChange = (text: string) => {
    setActiveScenarioId(null)
    setDraft(prev => ({ ...prev, durationMs: text }))
    if (text.trim() === '') return
    const num = Number(text)
    if (Number.isFinite(num) && num >= MIN_DURATION_MS && num <= MAX_DURATION_MS) {
      setSafeDurationMs(Math.round(num))
    }
  }

  const handleDurationSliderChange = (val: number) => {
    setActiveScenarioId(null)
    const clamped = Math.round(Math.min(MAX_DURATION_MS, Math.max(MIN_DURATION_MS, val)))
    setSafeDurationMs(clamped)
    setDraft(prev => ({ ...prev, durationMs: String(clamped) }))
  }

  const applyPointsAndDuration = (
    points: BezierControlPoints,
    durationMs: number = safeDurationMs,
  ) => {
    const clean: BezierControlPoints = {
      x1: roundCoord(points.x1),
      y1: roundCoord(points.y1),
      x2: roundCoord(points.x2),
      y2: roundCoord(points.y2),
    }
    setSafePoints(clean)
    setSafeDurationMs(durationMs)
    setDraft(pointsToDrafts(clean, durationMs))
  }

  const handleApplyPreset = (preset: EasingPreset) => {
    setActiveScenarioId(null)
    applyPointsAndDuration(preset.points, safeDurationMs)
    triggerReplay()
  }

  const handleApplyScenario = (scenario: ExampleScenario) => {
    setActiveScenarioId(scenario.id)
    setPreviewMode(scenario.previewMode)
    applyPointsAndDuration(scenario.points, scenario.durationMs)
    triggerReplay()
  }

  const handlePasteApply = () => {
    const parsed = parseCubicBezierString(pasteInput)
    if (!parsed) {
      setPasteError(true)
      return
    }
    setPasteError(false)
    setActiveScenarioId(null)
    applyPointsAndDuration(parsed, safeDurationMs)
    triggerReplay()
  }

  const handleReset = () => {
    setActiveScenarioId(null)
    setPasteError(false)
    applyPointsAndDuration(initialPreset.points, 600)
    triggerReplay()
  }

  // Pointer dragging on SVG handles
  const updateHandleFromClientPos = useCallback(
    (handle: 'p1' | 'p2', clientX: number, clientY: number) => {
      const svg = svgRef.current
      if (!svg) return
      const rect = svg.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return

      const svgX = ((clientX - rect.left) / rect.width) * SVG_SIZE
      const svgY = ((clientY - rect.top) / rect.height) * SVG_SIZE

      const bounds = dragYBoundsRef.current ?? yBounds
      const rawX = (svgX - SVG_PAD_X) / SVG_PLOT_W
      const rawY = bounds.yMax - ((svgY - SVG_PAD_Y) / SVG_PLOT_H) * (bounds.yMax - bounds.yMin)

      const clampedX = roundCoord(Math.min(MAX_X, Math.max(MIN_X, rawX)), 2)
      const clampedY = roundCoord(Math.min(bounds.yMax, Math.max(bounds.yMin, rawY)), 2)

      setActiveScenarioId(null)
      if (handle === 'p1') {
        setSafePoints(prev => ({ ...prev, x1: clampedX, y1: clampedY }))
        setDraft(prev => ({ ...prev, x1: formatNumber(clampedX, 2), y1: formatNumber(clampedY, 2) }))
      } else {
        setSafePoints(prev => ({ ...prev, x2: clampedX, y2: clampedY }))
        setDraft(prev => ({ ...prev, x2: formatNumber(clampedX, 2), y2: formatNumber(clampedY, 2) }))
      }
    },
    [yBounds],
  )

  const handlePointerDownHandle = (
    handle: 'p1' | 'p2',
    e: React.PointerEvent<SVGCircleElement>,
  ) => {
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    dragYBoundsRef.current = yBounds
    setDraggingHandle(handle)
    updateHandleFromClientPos(handle, e.clientX, e.clientY)
  }

  const handlePointerMoveSvg = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingHandle) return
    updateHandleFromClientPos(draggingHandle, e.clientX, e.clientY)
  }

  const handlePointerUpSvg = () => {
    if (!draggingHandle) return
    setDraggingHandle(null)
    dragYBoundsRef.current = null
  }

  // Animation loop & curve progress synchronization
  const replayTokenRef = useRef(0)
  const [replayCount, setReplayCount] = useState(0)

  const triggerReplay = useCallback(() => {
    replayTokenRef.current += 1
    setIsPlaying(true)
    setAnimPhase('start')
    setCurveTime(0)
    setReplayCount(c => c + 1)
  }, [])

  useEffect(() => {
    if (!isPlaying) return

    let rafId = 0
    let startTimer: number | undefined
    let loopTimer: number | undefined
    let animStartTs = 0

    // Reset to start before triggering CSS transition to 'end'
    setAnimPhase('start')
    setCurveTime(0)

    startTimer = window.setTimeout(() => {
      setAnimPhase('end')
      animStartTs = performance.now()

      const tick = (now: number) => {
        const elapsed = now - animStartTs
        const progress = Math.min(1, elapsed / safeDurationMs)
        setCurveTime(progress)
        if (progress < 1) {
          rafId = requestAnimationFrame(tick)
        } else if (autoLoop) {
          loopTimer = window.setTimeout(() => {
            setReplayCount(c => c + 1)
          }, 550)
        } else {
          setIsPlaying(false)
        }
      }
      rafId = requestAnimationFrame(tick)
    }, 60)

    return () => {
      if (startTimer) clearTimeout(startTimer)
      if (loopTimer) clearTimeout(loopTimer)
      if (rafId) cancelAnimationFrame(rafId)
    }
  }, [isPlaying, autoLoop, safeDurationMs, safePoints, previewMode, replayCount])

  const curveDotPos = useMemo(() => {
    const y = solveCubicBezierY(safePoints, curveTime)
    return {
      cx: toSvgX(curveTime),
      cy: toSvgY(y),
      yVal: y,
    }
  }, [safePoints, curveTime, toSvgX, toSvgY])

  const sampledCurvePolyline = useMemo(() => {
    const samples = sampleBezierCurve(safePoints, 48)
    return samples.map(pt => `${toSvgX(pt.x).toFixed(1)},${toSvgY(pt.y).toFixed(1)}`).join(' ')
  }, [safePoints, toSvgX, toSvgY])

  const p0 = { x: toSvgX(0), y: toSvgY(0) }
  const p1 = { x: toSvgX(safePoints.x1), y: toSvgY(safePoints.y1) }
  const p2 = { x: toSvgX(safePoints.x2), y: toSvgY(safePoints.y2) }
  const p3 = { x: toSvgX(1), y: toSvgY(1) }

  const filteredPresets = useMemo(() => {
    if (presetCategory === 'all') return EASING_PRESETS
    return EASING_PRESETS.filter(p => p.category === presetCategory)
  }, [presetCategory])

  const buildPreviewTargetStyle = (timingFn: string): React.CSSProperties => {
    const isEnd = animPhase === 'end'
    const baseTransition =
      animPhase === 'start'
        ? 'none'
        : `transform ${safeDurationMs}ms ${timingFn}, opacity ${safeDurationMs}ms ${timingFn}`

    switch (previewMode) {
      case 'translate':
        return {
          transition: baseTransition,
          transform: isEnd ? 'translateX(100%)' : 'translateX(0)',
        }
      case 'scale':
        return {
          transition: baseTransition,
          transform: isEnd ? 'scale(1)' : 'scale(0.35)',
        }
      case 'opacity':
        return {
          transition: baseTransition,
          opacity: isEnd ? 1 : 0.08,
          transform: isEnd ? 'translateY(0px)' : 'translateY(8px)',
        }
      case 'rotate':
        return {
          transition: baseTransition,
          transform: isEnd ? 'rotate(360deg)' : 'rotate(0deg)',
        }
    }
  }

  return (
    <ToolPage>
      <div className="flex flex-col gap-6">
        {/* 校验错误横幅 */}
        {!validation.valid && (
          <div
            role="alert"
            data-testid="validation-alert"
            className="rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 p-4 text-sm text-red-700 dark:text-red-300"
          >
            <div className="font-semibold flex items-center gap-2 mb-1.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{copy.errorBannerTitle}</span>
            </div>
            <ul className="list-disc pl-5 space-y-1 text-xs">
              {validationMessages.map((msg, idx) => (
                <li key={idx}>{msg}</li>
              ))}
            </ul>
          </div>
        )}

        {/* 主体两栏布局 */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* 左栏：SVG 贝塞尔曲线编辑器 + 控制点参数 */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            <div className="card p-5 sm:p-6 flex flex-col gap-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold flex items-center gap-2">
                    <Activity className="w-4 h-4 text-brand-500" />
                    <span>{copy.curveTitle}</span>
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {copy.curveHint}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleReset}
                  className="btn btn-sm btn-ghost shrink-0"
                  title={copy.resetBtn}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{copy.resetBtn}</span>
                </button>
              </div>

              {/* 状态徽标 */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-medium ${
                    overshootActive
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300/60 dark:border-amber-800'
                      : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                  }`}
                >
                  {overshootActive ? copy.overshootBadge : copy.standardRangeBadge}
                </span>
                {matchedPreset && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 font-mono border border-brand-200 dark:border-brand-800">
                    {matchedPreset.id}
                  </span>
                )}
              </div>

              {/* SVG 曲线画布 */}
              <div className="relative rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/60 p-2 select-none">
                <svg
                  ref={svgRef}
                  viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`}
                  className="w-full h-auto max-h-[360px] touch-none"
                  onPointerMove={handlePointerMoveSvg}
                  onPointerUp={handlePointerUpSvg}
                  onPointerCancel={handlePointerUpSvg}
                  data-testid="bezier-svg"
                >
                  {/* 过冲区域底色 (y > 1 和 y < 0) */}
                  <rect
                    x={toSvgX(0)}
                    y={SVG_PAD_Y}
                    width={SVG_PLOT_W}
                    height={Math.max(0, toSvgY(1) - SVG_PAD_Y)}
                    className="fill-amber-500/5 dark:fill-amber-400/5"
                  />
                  <rect
                    x={toSvgX(0)}
                    y={toSvgY(0)}
                    width={SVG_PLOT_W}
                    height={Math.max(0, SVG_SIZE - SVG_PAD_Y - toSvgY(0))}
                    className="fill-amber-500/5 dark:fill-amber-400/5"
                  />

                  {/* [0,1]x[0,1] 核心单元框 */}
                  <rect
                    x={toSvgX(0)}
                    y={toSvgY(1)}
                    width={SVG_PLOT_W}
                    height={toSvgY(0) - toSvgY(1)}
                    className="fill-white/80 dark:fill-gray-950/70 stroke-gray-300 dark:stroke-gray-700"
                    strokeWidth="1.2"
                  />

                  {/* 网格线 */}
                  {[0.25, 0.5, 0.75].map(step => (
                    <g key={step}>
                      <line
                        x1={toSvgX(step)}
                        y1={toSvgY(1)}
                        x2={toSvgX(step)}
                        y2={toSvgY(0)}
                        className="stroke-gray-200 dark:stroke-gray-800"
                        strokeWidth="1"
                        strokeDasharray="3 3"
                      />
                      <line
                        x1={toSvgX(0)}
                        y1={toSvgY(step)}
                        x2={toSvgX(1)}
                        y2={toSvgY(step)}
                        className="stroke-gray-200 dark:stroke-gray-800"
                        strokeWidth="1"
                        strokeDasharray="3 3"
                      />
                    </g>
                  ))}

                  {/* Y=0 和 Y=1 刻度标注 */}
                  <text
                    x={toSvgX(0) - 8}
                    y={toSvgY(1) + 4}
                    textAnchor="end"
                    className="fill-gray-400 dark:fill-gray-500 text-[10px] font-mono"
                  >
                    1.0
                  </text>
                  <text
                    x={toSvgX(0) - 8}
                    y={toSvgY(0) + 4}
                    textAnchor="end"
                    className="fill-gray-400 dark:fill-gray-500 text-[10px] font-mono"
                  >
                    0.0
                  </text>
                  <text
                    x={toSvgX(1)}
                    y={toSvgY(0) + 16}
                    textAnchor="middle"
                    className="fill-gray-400 dark:fill-gray-500 text-[10px] font-mono"
                  >
                    1.0
                  </text>

                  {/* 线性对角线参考 */}
                  <line
                    x1={p0.x}
                    y1={p0.y}
                    x2={p3.x}
                    y2={p3.y}
                    className="stroke-gray-300 dark:stroke-gray-700"
                    strokeWidth="1.5"
                    strokeDasharray="5 4"
                  />

                  {/* 控制柄连线 */}
                  <line
                    x1={p0.x}
                    y1={p0.y}
                    x2={p1.x}
                    y2={p1.y}
                    stroke="#6366f1"
                    strokeOpacity="0.65"
                    strokeWidth="1.8"
                  />
                  <line
                    x1={p3.x}
                    y1={p3.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke="#f43f5e"
                    strokeOpacity="0.65"
                    strokeWidth="1.8"
                  />

                  {/* 采样平滑曲线预览 + SVG 三次贝塞尔路径 */}
                  <polyline
                    points={sampledCurvePolyline}
                    fill="none"
                    className="stroke-brand-500/20"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  <path
                    d={`M ${p0.x} ${p0.y} C ${p1.x} ${p1.y}, ${p2.x} ${p2.y}, ${p3.x} ${p3.y}`}
                    fill="none"
                    className="stroke-brand-600 dark:stroke-brand-400"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    data-testid="bezier-path"
                  />

                  {/* 实时进度点 */}
                  <circle
                    cx={curveDotPos.cx}
                    cy={curveDotPos.cy}
                    r="5"
                    className="fill-amber-400 stroke-white dark:stroke-gray-900"
                    strokeWidth="1.8"
                  />

                  {/* 起点与终点 */}
                  <circle cx={p0.x} cy={p0.y} r="4.5" className="fill-gray-500 dark:fill-gray-400" />
                  <circle cx={p3.x} cy={p3.y} r="4.5" className="fill-gray-500 dark:fill-gray-400" />

                  {/* 可拖拽控制点 P1 */}
                  <g className="cursor-grab active:cursor-grabbing">
                    <circle
                      cx={p1.x}
                      cy={p1.y}
                      r="16"
                      fill="transparent"
                      onPointerDown={e => handlePointerDownHandle('p1', e)}
                      data-testid="handle-p1"
                    />
                    <circle
                      cx={p1.x}
                      cy={p1.y}
                      r={draggingHandle === 'p1' ? '9.5' : '7.5'}
                      fill="#6366f1"
                      stroke="#ffffff"
                      strokeWidth="2.5"
                      className="pointer-events-none drop-shadow"
                    />
                  </g>

                  {/* 可拖拽控制点 P2 */}
                  <g className="cursor-grab active:cursor-grabbing">
                    <circle
                      cx={p2.x}
                      cy={p2.y}
                      r="16"
                      fill="transparent"
                      onPointerDown={e => handlePointerDownHandle('p2', e)}
                      data-testid="handle-p2"
                    />
                    <circle
                      cx={p2.x}
                      cy={p2.y}
                      r={draggingHandle === 'p2' ? '9.5' : '7.5'}
                      fill="#f43f5e"
                      stroke="#ffffff"
                      strokeWidth="2.5"
                      className="pointer-events-none drop-shadow"
                    />
                  </g>
                </svg>

                {/* 图例与实时坐标 */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-2 pt-1 text-xs text-gray-500 dark:text-gray-400">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
                      <span>{copy.dragLegendP1}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                      <span>{copy.dragLegendP2}</span>
                    </span>
                  </div>
                  <span className="font-mono text-[11px]">{copy.axisTime}</span>
                </div>
              </div>
            </div>

            {/* 控制点数字输入 + 滑块 */}
            <div className="card p-5 sm:p-6 flex flex-col gap-5">
              <h2 className="text-base font-semibold flex items-center gap-2">
                <Sliders className="w-4 h-4 text-brand-500" />
                <span>{copy.controlsTitle}</span>
              </h2>

              {/* P1 (x1, y1) */}
              <div className="flex flex-col gap-3 p-3.5 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200/70 dark:border-indigo-900/50">
                <div className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
                  <span>{copy.p1Label}</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <label htmlFor="easing-x1" className="font-mono font-medium">
                        x1 (0–1)
                      </label>
                    </div>
                    <input
                      id="easing-x1"
                      type="number"
                      step="0.01"
                      value={draft.x1}
                      onChange={e => handleCoordInputChange('x1', e.target.value)}
                      className={`input-field w-full font-mono text-sm py-1.5 ${
                        invalidFields.has('x1')
                          ? 'border-red-500 focus:border-red-500 focus:ring-red-500/40'
                          : ''
                      }`}
                    />
                    <input
                      type="range"
                      min={MIN_X}
                      max={MAX_X}
                      step="0.01"
                      value={safePoints.x1}
                      onChange={e => handleCoordSliderChange('x1', Number(e.target.value))}
                      aria-label="x1 slider"
                      className="w-full mt-1.5 accent-indigo-500 cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <label htmlFor="easing-y1" className="font-mono font-medium">
                        y1
                      </label>
                    </div>
                    <input
                      id="easing-y1"
                      type="number"
                      step="0.01"
                      value={draft.y1}
                      onChange={e => handleCoordInputChange('y1', e.target.value)}
                      className={`input-field w-full font-mono text-sm py-1.5 ${
                        invalidFields.has('y1')
                          ? 'border-red-500 focus:border-red-500 focus:ring-red-500/40'
                          : ''
                      }`}
                    />
                    <input
                      type="range"
                      min={MIN_Y_SLIDER}
                      max={MAX_Y_SLIDER}
                      step="0.01"
                      value={Math.min(MAX_Y_SLIDER, Math.max(MIN_Y_SLIDER, safePoints.y1))}
                      onChange={e => handleCoordSliderChange('y1', Number(e.target.value))}
                      aria-label="y1 slider"
                      className="w-full mt-1.5 accent-indigo-500 cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {/* P2 (x2, y2) */}
              <div className="flex flex-col gap-3 p-3.5 rounded-xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200/70 dark:border-rose-900/50">
                <div className="text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                  <span>{copy.p2Label}</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <label htmlFor="easing-x2" className="font-mono font-medium">
                        x2 (0–1)
                      </label>
                    </div>
                    <input
                      id="easing-x2"
                      type="number"
                      step="0.01"
                      value={draft.x2}
                      onChange={e => handleCoordInputChange('x2', e.target.value)}
                      className={`input-field w-full font-mono text-sm py-1.5 ${
                        invalidFields.has('x2')
                          ? 'border-red-500 focus:border-red-500 focus:ring-red-500/40'
                          : ''
                      }`}
                    />
                    <input
                      type="range"
                      min={MIN_X}
                      max={MAX_X}
                      step="0.01"
                      value={safePoints.x2}
                      onChange={e => handleCoordSliderChange('x2', Number(e.target.value))}
                      aria-label="x2 slider"
                      className="w-full mt-1.5 accent-rose-500 cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <label htmlFor="easing-y2" className="font-mono font-medium">
                        y2
                      </label>
                    </div>
                    <input
                      id="easing-y2"
                      type="number"
                      step="0.01"
                      value={draft.y2}
                      onChange={e => handleCoordInputChange('y2', e.target.value)}
                      className={`input-field w-full font-mono text-sm py-1.5 ${
                        invalidFields.has('y2')
                          ? 'border-red-500 focus:border-red-500 focus:ring-red-500/40'
                          : ''
                      }`}
                    />
                    <input
                      type="range"
                      min={MIN_Y_SLIDER}
                      max={MAX_Y_SLIDER}
                      step="0.01"
                      value={Math.min(MAX_Y_SLIDER, Math.max(MIN_Y_SLIDER, safePoints.y2))}
                      onChange={e => handleCoordSliderChange('y2', Number(e.target.value))}
                      aria-label="y2 slider"
                      className="w-full mt-1.5 accent-rose-500 cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {/* 持续时长 */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-3">
                  <label htmlFor="easing-duration" className="label mb-0">
                    {copy.durationLabel}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="easing-duration"
                      type="number"
                      min={MIN_DURATION_MS}
                      max={MAX_DURATION_MS}
                      step="50"
                      value={draft.durationMs}
                      onChange={e => handleDurationInputChange(e.target.value)}
                      className={`input-field w-24 text-right font-mono py-1 ${
                        invalidFields.has('durationMs')
                          ? 'border-red-500 focus:border-red-500 focus:ring-red-500/40'
                          : ''
                      }`}
                    />
                    <span className="text-xs text-gray-500 font-mono">ms</span>
                  </div>
                </div>
                <input
                  type="range"
                  min={100}
                  max={3000}
                  step="50"
                  value={Math.min(3000, Math.max(100, safeDurationMs))}
                  onChange={e => handleDurationSliderChange(Number(e.target.value))}
                  aria-label="duration slider"
                  className="w-full accent-brand-600 cursor-pointer"
                />
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_DURATIONS.map(ms => (
                    <button
                      key={ms}
                      type="button"
                      onClick={() => handleDurationSliderChange(ms)}
                      className={`px-2 py-0.5 rounded text-xs font-mono border transition-colors ${
                        safeDurationMs === ms
                          ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300'
                          : 'border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800'
                      }`}
                    >
                      {ms}ms
                    </button>
                  ))}
                </div>
              </div>

              {/* 快速导入 cubic-bezier(...) */}
              <div className="pt-2 border-t border-gray-200 dark:border-gray-800 flex flex-col gap-1.5">
                <label htmlFor="paste-bezier" className="text-xs font-medium text-gray-600 dark:text-gray-400">
                  {copy.pasteLabel}
                </label>
                <div className="flex gap-2">
                  <input
                    id="paste-bezier"
                    type="text"
                    value={pasteInput}
                    onChange={e => {
                      setPasteInput(e.target.value)
                      if (pasteError) setPasteError(false)
                    }}
                    onKeyDown={e => {
                      if (e.key === 'Enter') handlePasteApply()
                    }}
                    placeholder={copy.pastePlaceholder}
                    className="input-field flex-1 font-mono text-xs py-1.5"
                  />
                  <button
                    type="button"
                    onClick={handlePasteApply}
                    className="btn btn-sm btn-secondary shrink-0"
                  >
                    {copy.pasteApplyBtn}
                  </button>
                </div>
                {pasteError && (
                  <p className="text-xs text-red-500">{copy.pasteInvalidMsg}</p>
                )}
              </div>
            </div>
          </div>

          {/* 右栏：动画实时预览 + 4个示例场景 + CSS 代码输出 */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            {/* 动画实时预览 */}
            <div className="card p-5 sm:p-6 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold flex items-center gap-2">
                    <Play className="w-4 h-4 text-brand-500" />
                    <span>{copy.previewTitle}</span>
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {copy.previewHint}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={triggerReplay}
                    className="btn btn-sm btn-primary"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>{copy.replayBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPlaying(p => !p)}
                    className="btn btn-sm btn-secondary"
                  >
                    {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{isPlaying ? copy.pauseBtn : copy.resumeBtn}</span>
                  </button>
                </div>
              </div>

              {/* 预览模式与形状切换 */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
                  {(['translate', 'scale', 'opacity', 'rotate'] as PreviewMode[]).map(mode => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        setPreviewMode(mode)
                        triggerReplay()
                      }}
                      className={`btn btn-sm ${previewMode === mode ? 'btn-primary' : 'btn-secondary'}`}
                    >
                      {copy.previewModes[mode]}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-3 text-xs">
                  <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setPreviewShape('ball')}
                      className={`px-2.5 py-1 flex items-center gap-1 ${
                        previewShape === 'ball'
                          ? 'bg-brand-500 text-white'
                          : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300'
                      }`}
                    >
                      <Circle className="w-3 h-3" />
                      <span>{copy.shapeBall}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewShape('box')}
                      className={`px-2.5 py-1 flex items-center gap-1 ${
                        previewShape === 'box'
                          ? 'bg-brand-500 text-white'
                          : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300'
                      }`}
                    >
                      <Square className="w-3 h-3" />
                      <span>{copy.shapeBox}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* 选项开关 */}
              <div className="flex flex-wrap items-center gap-4 text-xs text-gray-600 dark:text-gray-300">
                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={autoLoop}
                    onChange={e => {
                      setAutoLoop(e.target.checked)
                      if (e.target.checked && !isPlaying) {
                        triggerReplay()
                      }
                    }}
                    className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span>{copy.autoLoopLabel}</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={compareLinear}
                    onChange={e => setCompareLinear(e.target.checked)}
                    className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span>{copy.compareLinearLabel}</span>
                </label>
              </div>

              {/* 运动轨迹舞台 */}
              <div className="flex flex-col gap-3 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/70 p-4 overflow-hidden">
                {/* 自定义缓动轨道 */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-brand-600 dark:text-brand-400">
                      {copy.customCurveTrackLabel}
                    </span>
                    <span className="font-mono text-gray-500 dark:text-gray-400">
                      {generatedCss.cubicBezier} · {safeDurationMs}ms
                    </span>
                  </div>
                  {previewMode === 'translate' ? (
                    <div className="relative h-14 rounded-lg bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 px-3 flex items-center">
                      <div className="w-full pr-11">
                        <div
                          data-testid="preview-target"
                          style={buildPreviewTargetStyle(generatedCss.cubicBezier)}
                          className="w-full"
                        >
                          <div
                            className={`w-10 h-10 bg-gradient-to-br from-brand-500 to-indigo-600 shadow-md flex items-center justify-center text-white text-xs font-bold ${
                              previewShape === 'ball' ? 'rounded-full' : 'rounded-lg'
                            }`}
                          >
                            A
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="h-24 rounded-lg bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 flex items-center justify-center">
                      <div
                        data-testid="preview-target"
                        style={buildPreviewTargetStyle(generatedCss.cubicBezier)}
                        className={`w-14 h-14 bg-gradient-to-br from-brand-500 to-indigo-600 shadow-md flex items-center justify-center text-white text-xs font-bold ${
                          previewShape === 'ball' ? 'rounded-full' : 'rounded-xl'
                        }`}
                      >
                        {formatNumber(curveDotPos.yVal, 2)}
                      </div>
                    </div>
                  )}
                </div>

                {/* Linear 参考对比轨 */}
                {compareLinear && (
                  <div className="flex flex-col gap-1.5 opacity-85">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-gray-500 dark:text-gray-400">
                        {copy.linearTrackLabel}
                      </span>
                      <span className="font-mono text-gray-400">cubic-bezier(0, 0, 1, 1)</span>
                    </div>
                    {previewMode === 'translate' ? (
                      <div className="relative h-12 rounded-lg bg-white/70 dark:bg-gray-950/60 border border-dashed border-gray-200 dark:border-gray-800 px-3 flex items-center">
                        <div className="w-full pr-10">
                          <div
                            style={buildPreviewTargetStyle('linear')}
                            className="w-full"
                          >
                            <div
                              className={`w-8 h-8 bg-gray-400 dark:bg-gray-600 flex items-center justify-center text-white text-[10px] font-bold ${
                                previewShape === 'ball' ? 'rounded-full' : 'rounded-md'
                              }`}
                            >
                              L
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="h-16 rounded-lg bg-white/70 dark:bg-gray-950/60 border border-dashed border-gray-200 dark:border-gray-800 flex items-center justify-center">
                        <div
                          style={buildPreviewTargetStyle('linear')}
                          className={`w-10 h-10 bg-gray-400 dark:bg-gray-600 flex items-center justify-center text-white text-[10px] font-bold ${
                            previewShape === 'ball' ? 'rounded-full' : 'rounded-lg'
                          }`}
                        >
                          L
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* 4 个示例场景一键填入 */}
            <div className="card p-5 sm:p-6 flex flex-col gap-3">
              <div>
                <h2 className="text-base font-semibold flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-brand-500" />
                  <span>{copy.scenariosTitle}</span>
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {copy.scenariosHint}
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {EXAMPLE_SCENARIOS.map(scenario => {
                  const text = scenario.labels[language] ?? scenario.labels['zh-CN']
                  const isActive = activeScenarioId === scenario.id
                  return (
                    <button
                      key={scenario.id}
                      type="button"
                      onClick={() => handleApplyScenario(scenario)}
                      data-testid={`scenario-${scenario.id}`}
                      className={`text-left p-3.5 rounded-xl border transition-all flex items-start justify-between gap-3 ${
                        isActive
                          ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/40 shadow-sm'
                          : 'border-gray-200 dark:border-gray-800 hover:border-brand-300 dark:hover:border-brand-700 hover:bg-gray-50 dark:hover:bg-gray-900/50'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm">{text.title}</span>
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                            {text.badge}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                          {text.subtitle}
                        </p>
                        <div className="text-[11px] font-mono text-brand-600 dark:text-brand-400 mt-1.5 truncate">
                          {formatCubicBezier(scenario.points)}
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-gray-400 shrink-0 mt-1" />
                    </button>
                  )
                })}
              </div>
            </div>

            {/* CSS 输出区 */}
            <div className="card p-5 sm:p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-base font-semibold">{copy.cssOutputTitle}</h2>
                <CopyButton text={generatedCss.fullSnippet} label={copy.fullSnippetLabel.split('（')[0]} />
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                {[
                  { label: copy.cssValueLabel, value: generatedCss.cubicBezier, testId: 'css-cubic-bezier' },
                  {
                    label: copy.transitionPropLabel,
                    value: generatedCss.transitionTimingFunction,
                    testId: 'css-transition-timing',
                  },
                  {
                    label: copy.animationPropLabel,
                    value: generatedCss.animationTimingFunction,
                    testId: 'css-animation-timing',
                  },
                ].map(item => (
                  <div
                    key={item.testId}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-900/80 border border-gray-200 dark:border-gray-800"
                  >
                    <div className="min-w-0 flex flex-col sm:flex-row sm:items-center sm:gap-3">
                      <span className="text-xs text-gray-500 dark:text-gray-400 shrink-0">
                        {item.label}
                      </span>
                      <code
                        data-testid={item.testId}
                        className="text-xs sm:text-sm font-mono text-gray-900 dark:text-gray-100 truncate"
                      >
                        {item.value}
                      </code>
                    </div>
                    <QuickInlineCopy text={item.value} />
                  </div>
                ))}
              </div>

              <div>
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mb-1.5">
                  <span>{copy.fullSnippetLabel}</span>
                </div>
                <pre
                  data-testid="css-full-snippet"
                  className="p-3.5 rounded-xl bg-gray-900 text-gray-100 text-xs font-mono overflow-x-auto leading-relaxed"
                >
                  {generatedCss.fullSnippet}
                </pre>
              </div>
            </div>
          </div>
        </div>

        {/* 底部全宽：内置预设库 */}
        <div className="card p-5 sm:p-6 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold">{copy.presetsTitle}</h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {copy.presetsCount(EASING_PRESETS.length)}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(['all', 'standard', 'sine', 'cubic', 'expo', 'back'] as const).map(cat => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setPresetCategory(cat)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                    presetCategory === cat
                      ? 'bg-brand-500 text-white'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                  }`}
                >
                  {copy.categories[cat]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {filteredPresets.map(preset => {
              const label = preset.labels[language] ?? preset.labels['zh-CN']
              const isSelected = matchedPreset?.id === preset.id
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleApplyPreset(preset)}
                  data-testid={`preset-${preset.id}`}
                  className={`text-left p-3 rounded-xl border transition-all flex items-center gap-3 ${
                    isSelected
                      ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/40 shadow-sm'
                      : 'border-gray-200 dark:border-gray-800 hover:border-brand-300 dark:hover:border-brand-700 hover:bg-gray-50 dark:hover:bg-gray-900/50'
                  }`}
                >
                  <PresetThumbnail points={preset.points} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold truncate">{label.name}</div>
                    <div className="text-[11px] font-mono text-brand-600 dark:text-brand-400 truncate mt-0.5">
                      {formatCubicBezier(preset.points)}
                    </div>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400 line-clamp-2 mt-0.5">
                      {label.desc}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
