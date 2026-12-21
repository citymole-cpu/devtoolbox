import { useMemo, useState } from 'react'
import {
  ArrowLeftRight,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Maximize2,
  SlidersHorizontal,
  Table2,
  Sparkles,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  ASPECT_RATIO_PRESETS,
  analyzeAspectRatio,
  calculateHeightFromWidth,
  calculateWidthFromHeight,
  formatNumber,
  generateScalingTable,
  isAspectRatioError,
  type AspectRatioPreset,
  type AspectRatioValidationError,
  type Orientation,
} from '../../lib/aspectRatioCalculator'

interface UiText {
  presetsTitle: string
  swap: string
  reset: string
  inputCardTitle: string
  widthLabel: string
  heightLabel: string
  simplestRatio: string
  decimalRatio: string
  orientation: string
  orientationLandscape: string
  orientationPortrait: string
  orientationSquare: string
  pixelsLabel: string
  approximateNote: (approx: string, errPct: number) => string
  decimalInputNote: string
  closestPresetExact: (label: string) => string
  closestPresetNear: (label: string, errPct: number) => string
  cssSnippets: string
  copyRatio: string
  copyDimensions: string
  previewTitle: string
  previewSubtitle: string
  previewClampedNote: string
  targetCardTitle: string
  targetRatioLabel: string
  syncFromAbove: string
  byWidthTitle: string
  byHeightTitle: string
  targetWidthLabel: string
  targetHeightLabel: string
  calculatedHeight: string
  calculatedWidth: string
  exactValue: string
  roundedPx: string
  evenPx: string
  exactIntegerTag: string
  roundedTag: string
  tablesCardTitle: string
  tabPresetSizes: string
  tabScalingTable: string
  presetCategoryNote: string
  colName: string
  colWidth: string
  colHeight: string
  colEvenHeight: string
  colPixels: string
  colAction: string
  applyBtn: string
  presetDescriptions: Record<string, string>
  errEmpty: string
  errInvalidNumber: string
  errNonPositive: string
  errOutOfRange: string
  fieldNames: Record<AspectRatioValidationError['field'], string>
}

const UI_TEXT: Record<'zh-CN' | 'en-US' | 'ja-JP', UiText> = {
  'zh-CN': {
    presetsTitle: '常见比例预设',
    swap: '宽高互换',
    reset: '重置',
    inputCardTitle: '由宽高求最简比',
    widthLabel: '宽度 (W)',
    heightLabel: '高度 (H)',
    simplestRatio: '最简整数比',
    decimalRatio: '小数比值',
    orientation: '画面方向',
    orientationLandscape: '横屏 (Landscape)',
    orientationPortrait: '竖屏 (Portrait)',
    orientationSquare: '正方形 (Square)',
    pixelsLabel: '像素总量',
    approximateNote: (approx, errPct) =>
      `近似简比：${approx}（误差约 ${errPct}%）`,
    decimalInputNote: '检测到小数输入：已按小数位放缩约分，并提供近似简比供参考。',
    closestPresetExact: (label) => `精确匹配预设 ${label}`,
    closestPresetNear: (label, errPct) => `接近常用比例 ${label}（偏差 ${errPct}%）`,
    cssSnippets: 'CSS 写法参考',
    copyRatio: '复制比例',
    copyDimensions: '复制尺寸',
    previewTitle: '比例可视化预览',
    previewSubtitle: '实时按当前宽高比缩放渲染参考画框',
    previewClampedNote: '极端长宽比已做可视化安全限幅以保持清晰显示',
    targetCardTitle: '按比例求目标宽 / 高',
    targetRatioLabel: '当前锁定比例',
    syncFromAbove: '同步上方比例',
    byWidthTitle: '已知目标宽 → 求高度',
    byHeightTitle: '已知目标高 → 求宽度',
    targetWidthLabel: '目标宽度 (px)',
    targetHeightLabel: '目标高度 (px)',
    calculatedHeight: '计算高度',
    calculatedWidth: '计算宽度',
    exactValue: '精确值',
    roundedPx: '四舍五入整数',
    evenPx: '视频偶数像素',
    exactIntegerTag: '整除',
    roundedTag: '近似取整',
    tablesCardTitle: '预设标准尺寸与缩放表',
    tabPresetSizes: '常见比例尺寸表',
    tabScalingTable: '当前比例缩放表',
    presetCategoryNote: '点击任意尺寸可直接填入上方计算器，或一键复制。',
    colName: '规格 / 场景',
    colWidth: '宽度',
    colHeight: '高度',
    colEvenHeight: '偶数高 (视频)',
    colPixels: '像素 / MP',
    colAction: '操作',
    applyBtn: '填入',
    presetDescriptions: {
      '16:9': '高清视频 / 显示器 / YouTube',
      '4:3': '传统屏幕 / iPad / PPT',
      '21:9': '带鱼屏 / 超宽银幕',
      '1:1': '正方形 / 头像 / 社媒方图',
      '9:16': '竖屏短视频 / Reels / 抖音',
      '3:2': '单反相机 / 35mm 胶片',
      '2.39:1': '电影变形宽银幕 (Scope)',
      '4:5': 'Instagram 竖图海报',
      '16:10': '笔记本屏幕 / MacBook',
    },
    errEmpty: '不能为空',
    errInvalidNumber: '请输入有效数字',
    errNonPositive: '必须大于 0',
    errOutOfRange: '数值超出允许范围',
    fieldNames: {
      width: '宽度',
      height: '高度',
      ratioW: '比例宽',
      ratioH: '比例高',
      targetWidth: '目标宽度',
      targetHeight: '目标高度',
    },
  },
  'en-US': {
    presetsTitle: 'Common Aspect Ratio Presets',
    swap: 'Swap W/H',
    reset: 'Reset',
    inputCardTitle: 'Dimensions to Simplest Ratio',
    widthLabel: 'Width (W)',
    heightLabel: 'Height (H)',
    simplestRatio: 'Simplest Ratio',
    decimalRatio: 'Decimal Ratio',
    orientation: 'Orientation',
    orientationLandscape: 'Landscape',
    orientationPortrait: 'Portrait',
    orientationSquare: 'Square',
    pixelsLabel: 'Total Pixels',
    approximateNote: (approx, errPct) =>
      `Simple approx: ${approx} (~${errPct}% diff)`,
    decimalInputNote:
      'Decimal input detected: reduced via exact decimal scaling, with a simple rational approximation shown for reference.',
    closestPresetExact: (label) => `Exact match: ${label}`,
    closestPresetNear: (label, errPct) => `Close to ${label} (${errPct}% diff)`,
    cssSnippets: 'CSS Snippets',
    copyRatio: 'Copy Ratio',
    copyDimensions: 'Copy Size',
    previewTitle: 'Visual Aspect Ratio Preview',
    previewSubtitle: 'Proportional frame scaled live to the active ratio',
    previewClampedNote: 'Extreme ratios are visually clamped to keep the preview legible',
    targetCardTitle: 'Calculate Missing Width / Height',
    targetRatioLabel: 'Locked Ratio',
    syncFromAbove: 'Sync from Above',
    byWidthTitle: 'Target Width → Height',
    byHeightTitle: 'Target Height → Width',
    targetWidthLabel: 'Target Width (px)',
    targetHeightLabel: 'Target Height (px)',
    calculatedHeight: 'Calculated Height',
    calculatedWidth: 'Calculated Width',
    exactValue: 'Exact',
    roundedPx: 'Rounded Integer',
    evenPx: 'Even (Video)',
    exactIntegerTag: 'Exact',
    roundedTag: 'Rounded',
    tablesCardTitle: 'Preset Resolutions & Scaling Table',
    tabPresetSizes: 'Preset Standard Sizes',
    tabScalingTable: 'Live Scaling Table',
    presetCategoryNote: 'Click any row to load into the calculator or copy W×H.',
    colName: 'Standard / Use Case',
    colWidth: 'Width',
    colHeight: 'Height',
    colEvenHeight: 'Even H (Video)',
    colPixels: 'Pixels / MP',
    colAction: 'Action',
    applyBtn: 'Apply',
    presetDescriptions: {
      '16:9': 'HD / 4K Video / YouTube / Widescreen',
      '4:3': 'Classic TV / iPad / Slides',
      '21:9': 'Ultrawide Monitor / Cinema',
      '1:1': 'Square / Social Feed / Avatar',
      '9:16': 'Vertical Video / Shorts / Reels',
      '3:2': 'DSLR Photo / 35mm Film',
      '2.39:1': 'Anamorphic CinemaScope',
      '4:5': 'Instagram Portrait Post',
      '16:10': 'Laptop / MacBook Display',
    },
    errEmpty: 'is required',
    errInvalidNumber: 'must be a valid number',
    errNonPositive: 'must be greater than 0',
    errOutOfRange: 'exceeds allowed range',
    fieldNames: {
      width: 'Width',
      height: 'Height',
      ratioW: 'Ratio W',
      ratioH: 'Ratio H',
      targetWidth: 'Target width',
      targetHeight: 'Target height',
    },
  },
  'ja-JP': {
    presetsTitle: '定番アスペクト比プリセット',
    swap: '縦横入替',
    reset: 'リセット',
    inputCardTitle: '幅・高さから最簡比を計算',
    widthLabel: '幅 (W)',
    heightLabel: '高さ (H)',
    simplestRatio: '最簡整数比',
    decimalRatio: '小数比',
    orientation: '向き',
    orientationLandscape: '横長 (Landscape)',
    orientationPortrait: '縦長 (Portrait)',
    orientationSquare: '正方形 (Square)',
    pixelsLabel: '総ピクセル数',
    approximateNote: (approx, errPct) =>
      `近似比：${approx}（誤差約 ${errPct}%）`,
    decimalInputNote:
      '小数入力を検出しました。小数桁を整数化して約分し、参考用の近似比も表示しています。',
    closestPresetExact: (label) => `プリセット ${label} に完全一致`,
    closestPresetNear: (label, errPct) => `${label} に近似（差 ${errPct}%）`,
    cssSnippets: 'CSS スニペット',
    copyRatio: '比率をコピー',
    copyDimensions: 'サイズをコピー',
    previewTitle: 'アスペクト比プレビュー',
    previewSubtitle: '現在の縦横比に合わせてフレームをリアルタイム描画',
    previewClampedNote: '極端な比率は見やすさのためプレビュー枠を制限しています',
    targetCardTitle: '指定比率から目標の幅・高さを算出',
    targetRatioLabel: '固定比率',
    syncFromAbove: '上の比率を同期',
    byWidthTitle: '目標の幅 → 高さを計算',
    byHeightTitle: '目標の高さ → 幅を計算',
    targetWidthLabel: '目標の幅 (px)',
    targetHeightLabel: '目標の高さ (px)',
    calculatedHeight: '算出された高さ',
    calculatedWidth: '算出された幅',
    exactValue: '正確値',
    roundedPx: '四捨五入',
    evenPx: '偶数px（動画向け）',
    exactIntegerTag: '整数一致',
    roundedTag: '近似整数',
    tablesCardTitle: 'プリセット解像度・スケーリング表',
    tabPresetSizes: 'プリセット標準サイズ',
    tabScalingTable: '現在比率のスケーリング表',
    presetCategoryNote: '任意のサイズをクリックして上の入力欄へ反映、またはコピーできます。',
    colName: '規格 / 用途',
    colWidth: '幅',
    colHeight: '高さ',
    colEvenHeight: '偶数高 (動画)',
    colPixels: '画素数 / MP',
    colAction: '操作',
    applyBtn: '反映',
    presetDescriptions: {
      '16:9': 'HD / 4K 動画・YouTube・ワイド画面',
      '4:3': '従来モニター・iPad・スライド',
      '21:9': 'ウルトラワイド・シネマ',
      '1:1': '正方形・SNS投稿・アイコン',
      '9:16': '縦動画・Shorts・Reels・TikTok',
      '3:2': '一眼カメラ・35mmフィルム',
      '2.39:1': 'シネマスコープ（映画ワイド）',
      '4:5': 'Instagram 縦長投稿',
      '16:10': 'ノートPC・MacBook 画面',
    },
    errEmpty: 'を入力してください',
    errInvalidNumber: 'は有効な数値ではありません',
    errNonPositive: 'は 0 より大きい数値を入力してください',
    errOutOfRange: 'が許容範囲を超えています',
    fieldNames: {
      width: '幅',
      height: '高さ',
      ratioW: '比率の幅',
      ratioH: '比率の高さ',
      targetWidth: '目標の幅',
      targetHeight: '目標の高さ',
    },
  },
}

function formatError(err: AspectRatioValidationError, text: UiText): string {
  const field = text.fieldNames[err.field]
  switch (err.code) {
    case 'EMPTY':
      return `${field} ${text.errEmpty}`
    case 'INVALID_NUMBER':
      return `${field} ${text.errInvalidNumber}`
    case 'NON_POSITIVE':
      return `${field} ${text.errNonPositive}`
    case 'OUT_OF_RANGE':
      return `${field} ${text.errOutOfRange}`
  }
}

function getOrientationLabel(orientation: Orientation, text: UiText): string {
  if (orientation === 'landscape') return text.orientationLandscape
  if (orientation === 'portrait') return text.orientationPortrait
  return text.orientationSquare
}

export default function AspectRatioCalculator() {
  const { language } = useI18n()
  const text = UI_TEXT[language] ?? UI_TEXT['zh-CN']

  const [widthInput, setWidthInput] = useState('1920')
  const [heightInput, setHeightInput] = useState('1080')
  const [selectedPresetId, setSelectedPresetId] = useState<string>('16:9')

  const [ratioWInput, setRatioWInput] = useState('16')
  const [ratioHInput, setRatioHInput] = useState('9')
  const [targetWidthInput, setTargetWidthInput] = useState('1280')
  const [targetHeightInput, setTargetHeightInput] = useState('720')

  const [activeTableTab, setActiveTableTab] = useState<'presets' | 'scaling'>('presets')

  const analysis = useMemo(
    () => analyzeAspectRatio(widthInput, heightInput),
    [widthInput, heightInput],
  )

  const fromWidthResult = useMemo(
    () => calculateHeightFromWidth(ratioWInput, ratioHInput, targetWidthInput),
    [ratioWInput, ratioHInput, targetWidthInput],
  )

  const fromHeightResult = useMemo(
    () => calculateWidthFromHeight(ratioWInput, ratioHInput, targetHeightInput),
    [ratioWInput, ratioHInput, targetHeightInput],
  )

  const scalingRows = useMemo(
    () => generateScalingTable(ratioWInput, ratioHInput),
    [ratioWInput, ratioHInput],
  )

  const selectedPreset = useMemo(
    () => ASPECT_RATIO_PRESETS.find((p) => p.id === selectedPresetId) ?? ASPECT_RATIO_PRESETS[0],
    [selectedPresetId],
  )

  const applyPreset = (preset: AspectRatioPreset) => {
    setSelectedPresetId(preset.id)
    setWidthInput(String(preset.defaultWidth))
    setHeightInput(String(preset.defaultHeight))
    setRatioWInput(String(preset.ratioW))
    setRatioHInput(String(preset.ratioH))
    setTargetWidthInput(String(preset.defaultWidth))
    setTargetHeightInput(String(preset.defaultHeight))
  }

  const applyDimensions = (w: number, h: number) => {
    setWidthInput(String(w))
    setHeightInput(String(h))
    const next = analyzeAspectRatio(w, h)
    if (next.ok) {
      setRatioWInput(String(next.ratioW))
      setRatioHInput(String(next.ratioH))
      setTargetWidthInput(String(w))
      setTargetHeightInput(String(h))
    }
  }

  const handleSwap = () => {
    setWidthInput(heightInput)
    setHeightInput(widthInput)
    setRatioWInput(ratioHInput)
    setRatioHInput(ratioWInput)
  }

  const handleReset = () => {
    applyPreset(ASPECT_RATIO_PRESETS[0])
    setTargetWidthInput('1280')
    setTargetHeightInput('720')
  }

  const handleSyncRatio = () => {
    if (analysis.ok) {
      setRatioWInput(String(analysis.ratioW))
      setRatioHInput(String(analysis.ratioH))
    }
  }

  // Compute preview rectangle dimensions inside a 240x180 stage
  const previewBox = useMemo(() => {
    const maxW = 240
    const maxH = 176
    if (!analysis.ok) {
      return { w: 192, h: 108, clamped: false }
    }
    const rawRatio = analysis.decimalRatio
    const clampedRatio = Math.min(Math.max(rawRatio, 0.25), 4.2)
    const clamped = rawRatio !== clampedRatio

    let w = maxW
    let h = w / clampedRatio
    if (h > maxH) {
      h = maxH
      w = h * clampedRatio
    }
    return {
      w: Math.round(w),
      h: Math.round(h),
      clamped,
    }
  }, [analysis])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Preset Quick Bar */}
        <div className="card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-gray-200">
              <Sparkles className="w-4 h-4 text-brand-500" />
              <span>{text.presetsTitle}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSwap}
                className="btn-secondary btn-sm"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>{text.swap}</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="btn-ghost btn-sm"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{text.reset}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {ASPECT_RATIO_PRESETS.map((preset) => {
              const active =
                analysis.ok &&
                analysis.closestPreset?.preset.id === preset.id &&
                analysis.closestPreset.isExact
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    active || selectedPresetId === preset.id
                      ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300'
                      : 'border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/60 text-gray-700 dark:text-gray-300 hover:border-brand-300 dark:hover:border-brand-700'
                  }`}
                >
                  <span className="font-mono font-semibold">{preset.label}</span>
                  <span className="ml-1.5 text-[11px] opacity-75">
                    {preset.defaultWidth}×{preset.defaultHeight}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Top 2-Column Section: Width/Height Analysis + Visual Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Dimensions -> Simplest Ratio */}
          <div className="card p-5 lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold flex items-center gap-2">
                <Maximize2 className="w-4 h-4 text-brand-500" />
                <span>{text.inputCardTitle}</span>
              </h2>
              {analysis.ok && (
                <div className="flex items-center gap-1">
                  <CopyButton text={analysis.ratioText} label={text.copyRatio} />
                  <CopyButton
                    text={`${formatNumber(analysis.width)}×${formatNumber(analysis.height)}`}
                    label={text.copyDimensions}
                  />
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ar-width" className="label">
                  {text.widthLabel}
                </label>
                <input
                  id="ar-width"
                  type="text"
                  inputMode="decimal"
                  value={widthInput}
                  onChange={(e) => setWidthInput(e.target.value)}
                  placeholder="1920"
                  className="input-field font-mono"
                />
              </div>
              <div>
                <label htmlFor="ar-height" className="label">
                  {text.heightLabel}
                </label>
                <input
                  id="ar-height"
                  type="text"
                  inputMode="decimal"
                  value={heightInput}
                  onChange={(e) => setHeightInput(e.target.value)}
                  placeholder="1080"
                  className="input-field font-mono"
                />
              </div>
            </div>

            {isAspectRatioError(analysis) ? (
              <div className="p-3 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300 text-sm flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{formatError(analysis, text)}</span>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Key Metrics Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 rounded-lg bg-brand-50/70 dark:bg-brand-950/30 border border-brand-200/70 dark:border-brand-800/60">
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {text.simplestRatio}
                    </div>
                    <div className="mt-1 text-xl font-bold font-mono text-brand-700 dark:text-brand-300">
                      {analysis.ratioText}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-800">
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {text.decimalRatio}
                    </div>
                    <div className="mt-1 text-lg font-semibold font-mono">
                      {analysis.decimalLabel}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-800">
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {text.orientation}
                    </div>
                    <div className="mt-1 text-sm font-semibold">
                      {getOrientationLabel(analysis.orientation, text)}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-800">
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {text.pixelsLabel}
                    </div>
                    <div className="mt-1 text-sm font-semibold font-mono">
                      {analysis.megapixels} MP
                    </div>
                    <div className="text-[11px] text-gray-500 dark:text-gray-400 font-mono">
                      {analysis.totalPixels.toLocaleString()} px
                    </div>
                  </div>
                </div>

                {/* Preset Match / Approximation Hints */}
                <div className="flex flex-wrap gap-2">
                  {analysis.closestPreset && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {analysis.closestPreset.isExact
                        ? text.closestPresetExact(analysis.closestPreset.preset.label)
                        : text.closestPresetNear(
                            analysis.closestPreset.preset.label,
                            analysis.closestPreset.errorPct,
                          )}
                    </span>
                  )}
                  {analysis.approximate && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                      {text.approximateNote(
                        analysis.approximate.label,
                        analysis.approximate.errorPct,
                      )}
                    </span>
                  )}
                </div>

                {analysis.isInputDecimal && (
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {text.decimalInputNote}
                  </p>
                )}

                {/* CSS Snippets */}
                <div className="pt-2 border-t border-gray-100 dark:border-gray-800 space-y-2">
                  <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {text.cssSnippets}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800/70 border border-gray-200 dark:border-gray-800">
                      <code className="text-xs font-mono truncate">
                        aspect-ratio: {analysis.cssAspectRatio};
                      </code>
                      <CopyButton text={`aspect-ratio: ${analysis.cssAspectRatio};`} />
                    </div>
                    <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800/70 border border-gray-200 dark:border-gray-800">
                      <code className="text-xs font-mono truncate">
                        padding-bottom: {analysis.paddingBottomPct}%;
                      </code>
                      <CopyButton text={`padding-bottom: ${analysis.paddingBottomPct}%;`} />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right: Visual Preview */}
          <div className="card p-5 lg:col-span-5 flex flex-col justify-between">
            <div>
              <h2 className="text-base font-semibold">{text.previewTitle}</h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {text.previewSubtitle}
              </p>
            </div>

            <div className="my-4 flex-1 min-h-[210px] rounded-xl border border-dashed border-gray-300 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-950/50 flex items-center justify-center p-4">
              <div
                style={{ width: `${previewBox.w}px`, height: `${previewBox.h}px` }}
                className="relative rounded-lg border-2 border-brand-500 bg-gradient-to-br from-brand-500/15 to-violet-500/15 dark:from-brand-400/20 dark:to-violet-400/20 flex flex-col items-center justify-center transition-all duration-200 shadow-sm"
              >
                <span className="font-mono font-bold text-base text-brand-700 dark:text-brand-300">
                  {analysis.ok ? analysis.ratioText : '—'}
                </span>
                {analysis.ok && (
                  <span className="mt-0.5 text-[11px] font-mono text-gray-600 dark:text-gray-300">
                    {formatNumber(analysis.width)} × {formatNumber(analysis.height)}
                  </span>
                )}
              </div>
            </div>

            {previewBox.clamped && (
              <p className="text-[11px] text-amber-600 dark:text-amber-400">
                {text.previewClampedNote}
              </p>
            )}
          </div>
        </div>

        {/* Middle Section: Target Width <-> Target Height Calculator */}
        <div className="card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-brand-500" />
              <span>{text.targetCardTitle}</span>
            </h2>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {text.targetRatioLabel}:
              </span>
              <input
                type="text"
                inputMode="decimal"
                aria-label={text.fieldNames.ratioW}
                value={ratioWInput}
                onChange={(e) => setRatioWInput(e.target.value)}
                className="w-20 px-2.5 py-1 rounded-lg border bg-white dark:bg-gray-900 font-mono text-sm text-center focus:outline-none focus:ring-2 focus:ring-brand-500/40"
              />
              <span className="font-mono font-bold text-gray-500">:</span>
              <input
                type="text"
                inputMode="decimal"
                aria-label={text.fieldNames.ratioH}
                value={ratioHInput}
                onChange={(e) => setRatioHInput(e.target.value)}
                className="w-20 px-2.5 py-1 rounded-lg border bg-white dark:bg-gray-900 font-mono text-sm text-center focus:outline-none focus:ring-2 focus:ring-brand-500/40"
              />
              <button
                type="button"
                onClick={handleSyncRatio}
                disabled={!analysis.ok}
                className="btn-secondary btn-sm"
              >
                {text.syncFromAbove}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Target Width -> Height */}
            <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30 space-y-3">
              <div className="text-sm font-semibold">{text.byWidthTitle}</div>
              <div>
                <label htmlFor="ar-target-w" className="label">
                  {text.targetWidthLabel}
                </label>
                <input
                  id="ar-target-w"
                  type="text"
                  inputMode="decimal"
                  value={targetWidthInput}
                  onChange={(e) => setTargetWidthInput(e.target.value)}
                  placeholder="1280"
                  className="input-field font-mono"
                />
              </div>

              {isAspectRatioError(fromWidthResult) ? (
                <p className="error-text">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{formatError(fromWidthResult, text)}</span>
                </p>
              ) : (
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {text.calculatedHeight}
                      </div>
                      <div className="text-xl font-bold font-mono text-brand-600 dark:text-brand-400">
                        {formatNumber(fromWidthResult.height, 2)} px
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`badge ${
                          fromWidthResult.isExactInteger
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                            : 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {fromWidthResult.isExactInteger
                          ? text.exactIntegerTag
                          : text.roundedTag}
                      </span>
                      <CopyButton
                        text={`${fromWidthResult.roundedWidth}×${fromWidthResult.roundedHeight}`}
                        label={text.copyDimensions}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="p-2 rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
                      <div className="text-gray-500 dark:text-gray-400">{text.exactValue}</div>
                      <div className="font-mono font-medium mt-0.5">
                        {formatNumber(fromWidthResult.height, 2)}
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
                      <div className="text-gray-500 dark:text-gray-400">{text.roundedPx}</div>
                      <div className="font-mono font-medium mt-0.5">
                        {fromWidthResult.roundedWidth}×{fromWidthResult.roundedHeight}
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
                      <div className="text-gray-500 dark:text-gray-400">{text.evenPx}</div>
                      <div className="font-mono font-medium mt-0.5">
                        {fromWidthResult.evenWidth}×{fromWidthResult.evenHeight}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Target Height -> Width */}
            <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30 space-y-3">
              <div className="text-sm font-semibold">{text.byHeightTitle}</div>
              <div>
                <label htmlFor="ar-target-h" className="label">
                  {text.targetHeightLabel}
                </label>
                <input
                  id="ar-target-h"
                  type="text"
                  inputMode="decimal"
                  value={targetHeightInput}
                  onChange={(e) => setTargetHeightInput(e.target.value)}
                  placeholder="720"
                  className="input-field font-mono"
                />
              </div>

              {isAspectRatioError(fromHeightResult) ? (
                <p className="error-text">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{formatError(fromHeightResult, text)}</span>
                </p>
              ) : (
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {text.calculatedWidth}
                      </div>
                      <div className="text-xl font-bold font-mono text-brand-600 dark:text-brand-400">
                        {formatNumber(fromHeightResult.width, 2)} px
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`badge ${
                          fromHeightResult.isExactInteger
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                            : 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {fromHeightResult.isExactInteger
                          ? text.exactIntegerTag
                          : text.roundedTag}
                      </span>
                      <CopyButton
                        text={`${fromHeightResult.roundedWidth}×${fromHeightResult.roundedHeight}`}
                        label={text.copyDimensions}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="p-2 rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
                      <div className="text-gray-500 dark:text-gray-400">{text.exactValue}</div>
                      <div className="font-mono font-medium mt-0.5">
                        {formatNumber(fromHeightResult.width, 2)}
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
                      <div className="text-gray-500 dark:text-gray-400">{text.roundedPx}</div>
                      <div className="font-mono font-medium mt-0.5">
                        {fromHeightResult.roundedWidth}×{fromHeightResult.roundedHeight}
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
                      <div className="text-gray-500 dark:text-gray-400">{text.evenPx}</div>
                      <div className="font-mono font-medium mt-0.5">
                        {fromHeightResult.evenWidth}×{fromHeightResult.evenHeight}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Section: Preset Sizes & Dynamic Scaling Table */}
        <div className="card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold flex items-center gap-2">
                <Table2 className="w-4 h-4 text-brand-500" />
                <span>{text.tablesCardTitle}</span>
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {text.presetCategoryNote}
              </p>
            </div>

            <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-800 p-0.5 bg-gray-100 dark:bg-gray-800/60">
              <button
                type="button"
                onClick={() => setActiveTableTab('presets')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  activeTableTab === 'presets'
                    ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 shadow-sm'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
                }`}
              >
                {text.tabPresetSizes}
              </button>
              <button
                type="button"
                onClick={() => setActiveTableTab('scaling')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  activeTableTab === 'scaling'
                    ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 shadow-sm'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
                }`}
              >
                {text.tabScalingTable} ({ratioWInput}:{ratioHInput})
              </button>
            </div>
          </div>

          {activeTableTab === 'presets' ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {ASPECT_RATIO_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setSelectedPresetId(preset.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-mono font-medium transition-colors ${
                      selectedPreset.id === preset.id
                        ? 'bg-brand-600 text-white'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="text-xs text-gray-600 dark:text-gray-400">
                <span className="font-mono font-semibold text-gray-900 dark:text-gray-100 mr-2">
                  {selectedPreset.label}
                </span>
                <span>{text.presetDescriptions[selectedPreset.id] ?? ''}</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-4 font-medium">{text.colName}</th>
                      <th className="py-2 pr-4 font-medium">{text.colWidth}</th>
                      <th className="py-2 pr-4 font-medium">{text.colHeight}</th>
                      <th className="py-2 pr-4 font-medium">{text.colPixels}</th>
                      <th className="py-2 text-right font-medium">{text.colAction}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                    {selectedPreset.resolutions.map((res) => {
                      const mp = Number(((res.width * res.height) / 1_000_000).toFixed(2))
                      return (
                        <tr
                          key={`${selectedPreset.id}-${res.width}x${res.height}`}
                          className="hover:bg-gray-50 dark:hover:bg-gray-800/40"
                        >
                          <td className="py-2.5 pr-4 font-medium">{res.label}</td>
                          <td className="py-2.5 pr-4 font-mono">{res.width} px</td>
                          <td className="py-2.5 pr-4 font-mono">{res.height} px</td>
                          <td className="py-2.5 pr-4 font-mono text-gray-500 dark:text-gray-400">
                            {mp} MP
                          </td>
                          <td className="py-2.5 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => applyDimensions(res.width, res.height)}
                                className="btn-secondary btn-sm"
                              >
                                {text.applyBtn}
                              </button>
                              <CopyButton text={`${res.width}×${res.height}`} />
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                    <th className="py-2 pr-4 font-medium">{text.colWidth}</th>
                    <th className="py-2 pr-4 font-medium">{text.colHeight}</th>
                    <th className="py-2 pr-4 font-medium">{text.colEvenHeight}</th>
                    <th className="py-2 pr-4 font-medium">{text.colPixels}</th>
                    <th className="py-2 text-right font-medium">{text.colAction}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                  {scalingRows.map((row) => (
                    <tr
                      key={row.width}
                      className="hover:bg-gray-50 dark:hover:bg-gray-800/40"
                    >
                      <td className="py-2.5 pr-4 font-mono font-medium">{row.width} px</td>
                      <td className="py-2.5 pr-4 font-mono">
                        <span>{row.height} px</span>
                        {row.isExactInteger ? (
                          <span className="ml-2 badge bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                            {text.exactIntegerTag}
                          </span>
                        ) : (
                          <span className="ml-2 text-xs text-gray-400">
                            ({row.exactHeight})
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-gray-600 dark:text-gray-300">
                        {row.width}×{row.evenHeight}
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-gray-500 dark:text-gray-400">
                        {row.megapixels} MP
                      </td>
                      <td className="py-2.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => applyDimensions(row.width, row.height)}
                            className="btn-secondary btn-sm"
                          >
                            {text.applyBtn}
                          </button>
                          <CopyButton text={`${row.width}×${row.height}`} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </ToolPage>
  )
}
