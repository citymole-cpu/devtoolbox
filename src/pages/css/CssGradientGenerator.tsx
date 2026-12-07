import { useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Download,
  GripVertical,
  Palette,
  Plus,
  Shuffle,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  GRADIENT_PRESETS,
  MAX_ANGLE,
  MAX_STOPS,
  MAX_STOP_POSITION,
  MIN_ANGLE,
  MIN_STOPS,
  MIN_STOP_POSITION,
  PNG_RESOLUTIONS,
  RADIAL_POSITIONS,
  RADIAL_SHAPES,
  addColorStop,
  applyGradientPreset,
  buildGradientFunction,
  generateGradientCss,
  generateRandomGradient,
  isValidHexColor,
  normalizeHexColor,
  removeColorStop,
  renderGradientToCanvas,
  reorderStops,
  sortStopsByPosition,
  validateGradientConfig,
  type ColorStop,
  type GradientConfig,
  type GradientPreset,
  type GradientType,
  type PngResolutionId,
  type RadialPosition,
  type RadialShape,
} from '../../lib/cssGradientGenerator'

interface StopDraft {
  id: string
  color: string
  colorText: string
  position: number
  positionText: string
}

interface UiCopy {
  previewTitle: string
  previewHint: string
  sampleOverlayBtn: string
  sampleOverlayHeading: string
  sampleOverlaySub: string
  randomBtn: string
  controlsTitle: string
  gradientTypeLabel: string
  linearLabel: string
  radialLabel: string
  angleLabel: string
  quickAnglesLabel: string
  radialShapeLabel: string
  radialShapes: Record<RadialShape, string>
  radialPositionLabel: string
  radialPositions: Record<RadialPosition, string>
  stopsTitle: string
  stopsCountBadge: (count: number, max: number) => string
  addStopBtn: string
  sortStopsBtn: string
  dragHint: string
  colorLabel: string
  positionLabel: string
  moveUpLabel: string
  moveDownLabel: string
  deleteStopLabel: string
  minStopsTip: string
  cssOutputTitle: string
  includeWebkitLabel: string
  copyCssBtn: string
  exportTitle: string
  resolutionLabel: string
  downloadPngBtn: string
  presetsTitle: string
  presetsCount: (count: number) => string
  errorBannerTitle: string
  errAngle: string
  errStopPosition: (index: number) => string
  errStopColor: (index: number) => string
  errStopsCount: string
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    previewTitle: '实时渐变预览',
    previewHint: '当前样式实时同步至预览画布与下方 CSS 代码',
    sampleOverlayBtn: '示例文字叠层',
    sampleOverlayHeading: 'CSS 渐变视觉预览',
    sampleOverlaySub: '支持多色标平滑过渡与高分辨率 PNG 导出',
    randomBtn: '随机渐变',
    controlsTitle: '渐变参数配置',
    gradientTypeLabel: '渐变类型',
    linearLabel: '线性渐变 (Linear)',
    radialLabel: '径向渐变 (Radial)',
    angleLabel: '线性角度',
    quickAnglesLabel: '常用角度',
    radialShapeLabel: '径向形状',
    radialShapes: {
      circle: '正圆 (circle)',
      ellipse: '椭圆 (ellipse)',
    },
    radialPositionLabel: '中心位置',
    radialPositions: {
      center: '居中 (center)',
      top: '顶部 (top)',
      bottom: '底部 (bottom)',
      left: '左侧 (left)',
      right: '右侧 (right)',
      'top left': '左上 (top left)',
      'top right': '右上 (top right)',
      'bottom left': '左下 (bottom left)',
      'bottom right': '右下 (bottom right)',
    },
    stopsTitle: '色标编辑',
    stopsCountBadge: (count, max) => `${count} / ${max} 个色标`,
    addStopBtn: '添加色标',
    sortStopsBtn: '按位置排序',
    dragHint: '支持拖拽排序或直接修改色值与百分比位置（2–6 个色标）',
    colorLabel: '颜色',
    positionLabel: '位置 (%)',
    moveUpLabel: '上移色标',
    moveDownLabel: '下移色标',
    deleteStopLabel: '删除色标',
    minStopsTip: '至少保留 2 个色标',
    cssOutputTitle: '生成的 CSS 代码',
    includeWebkitLabel: '包含 -webkit- 兼容前缀',
    copyCssBtn: '复制 CSS',
    exportTitle: '导出渐变 PNG',
    resolutionLabel: '导出尺寸',
    downloadPngBtn: '下载 PNG',
    presetsTitle: '预设渐变库',
    presetsCount: count => `${count} 款常用渐变，点击一键应用`,
    errorBannerTitle: '输入校验未通过，请修正以下参数：',
    errAngle: '线性角度必须为 0° 到 360° 之间的有效数字',
    errStopPosition: idx => `第 ${idx + 1} 个色标位置非法：请输入 0–100 之间的数字`,
    errStopColor: idx => `第 ${idx + 1} 个色标颜色非法：请输入有效的 #RRGGBB 或 #RGB 十六进制色值`,
    errStopsCount: '色标数量必须在 2 到 6 个之间',
  },
  'en-US': {
    previewTitle: 'Live Gradient Preview',
    previewHint: 'Updates in real time with your gradient controls and CSS output',
    sampleOverlayBtn: 'Sample Text Overlay',
    sampleOverlayHeading: 'CSS Gradient Preview',
    sampleOverlaySub: 'Multi-stop smooth transitions with high-resolution PNG export',
    randomBtn: 'Randomize',
    controlsTitle: 'Gradient Controls',
    gradientTypeLabel: 'Gradient Type',
    linearLabel: 'Linear Gradient',
    radialLabel: 'Radial Gradient',
    angleLabel: 'Linear Angle',
    quickAnglesLabel: 'Quick Angles',
    radialShapeLabel: 'Radial Shape',
    radialShapes: {
      circle: 'Circle',
      ellipse: 'Ellipse',
    },
    radialPositionLabel: 'Center Position',
    radialPositions: {
      center: 'Center',
      top: 'Top',
      bottom: 'Bottom',
      left: 'Left',
      right: 'Right',
      'top left': 'Top Left',
      'top right': 'Top Right',
      'bottom left': 'Bottom Left',
      'bottom right': 'Bottom Right',
    },
    stopsTitle: 'Color Stops',
    stopsCountBadge: (count, max) => `${count} / ${max} stops`,
    addStopBtn: 'Add Stop',
    sortStopsBtn: 'Sort by %',
    dragHint: 'Drag rows to reorder stops or edit hex color and percentage (2–6 stops)',
    colorLabel: 'Color',
    positionLabel: 'Position (%)',
    moveUpLabel: 'Move stop up',
    moveDownLabel: 'Move stop down',
    deleteStopLabel: 'Delete stop',
    minStopsTip: 'At least 2 color stops required',
    cssOutputTitle: 'Generated CSS Code',
    includeWebkitLabel: 'Include -webkit- prefix',
    copyCssBtn: 'Copy CSS',
    exportTitle: 'Export Gradient PNG',
    resolutionLabel: 'Resolution',
    downloadPngBtn: 'Download PNG',
    presetsTitle: 'Gradient Presets',
    presetsCount: count => `${count} curated gradients — click to apply`,
    errorBannerTitle: 'Validation failed. Please fix the following:',
    errAngle: 'Linear angle must be a valid number between 0° and 360°',
    errStopPosition: idx => `Stop #${idx + 1} position is invalid: enter a number between 0 and 100`,
    errStopColor: idx => `Stop #${idx + 1} color is invalid: enter a valid #RRGGBB or #RGB hex value`,
    errStopsCount: 'Number of color stops must be between 2 and 6',
  },
  'ja-JP': {
    previewTitle: 'リアルタイムプレビュー',
    previewHint: '設定変更はプレビューと下の CSS コードに即時反映されます',
    sampleOverlayBtn: 'サンプル文字表示',
    sampleOverlayHeading: 'CSS グラデーションプレビュー',
    sampleOverlaySub: '複数カラーストップと高解像度 PNG エクスポートに対応',
    randomBtn: 'ランダム生成',
    controlsTitle: 'グラデーション設定',
    gradientTypeLabel: 'グラデーション種別',
    linearLabel: '線形 (Linear)',
    radialLabel: '放射状 (Radial)',
    angleLabel: '角度',
    quickAnglesLabel: 'クイック角度',
    radialShapeLabel: '放射形状',
    radialShapes: {
      circle: '正円 (circle)',
      ellipse: '楕円 (ellipse)',
    },
    radialPositionLabel: '中心位置',
    radialPositions: {
      center: '中央 (center)',
      top: '上 (top)',
      bottom: '下 (bottom)',
      left: '左 (left)',
      right: '右 (right)',
      'top left': '左上 (top left)',
      'top right': '右上 (top right)',
      'bottom left': '左下 (bottom left)',
      'bottom right': '右下 (bottom right)',
    },
    stopsTitle: 'カラーストップ編集',
    stopsCountBadge: (count, max) => `${count} / ${max} 個`,
    addStopBtn: 'ストップ追加',
    sortStopsBtn: '位置順に並び替え',
    dragHint: 'ドラッグで並び替え、または色コードと位置（%）を直接編集できます（2〜6個）',
    colorLabel: 'カラー',
    positionLabel: '位置 (%)',
    moveUpLabel: '上へ移動',
    moveDownLabel: '下へ移動',
    deleteStopLabel: '削除',
    minStopsTip: '最低 2 つのカラーストップが必要です',
    cssOutputTitle: '生成された CSS コード',
    includeWebkitLabel: '-webkit- プレフィックスを含める',
    copyCssBtn: 'CSS をコピー',
    exportTitle: 'PNG 画像エクスポート',
    resolutionLabel: '解像度',
    downloadPngBtn: 'PNG をダウンロード',
    presetsTitle: 'プリセットライブラリ',
    presetsCount: count => `${count} 種類の定番グラデーション（クリックで適用）`,
    errorBannerTitle: '入力エラーがあります。以下を修正してください：',
    errAngle: '線形角度は 0°〜360° の有効な数値で入力してください',
    errStopPosition: idx => `${idx + 1} 番目の位置が無効です：0〜100 の数値を入力してください`,
    errStopColor: idx => `${idx + 1} 番目のカラーコードが無効です：#RRGGBB または #RGB 形式で入力してください`,
    errStopsCount: 'カラーストップは 2〜6 個の範囲で設定してください',
  },
}

const QUICK_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315] as const

function toDrafts(stops: readonly ColorStop[]): StopDraft[] {
  return stops.map(s => ({
    id: s.id,
    color: normalizeHexColor(s.color),
    colorText: normalizeHexColor(s.color),
    position: s.position,
    positionText: String(s.position),
  }))
}

export default function CssGradientGenerator() {
  const { language } = useI18n()
  const copy = UI_COPY[language] ?? UI_COPY['zh-CN']

  const idCounterRef = useRef(10)
  const nextStopId = () => {
    idCounterRef.current += 1
    return `stop-${idCounterRef.current}`
  }

  const initialPreset = GRADIENT_PRESETS[2] // Royal Violet
  const [gradientType, setGradientType] = useState<GradientType>(initialPreset.type)
  const [angle, setAngle] = useState<number>(initialPreset.angle)
  const [angleText, setAngleText] = useState<string>(String(initialPreset.angle))
  const [radialShape, setRadialShape] = useState<RadialShape>(initialPreset.radialShape)
  const [radialPosition, setRadialPosition] = useState<RadialPosition>(initialPreset.radialPosition)
  const [stops, setStops] = useState<StopDraft[]>(() =>
    toDrafts(
      initialPreset.stops.map((s, idx) => ({
        id: `stop-${idx + 1}`,
        color: s.color,
        position: s.position,
      })),
    ),
  )
  const [includeWebkit, setIncludeWebkit] = useState<boolean>(false)
  const [showOverlay, setShowOverlay] = useState<boolean>(false)
  const [pngResolution, setPngResolution] = useState<PngResolutionId>('1920x1080')
  const [activePresetId, setActivePresetId] = useState<string | null>(initialPreset.id)
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)

  const parsedAngle = angleText.trim() === '' ? NaN : Number(angleText)

  const rawConfigForValidation: GradientConfig = useMemo(
    () => ({
      type: gradientType,
      angle: parsedAngle,
      radialShape,
      radialPosition,
      stops: stops.map(s => ({
        id: s.id,
        color: s.colorText,
        position: s.positionText.trim() === '' ? NaN : Number(s.positionText),
      })),
      includeWebkit,
    }),
    [gradientType, parsedAngle, radialShape, radialPosition, stops, includeWebkit],
  )

  const validation = useMemo(
    () => validateGradientConfig(rawConfigForValidation),
    [rawConfigForValidation],
  )

  const safeConfig: GradientConfig = useMemo(
    () => ({
      type: gradientType,
      angle,
      radialShape,
      radialPosition,
      stops: stops.map(s => ({
        id: s.id,
        color: s.color,
        position: s.position,
      })),
      includeWebkit,
    }),
    [gradientType, angle, radialShape, radialPosition, stops, includeWebkit],
  )

  const previewGradientValue = useMemo(() => buildGradientFunction(safeConfig), [safeConfig])
  const cssCode = useMemo(() => generateGradientCss(safeConfig), [safeConfig])

  const validationMessages = useMemo(() => {
    return validation.errors.map(err => {
      switch (err.code) {
        case 'invalid_angle':
          return copy.errAngle
        case 'invalid_stop_position':
          return copy.errStopPosition(err.stopIndex ?? 0)
        case 'invalid_stop_color':
          return copy.errStopColor(err.stopIndex ?? 0)
        case 'stops_too_few':
        case 'stops_too_many':
          return copy.errStopsCount
      }
    })
  }, [validation.errors, copy])

  const invalidStopIds = useMemo(() => {
    const posSet = new Set<string>()
    const colorSet = new Set<string>()
    validation.errors.forEach(err => {
      if (!err.stopId) return
      if (err.code === 'invalid_stop_position') posSet.add(err.stopId)
      if (err.code === 'invalid_stop_color') colorSet.add(err.stopId)
    })
    return { posSet, colorSet }
  }, [validation.errors])

  const handleAngleSliderChange = (value: number) => {
    const clamped = Math.max(MIN_ANGLE, Math.min(MAX_ANGLE, value))
    setAngle(clamped)
    setAngleText(String(clamped))
    setActivePresetId(null)
  }

  const handleAngleInputChange = (text: string) => {
    setAngleText(text)
    setActivePresetId(null)
    if (text.trim() === '') return
    const num = Number(text)
    if (Number.isFinite(num) && num >= MIN_ANGLE && num <= MAX_ANGLE) {
      setAngle(Math.round(num))
    }
  }

  const handleStopPickerChange = (id: string, hex: string) => {
    const normalized = normalizeHexColor(hex)
    setActivePresetId(null)
    setStops(prev =>
      prev.map(s => (s.id === id ? { ...s, color: normalized, colorText: normalized } : s)),
    )
  }

  const handleStopColorTextChange = (id: string, text: string) => {
    setActivePresetId(null)
    setStops(prev =>
      prev.map(s => {
        if (s.id !== id) return s
        if (isValidHexColor(text)) {
          return { ...s, color: normalizeHexColor(text), colorText: text }
        }
        return { ...s, colorText: text }
      }),
    )
  }

  const handleStopPositionSlider = (id: string, pos: number) => {
    const clamped = Math.max(MIN_STOP_POSITION, Math.min(MAX_STOP_POSITION, pos))
    setActivePresetId(null)
    setStops(prev =>
      prev.map(s => (s.id === id ? { ...s, position: clamped, positionText: String(clamped) } : s)),
    )
  }

  const handleStopPositionText = (id: string, text: string) => {
    setActivePresetId(null)
    setStops(prev =>
      prev.map(s => {
        if (s.id !== id) return s
        if (text.trim() !== '') {
          const num = Number(text)
          if (Number.isFinite(num) && num >= MIN_STOP_POSITION && num <= MAX_STOP_POSITION) {
            return { ...s, position: Math.round(num * 10) / 10, positionText: text }
          }
        }
        return { ...s, positionText: text }
      }),
    )
  }

  const handleAddStop = () => {
    if (stops.length >= MAX_STOPS) return
    setActivePresetId(null)
    const nextStops = addColorStop(
      stops.map(s => ({ id: s.id, color: s.color, position: s.position })),
      nextStopId(),
    )
    setStops(toDrafts(nextStops))
  }

  const handleRemoveStop = (id: string) => {
    if (stops.length <= MIN_STOPS) return
    setActivePresetId(null)
    const nextStops = removeColorStop(
      stops.map(s => ({ id: s.id, color: s.color, position: s.position })),
      id,
    )
    setStops(toDrafts(nextStops))
  }

  const handleSortStops = () => {
    setActivePresetId(null)
    const sorted = sortStopsByPosition(
      stops.map(s => ({ id: s.id, color: s.color, position: s.position })),
    )
    setStops(toDrafts(sorted))
  }

  const handleReorder = (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) return
    setActivePresetId(null)
    const next = reorderStops(
      stops.map(s => ({ id: s.id, color: s.color, position: s.position })),
      fromIndex,
      toIndex,
    )
    setStops(toDrafts(next))
  }

  const handleApplyPreset = (preset: GradientPreset) => {
    const config = applyGradientPreset(preset, includeWebkit, () => nextStopId())
    setGradientType(config.type)
    setAngle(config.angle)
    setAngleText(String(config.angle))
    setRadialShape(config.radialShape)
    setRadialPosition(config.radialPosition)
    setStops(toDrafts(config.stops))
    setActivePresetId(preset.id)
  }

  const handleRandomize = () => {
    const config = generateRandomGradient(includeWebkit, () => nextStopId())
    setGradientType(config.type)
    setAngle(config.angle)
    setAngleText(String(config.angle))
    setRadialShape(config.radialShape)
    setRadialPosition(config.radialPosition)
    setStops(toDrafts(config.stops))
    setActivePresetId(null)
  }

  const handleDownloadPng = () => {
    if (!validation.valid) return
    const option = PNG_RESOLUTIONS.find(r => r.id === pngResolution) ?? PNG_RESOLUTIONS[0]
    const canvas = document.createElement('canvas')
    renderGradientToCanvas(canvas, safeConfig, option.width, option.height)
    const dataUrl = canvas.toDataURL('image/png')
    const a = document.createElement('a')
    a.href = dataUrl
    a.download = `gradient-${safeConfig.type}-${option.width}x${option.height}.png`
    a.click()
  }

  const gradientBarPreview = useMemo(() => {
    const sorted = sortStopsByPosition(safeConfig.stops)
    const str = sorted.map(s => `${s.color} ${s.position}%`).join(', ')
    return `linear-gradient(90deg, ${str})`
  }, [safeConfig.stops])

  return (
    <ToolPage>
      <div className="flex flex-col gap-6">
        {/* 实时渐变预览区 */}
        <div className="card p-6 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold flex items-center gap-2">
                <Palette className="w-4 h-4 text-brand-500" />
                <span>{copy.previewTitle}</span>
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {copy.previewHint}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowOverlay(v => !v)}
                className={`btn btn-sm ${showOverlay ? 'btn-primary' : 'btn-secondary'}`}
              >
                {copy.sampleOverlayBtn}
              </button>
              <button
                type="button"
                onClick={handleRandomize}
                className="btn btn-sm btn-secondary"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>{copy.randomBtn}</span>
              </button>
            </div>
          </div>

          <div
            className="relative w-full min-h-[220px] sm:min-h-[260px] rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-inner transition-all duration-200 flex items-center justify-center p-6"
            style={{ background: previewGradientValue }}
            data-testid="gradient-preview"
          >
            {showOverlay && (
              <div className="text-center px-6 py-4 rounded-xl bg-black/25 backdrop-blur-sm text-white max-w-lg">
                <div className="text-xl sm:text-2xl font-bold tracking-tight">
                  {copy.sampleOverlayHeading}
                </div>
                <p className="text-xs sm:text-sm text-white/90 mt-1">{copy.sampleOverlaySub}</p>
              </div>
            )}
          </div>

          {/* 水平渐变条指示 */}
          <div className="flex flex-col gap-1.5">
            <div
              className="h-3 w-full rounded-full border border-gray-200 dark:border-gray-700"
              style={{ background: gradientBarPreview }}
            />
            <div className="flex flex-wrap gap-2 text-xs font-mono text-gray-600 dark:text-gray-400">
              {sortStopsByPosition(safeConfig.stops).map(stop => (
                <span
                  key={stop.id}
                  className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-black/15"
                    style={{ backgroundColor: stop.color }}
                  />
                  <span>{stop.color}</span>
                  <span className="text-gray-400">{stop.position}%</span>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* 校验错误横幅 */}
        {!validation.valid && (
          <div
            role="alert"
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

        {/* 主控区：参数配置 + 色标编辑 */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* 左侧：类型、角度/径向参数 & CSS 输出 + PNG 导出 */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            <div className="card p-6 flex flex-col gap-5">
              <h2 className="text-base font-semibold">{copy.controlsTitle}</h2>

              {/* 渐变类型 */}
              <div>
                <label className="label">{copy.gradientTypeLabel}</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setGradientType('linear')
                      setActivePresetId(null)
                    }}
                    className={`btn btn-sm ${
                      gradientType === 'linear' ? 'btn-primary' : 'btn-secondary'
                    }`}
                  >
                    {copy.linearLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setGradientType('radial')
                      setActivePresetId(null)
                    }}
                    className={`btn btn-sm ${
                      gradientType === 'radial' ? 'btn-primary' : 'btn-secondary'
                    }`}
                  >
                    {copy.radialLabel}
                  </button>
                </div>
              </div>

              {gradientType === 'linear' ? (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-3">
                    <label className="label mb-0">{copy.angleLabel}</label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={MIN_ANGLE}
                        max={MAX_ANGLE}
                        value={angleText}
                        onChange={e => handleAngleInputChange(e.target.value)}
                        aria-label={copy.angleLabel}
                        className={`input-field w-20 text-right font-mono py-1 ${
                          validation.errors.some(e => e.code === 'invalid_angle')
                            ? 'border-red-500 focus:border-red-500 focus:ring-red-500/40'
                            : ''
                        }`}
                      />
                      <span className="text-sm text-gray-500">°</span>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={MIN_ANGLE}
                    max={MAX_ANGLE}
                    value={angle}
                    onChange={e => handleAngleSliderChange(Number(e.target.value))}
                    className="w-full accent-brand-600 cursor-pointer"
                  />
                  <div>
                    <span className="block text-xs text-gray-500 dark:text-gray-400 mb-1.5">
                      {copy.quickAnglesLabel}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_ANGLES.map(a => (
                        <button
                          key={a}
                          type="button"
                          onClick={() => handleAngleSliderChange(a)}
                          className={`px-2 py-1 rounded text-xs font-mono border transition-colors ${
                            angle === a
                              ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300'
                              : 'border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800'
                          }`}
                        >
                          {a}°
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  <div>
                    <label className="label">{copy.radialShapeLabel}</label>
                    <div className="grid grid-cols-2 gap-2">
                      {RADIAL_SHAPES.map(shape => (
                        <button
                          key={shape}
                          type="button"
                          onClick={() => {
                            setRadialShape(shape)
                            setActivePresetId(null)
                          }}
                          className={`btn btn-sm ${
                            radialShape === shape ? 'btn-primary' : 'btn-secondary'
                          }`}
                        >
                          {copy.radialShapes[shape]}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="label">{copy.radialPositionLabel}</label>
                    <select
                      value={radialPosition}
                      onChange={e => {
                        setRadialPosition(e.target.value as RadialPosition)
                        setActivePresetId(null)
                      }}
                      className="select-field w-full"
                    >
                      {RADIAL_POSITIONS.map(pos => (
                        <option key={pos} value={pos}>
                          {copy.radialPositions[pos]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>

            {/* 导出 PNG */}
            <div className="card p-6 flex flex-col gap-4">
              <h2 className="text-base font-semibold">{copy.exportTitle}</h2>
              <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                <div className="flex-1">
                  <label className="label">{copy.resolutionLabel}</label>
                  <select
                    value={pngResolution}
                    onChange={e => setPngResolution(e.target.value as PngResolutionId)}
                    className="select-field w-full"
                  >
                    {PNG_RESOLUTIONS.map(opt => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadPng}
                  disabled={!validation.valid}
                  className="btn btn-primary shrink-0"
                >
                  <Download className="w-4 h-4" />
                  <span>{copy.downloadPngBtn}</span>
                </button>
              </div>
            </div>
          </div>

          {/* 右侧：色标编辑（支持增删、位置、拖拽排序） */}
          <div className="lg:col-span-7 card p-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold">{copy.stopsTitle}</h2>
                <span className="badge bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                  {copy.stopsCountBadge(stops.length, MAX_STOPS)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSortStops}
                  className="btn btn-sm btn-secondary"
                >
                  <ArrowUpDown className="w-3.5 h-3.5" />
                  <span>{copy.sortStopsBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={handleAddStop}
                  disabled={stops.length >= MAX_STOPS}
                  className="btn btn-sm btn-primary"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{copy.addStopBtn}</span>
                </button>
              </div>
            </div>

            <p className="text-xs text-gray-500 dark:text-gray-400">{copy.dragHint}</p>

            <div className="flex flex-col gap-3">
              {stops.map((stop, idx) => {
                const posInvalid = invalidStopIds.posSet.has(stop.id)
                const colorInvalid = invalidStopIds.colorSet.has(stop.id)
                const isDragTarget = dragOverIndex === idx && dragIndex !== idx

                return (
                  <div
                    key={stop.id}
                    draggable
                    onDragStart={() => setDragIndex(idx)}
                    onDragOver={e => {
                      e.preventDefault()
                      if (dragOverIndex !== idx) setDragOverIndex(idx)
                    }}
                    onDrop={e => {
                      e.preventDefault()
                      if (dragIndex !== null) {
                        handleReorder(dragIndex, idx)
                      }
                      setDragIndex(null)
                      setDragOverIndex(null)
                    }}
                    onDragEnd={() => {
                      setDragIndex(null)
                      setDragOverIndex(null)
                    }}
                    className={`rounded-xl border p-3.5 bg-gray-50/70 dark:bg-gray-800/40 transition-colors ${
                      isDragTarget
                        ? 'border-brand-500 ring-2 ring-brand-500/20'
                        : 'border-gray-200 dark:border-gray-700'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-3">
                      {/* 拖拽手柄 */}
                      <div
                        className="cursor-grab active:cursor-grabbing text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                        title={copy.dragHint}
                      >
                        <GripVertical className="w-4 h-4" />
                      </div>

                      {/* 序号 */}
                      <span className="w-5 text-xs font-mono text-gray-500 text-center">
                        #{idx + 1}
                      </span>

                      {/* 颜色拾取与 Hex 输入 */}
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={stop.color}
                          onChange={e => handleStopPickerChange(stop.id, e.target.value)}
                          aria-label={`${copy.colorLabel} #${idx + 1}`}
                          className="w-9 h-9 rounded-lg border border-gray-300 dark:border-gray-600 cursor-pointer bg-transparent p-0.5"
                        />
                        <input
                          type="text"
                          value={stop.colorText}
                          onChange={e => handleStopColorTextChange(stop.id, e.target.value)}
                          maxLength={7}
                          aria-label={`${copy.colorLabel} Hex #${idx + 1}`}
                          className={`input-field w-24 font-mono text-xs py-1.5 uppercase ${
                            colorInvalid
                              ? 'border-red-500 focus:border-red-500 focus:ring-red-500/40'
                              : ''
                          }`}
                        />
                      </div>

                      {/* 位置滑杆与数字输入 */}
                      <div className="flex-1 min-w-[150px] flex items-center gap-2.5">
                        <input
                          type="range"
                          min={MIN_STOP_POSITION}
                          max={MAX_STOP_POSITION}
                          value={stop.position}
                          onChange={e => handleStopPositionSlider(stop.id, Number(e.target.value))}
                          className="flex-1 accent-brand-600 cursor-pointer"
                        />
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={MIN_STOP_POSITION}
                            max={MAX_STOP_POSITION}
                            value={stop.positionText}
                            onChange={e => handleStopPositionText(stop.id, e.target.value)}
                            aria-label={`${copy.positionLabel} #${idx + 1}`}
                            className={`input-field w-16 text-right font-mono text-xs py-1.5 ${
                              posInvalid
                                ? 'border-red-500 focus:border-red-500 focus:ring-red-500/40'
                                : ''
                            }`}
                          />
                          <span className="text-xs text-gray-500">%</span>
                        </div>
                      </div>

                      {/* 上移 / 下移 / 删除 */}
                      <div className="flex items-center gap-1 ml-auto">
                        <button
                          type="button"
                          onClick={() => handleReorder(idx, idx - 1)}
                          disabled={idx === 0}
                          className="btn-icon disabled:opacity-30 disabled:cursor-not-allowed"
                          title={copy.moveUpLabel}
                          aria-label={copy.moveUpLabel}
                        >
                          <ArrowUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReorder(idx, idx + 1)}
                          disabled={idx === stops.length - 1}
                          className="btn-icon disabled:opacity-30 disabled:cursor-not-allowed"
                          title={copy.moveDownLabel}
                          aria-label={copy.moveDownLabel}
                        >
                          <ArrowDown className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveStop(stop.id)}
                          disabled={stops.length <= MIN_STOPS}
                          className="btn-icon text-red-500 hover:text-red-600 disabled:opacity-30 disabled:cursor-not-allowed"
                          title={
                            stops.length <= MIN_STOPS ? copy.minStopsTip : copy.deleteStopLabel
                          }
                          aria-label={copy.deleteStopLabel}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* 生成的 CSS 代码 */}
        <div className="card p-6 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold">{copy.cssOutputTitle}</h2>
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeWebkit}
                  onChange={e => setIncludeWebkit(e.target.checked)}
                  className="w-4 h-4 rounded accent-brand-600"
                />
                <span>{copy.includeWebkitLabel}</span>
              </label>
              <CopyButton text={cssCode} label={copy.copyCssBtn} />
            </div>
          </div>
          <pre className="bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-lg p-4 text-sm font-mono overflow-x-auto whitespace-pre">
            {cssCode}
          </pre>
        </div>

        {/* 预设渐变库 */}
        <div className="card p-6 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-brand-500" />
              <span>{copy.presetsTitle}</span>
            </h2>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {copy.presetsCount(GRADIENT_PRESETS.length)}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3">
            {GRADIENT_PRESETS.map(preset => {
              const previewBg = buildGradientFunction({
                type: preset.type,
                angle: preset.angle,
                radialShape: preset.radialShape,
                radialPosition: preset.radialPosition,
                stops: preset.stops.map((s, idx) => ({
                  id: `${preset.id}-${idx}`,
                  color: s.color,
                  position: s.position,
                })),
                includeWebkit: false,
              })
              const isSelected = activePresetId === preset.id
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleApplyPreset(preset)}
                  className={`group text-left rounded-xl border p-2 transition-all hover:shadow-md ${
                    isSelected
                      ? 'border-brand-500 ring-2 ring-brand-500/25 bg-brand-50/40 dark:bg-brand-950/30'
                      : 'border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700'
                  }`}
                >
                  <div
                    className="w-full h-14 rounded-lg border border-black/10 mb-2 group-hover:scale-[1.02] transition-transform"
                    style={{ background: previewBg }}
                  />
                  <div className="text-xs font-medium truncate">
                    {preset.name[language] ?? preset.name['zh-CN']}
                  </div>
                  <div className="text-[11px] font-mono text-gray-400 truncate mt-0.5">
                    {preset.type === 'linear' ? `${preset.angle}°` : preset.radialShape}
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
