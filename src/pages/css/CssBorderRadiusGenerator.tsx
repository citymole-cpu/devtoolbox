import { useMemo, useState } from 'react'
import {
  AlertCircle,
  Code2,
  Link2,
  Maximize2,
  RotateCcw,
  Sliders,
  Sparkles,
  Square,
  Unlink2,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  BORDER_RADIUS_PRESETS,
  CORNER_KEYS,
  DEFAULT_BORDER_RADIUS_INPUT,
  MAX_RADIUS_BY_UNIT,
  SLIDER_MAX_BY_UNIT,
  areCornersUniform,
  createUniformCorners,
  generateBorderRadius,
  type BorderRadiusError,
  type BorderRadiusErrorCode,
  type BorderRadiusPreset,
  type BorderRadiusUnit,
  type CornerKey,
  type CornerValues,
} from '../../lib/cssBorderRadiusGenerator'

type PreviewStyle = 'gradient' | 'solid' | 'outline'

interface PresetCopy {
  label: string
  hint: string
}

interface UiCopy {
  presetsTitle: string
  presetsHint: string
  resetBtn: string
  controlsTitle: string
  unitLabel: string
  ellipticalLabel: string
  ellipticalHint: string
  syncUniformLabel: string
  syncAllBtn: string
  uniformSliderLabel: string
  linkedBadge: string
  independentBadge: string
  horizontalGroup: string
  verticalGroup: string
  corners: Record<CornerKey, string>
  cornerShort: Record<CornerKey, string>
  previewTitle: string
  previewHint: string
  previewWidth: string
  previewHeight: string
  previewStyleLabel: string
  styleGradient: string
  styleSolid: string
  styleOutline: string
  outputTitle: string
  cssDeclLabel: string
  tailwindLabel: string
  cssRuleLabel: string
  expandedLabel: string
  copyCss: string
  copyTailwind: string
  copyRule: string
  copyExpanded: string
  ellipticalActiveTag: string
  shorthandTag: string
  errorTitle: string
  axisNames: { horizontal: string; vertical: string }
  errors: Record<BorderRadiusErrorCode, string>
  presets: Record<string, PresetCopy>
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    presetsTitle: '快捷预设',
    presetsHint: '点击一键载入常用卡片、胶囊、气泡与有机椭圆圆角效果',
    resetBtn: '重置默认',
    controlsTitle: '圆角参数配置',
    unitLabel: '单位',
    ellipticalLabel: '椭圆双半径 (H / V)',
    ellipticalHint: '开启后可分别调节水平与垂直圆角半径，生成 border-radius: h / v 语法',
    syncUniformLabel: '统一半径一键同步',
    syncAllBtn: '同步四角',
    uniformSliderLabel: '统一设置全部四角',
    linkedBadge: '四角同步',
    independentBadge: '四角独立',
    horizontalGroup: '水平半径 (Horizontal)',
    verticalGroup: '垂直半径 (Vertical)',
    corners: {
      topLeft: '左上角 (Top Left)',
      topRight: '右上角 (Top Right)',
      bottomRight: '右下角 (Bottom Right)',
      bottomLeft: '左下角 (Bottom Left)',
    },
    cornerShort: {
      topLeft: '左上',
      topRight: '右上',
      bottomRight: '右下',
      bottomLeft: '左下',
    },
    previewTitle: '实时视觉预览',
    previewHint: '调节下方滑杆或输入框即时预览圆角效果',
    previewWidth: '宽',
    previewHeight: '高',
    previewStyleLabel: '样式',
    styleGradient: '渐变填充',
    styleSolid: '纯色填充',
    styleOutline: '描边线框',
    outputTitle: '生成代码',
    cssDeclLabel: '标准 CSS 声明',
    tailwindLabel: 'Tailwind 任意值类名',
    cssRuleLabel: '完整 CSS 规则块',
    expandedLabel: '四角展开声明',
    copyCss: '复制 CSS',
    copyTailwind: '复制类名',
    copyRule: '复制规则',
    copyExpanded: '复制展开',
    ellipticalActiveTag: '椭圆语法 (h / v)',
    shorthandTag: '自动简写',
    errorTitle: '输入参数有误',
    axisNames: { horizontal: '水平半径', vertical: '垂直半径' },
    errors: {
      INVALID_UNIT: '单位仅支持 px 或 %。',
      INVALID_NUMBER: '请输入有效的数字（不能留空或包含非数字字符）。',
      NEGATIVE_VALUE: '圆角半径不能为负数。',
      EXCEEDS_MAX: '圆角半径超出允许上限。',
    },
    presets: {
      'soft-card': { label: '柔和卡片', hint: '16px 统一圆角' },
      pill: { label: '胶囊按钮', hint: '999px 胶囊形' },
      circle: { label: '正圆头像', hint: '50% 圆形' },
      leaf: { label: '叶片形状', hint: '64px 0 对角圆角' },
      'speech-bubble': { label: '聊天气泡', hint: '左下尖角气泡' },
      arch: { label: '拱门顶部', hint: '50% 50% 0 0' },
      'organic-blob': { label: '有机斑点', hint: '椭圆双半径变形' },
      pebble: { label: '鹅卵石', hint: '不对称有机曲线' },
    },
  },
  'en-US': {
    presetsTitle: 'Quick Presets',
    presetsHint: 'Load common card, pill, speech bubble, and organic elliptical corner shapes in one click',
    resetBtn: 'Reset',
    controlsTitle: 'Corner Radius Controls',
    unitLabel: 'Unit',
    ellipticalLabel: 'Elliptical (H / V)',
    ellipticalHint: 'Enable separate horizontal and vertical corner radii using CSS border-radius: h / v syntax',
    syncUniformLabel: 'Uniform Sync',
    syncAllBtn: 'Sync All',
    uniformSliderLabel: 'Apply to all 4 corners',
    linkedBadge: 'Uniform',
    independentBadge: 'Independent',
    horizontalGroup: 'Horizontal Radius',
    verticalGroup: 'Vertical Radius',
    corners: {
      topLeft: 'Top Left',
      topRight: 'Top Right',
      bottomRight: 'Bottom Right',
      bottomLeft: 'Bottom Left',
    },
    cornerShort: {
      topLeft: 'TL',
      topRight: 'TR',
      bottomRight: 'BR',
      bottomLeft: 'BL',
    },
    previewTitle: 'Live Preview',
    previewHint: 'Adjust sliders or numeric inputs to preview border-radius in real time',
    previewWidth: 'W',
    previewHeight: 'H',
    previewStyleLabel: 'Style',
    styleGradient: 'Gradient',
    styleSolid: 'Solid',
    styleOutline: 'Outline',
    outputTitle: 'Generated Code',
    cssDeclLabel: 'Standard CSS Declaration',
    tailwindLabel: 'Tailwind Arbitrary Class',
    cssRuleLabel: 'CSS Rule Block',
    expandedLabel: 'Expanded Per-Corner CSS',
    copyCss: 'Copy CSS',
    copyTailwind: 'Copy Class',
    copyRule: 'Copy Rule',
    copyExpanded: 'Copy Expanded',
    ellipticalActiveTag: 'Elliptical (h / v)',
    shorthandTag: 'Auto Shorthand',
    errorTitle: 'Invalid Input',
    axisNames: { horizontal: 'Horizontal', vertical: 'Vertical' },
    errors: {
      INVALID_UNIT: 'Unit must be either px or %.',
      INVALID_NUMBER: 'Please enter a valid number.',
      NEGATIVE_VALUE: 'Radius value cannot be negative.',
      EXCEEDS_MAX: 'Radius value exceeds the maximum allowed limit.',
    },
    presets: {
      'soft-card': { label: 'Soft Card', hint: '16px uniform' },
      pill: { label: 'Pill Button', hint: '999px capsule' },
      circle: { label: 'Circle', hint: '50% full round' },
      leaf: { label: 'Leaf', hint: '64px 0 diagonal' },
      'speech-bubble': { label: 'Speech Bubble', hint: 'Sharp bottom-left' },
      arch: { label: 'Arch', hint: '50% 50% 0 0' },
      'organic-blob': { label: 'Organic Blob', hint: 'Elliptical h / v' },
      pebble: { label: 'Pebble', hint: 'Asymmetric organic' },
    },
  },
  'ja-JP': {
    presetsTitle: 'クイックプリセット',
    presetsHint: 'カード・ピル・吹き出し・有機的な楕円角丸などの定番シェイプをワンクリックで適用',
    resetBtn: 'リセット',
    controlsTitle: '角丸パラメータ設定',
    unitLabel: '単位',
    ellipticalLabel: '楕円デュアル半径 (H / V)',
    ellipticalHint: 'オンにすると水平・垂直半径を個別に調整し border-radius: h / v 構文を生成します',
    syncUniformLabel: '全角を一括同期',
    syncAllBtn: '4角を同期',
    uniformSliderLabel: '4角すべてに一括適用',
    linkedBadge: '4角統一',
    independentBadge: '4角個別',
    horizontalGroup: '水平半径 (Horizontal)',
    verticalGroup: '垂直半径 (Vertical)',
    corners: {
      topLeft: '左上 (Top Left)',
      topRight: '右上 (Top Right)',
      bottomRight: '右下 (Bottom Right)',
      bottomLeft: '左下 (Bottom Left)',
    },
    cornerShort: {
      topLeft: '左上',
      topRight: '右上',
      bottomRight: '右下',
      bottomLeft: '左下',
    },
    previewTitle: 'リアルタイムプレビュー',
    previewHint: 'スライダーや数値入力を変更すると即座に角丸が反映されます',
    previewWidth: '幅',
    previewHeight: '高',
    previewStyleLabel: 'スタイル',
    styleGradient: 'グラデーション',
    styleSolid: '単色',
    styleOutline: 'アウトライン',
    outputTitle: '生成コード',
    cssDeclLabel: '標準 CSS 宣言',
    tailwindLabel: 'Tailwind 任意値クラス',
    cssRuleLabel: 'CSS ルールブロック',
    expandedLabel: '各コーナー展開宣言',
    copyCss: 'CSS をコピー',
    copyTailwind: 'クラスをコピー',
    copyRule: 'ルールをコピー',
    copyExpanded: '展開をコピー',
    ellipticalActiveTag: '楕円構文 (h / v)',
    shorthandTag: '自動ショートハンド',
    errorTitle: '入力エラー',
    axisNames: { horizontal: '水平半径', vertical: '垂直半径' },
    errors: {
      INVALID_UNIT: '単位は px または % のみ指定できます。',
      INVALID_NUMBER: '有効な数値を入力してください。',
      NEGATIVE_VALUE: '角丸の半径に負の値は指定できません。',
      EXCEEDS_MAX: '角丸の半径が上限を超えています。',
    },
    presets: {
      'soft-card': { label: 'ソフトカード', hint: '16px 均一角丸' },
      pill: { label: 'ピルボタン', hint: '999px カプセル' },
      circle: { label: '正円', hint: '50% サークル' },
      leaf: { label: 'リーフ型', hint: '64px 0 対角角丸' },
      'speech-bubble': { label: '吹き出し', hint: '左下シャープ' },
      arch: { label: 'アーチ型', hint: '50% 50% 0 0' },
      'organic-blob': { label: '有機ブロブ', hint: '楕円 h / v 構文' },
      pebble: { label: 'ペブル', hint: '非対称の有機曲線' },
    },
  },
}

interface CornerStringValues {
  topLeft: string
  topRight: string
  bottomRight: string
  bottomLeft: string
}

function cornersToStrings(c: CornerValues): CornerStringValues {
  return {
    topLeft: String(c.topLeft),
    topRight: String(c.topRight),
    bottomRight: String(c.bottomRight),
    bottomLeft: String(c.bottomLeft),
  }
}

function parseCornerStrings(s: CornerStringValues): CornerValues {
  const parse = (raw: string): number => {
    const trimmed = raw.trim()
    if (!trimmed) return Number.NaN
    return Number(trimmed)
  }
  return {
    topLeft: parse(s.topLeft),
    topRight: parse(s.topRight),
    bottomRight: parse(s.bottomRight),
    bottomLeft: parse(s.bottomLeft),
  }
}

function formatErrorMessage(error: BorderRadiusError, ui: UiCopy): string {
  const base = ui.errors[error.code]
  const parts: string[] = []
  if (error.axis) {
    parts.push(ui.axisNames[error.axis])
  }
  if (error.corner) {
    parts.push(ui.corners[error.corner])
  }
  const prefix = parts.length > 0 ? `[${parts.join(' · ')}] ` : ''
  const suffix =
    error.code === 'EXCEEDS_MAX' && error.max !== undefined && error.unit
      ? ` (<= ${error.max}${error.unit})`
      : ''
  return `${prefix}${base}${suffix}`
}

export default function CssBorderRadiusGenerator() {
  const { language } = useI18n()
  const ui = UI_COPY[language] ?? UI_COPY['zh-CN']

  const [unit, setUnit] = useState<BorderRadiusUnit>(DEFAULT_BORDER_RADIUS_INPUT.unit)
  const [elliptical, setElliptical] = useState<boolean>(DEFAULT_BORDER_RADIUS_INPUT.elliptical)
  const [linked, setLinked] = useState<boolean>(true)
  const [horizontalStr, setHorizontalStr] = useState<CornerStringValues>(() =>
    cornersToStrings(DEFAULT_BORDER_RADIUS_INPUT.horizontal),
  )
  const [verticalStr, setVerticalStr] = useState<CornerStringValues>(() =>
    cornersToStrings(DEFAULT_BORDER_RADIUS_INPUT.vertical),
  )
  const [previewWidth, setPreviewWidth] = useState<number>(220)
  const [previewHeight, setPreviewHeight] = useState<number>(160)
  const [previewStyle, setPreviewStyle] = useState<PreviewStyle>('gradient')
  const [activePresetId, setActivePresetId] = useState<string | null>('soft-card')

  const horizontalNum = useMemo(() => parseCornerStrings(horizontalStr), [horizontalStr])
  const verticalNum = useMemo(() => parseCornerStrings(verticalStr), [verticalStr])

  const result = useMemo(
    () =>
      generateBorderRadius({
        unit,
        elliptical,
        horizontal: horizontalNum,
        vertical: elliptical ? verticalNum : horizontalNum,
      }),
    [unit, elliptical, horizontalNum, verticalNum],
  )
  const output = 'data' in result ? result.data : null
  const validationError = 'error' in result ? result.error : null

  const sliderMax = SLIDER_MAX_BY_UNIT[unit]
  const hardMax = MAX_RADIUS_BY_UNIT[unit]
  const uniformPreviewValue = Number.isFinite(horizontalNum.topLeft)
    ? Math.max(0, Math.min(sliderMax, horizontalNum.topLeft))
    : 0

  const handleUnitChange = (nextUnit: BorderRadiusUnit) => {
    if (nextUnit === unit) return
    setUnit(nextUnit)
    setActivePresetId(null)
    const maxNext = MAX_RADIUS_BY_UNIT[nextUnit]
    const clampStr = (raw: string) => {
      const n = Number(raw.trim())
      if (!Number.isFinite(n)) return raw
      return String(Math.max(0, Math.min(maxNext, n)))
    }
    setHorizontalStr(prev => ({
      topLeft: clampStr(prev.topLeft),
      topRight: clampStr(prev.topRight),
      bottomRight: clampStr(prev.bottomRight),
      bottomLeft: clampStr(prev.bottomLeft),
    }))
    setVerticalStr(prev => ({
      topLeft: clampStr(prev.topLeft),
      topRight: clampStr(prev.topRight),
      bottomRight: clampStr(prev.bottomRight),
      bottomLeft: clampStr(prev.bottomLeft),
    }))
  }

  const handleToggleElliptical = () => {
    setActivePresetId(null)
    setElliptical(prev => {
      const next = !prev
      if (next) {
        setVerticalStr({ ...horizontalStr })
      }
      return next
    })
  }

  const handleUniformChange = (rawVal: string) => {
    setActivePresetId(null)
    setLinked(true)
    const uniform: CornerStringValues = {
      topLeft: rawVal,
      topRight: rawVal,
      bottomRight: rawVal,
      bottomLeft: rawVal,
    }
    setHorizontalStr(uniform)
    if (!elliptical) {
      setVerticalStr(uniform)
    }
  }

  const handleSyncAllFromTopLeft = () => {
    setActivePresetId(null)
    setLinked(true)
    const baseH = horizontalStr.topLeft
    setHorizontalStr({
      topLeft: baseH,
      topRight: baseH,
      bottomRight: baseH,
      bottomLeft: baseH,
    })
    if (elliptical) {
      const baseV = verticalStr.topLeft
      setVerticalStr({
        topLeft: baseV,
        topRight: baseV,
        bottomRight: baseV,
        bottomLeft: baseV,
      })
    } else {
      setVerticalStr({
        topLeft: baseH,
        topRight: baseH,
        bottomRight: baseH,
        bottomLeft: baseH,
      })
    }
  }

  const handleCornerChange = (
    axis: 'horizontal' | 'vertical',
    corner: CornerKey,
    value: string,
  ) => {
    setActivePresetId(null)
    if (axis === 'horizontal') {
      if (linked && !elliptical) {
        const next: CornerStringValues = {
          topLeft: value,
          topRight: value,
          bottomRight: value,
          bottomLeft: value,
        }
        setHorizontalStr(next)
        setVerticalStr(next)
      } else {
        setLinked(false)
        setHorizontalStr(prev => ({ ...prev, [corner]: value }))
      }
    } else {
      setLinked(false)
      setVerticalStr(prev => ({ ...prev, [corner]: value }))
    }
  }

  const applyPreset = (preset: BorderRadiusPreset) => {
    setUnit(preset.unit)
    setElliptical(preset.elliptical)
    setHorizontalStr(cornersToStrings(preset.horizontal))
    setVerticalStr(cornersToStrings(preset.vertical))
    setLinked(!preset.elliptical && areCornersUniform(preset.horizontal))
    setPreviewWidth(preset.previewWidth)
    setPreviewHeight(preset.previewHeight)
    setActivePresetId(preset.id)
  }

  const handleReset = () => {
    setUnit(DEFAULT_BORDER_RADIUS_INPUT.unit)
    setElliptical(DEFAULT_BORDER_RADIUS_INPUT.elliptical)
    const def = cornersToStrings(createUniformCorners(16))
    setHorizontalStr(def)
    setVerticalStr(def)
    setLinked(true)
    setPreviewWidth(220)
    setPreviewHeight(160)
    setPreviewStyle('gradient')
    setActivePresetId('soft-card')
  }

  const previewBoxClass =
    previewStyle === 'gradient'
      ? 'bg-gradient-to-br from-brand-500 via-violet-500 to-fuchsia-500 text-white shadow-lg'
      : previewStyle === 'solid'
        ? 'bg-brand-600 dark:bg-brand-500 text-white shadow-md'
        : 'bg-brand-50/70 dark:bg-brand-950/30 border-2 border-brand-500 dark:border-brand-400 text-brand-700 dark:text-brand-300'

  const renderCornerInputs = (
    axis: 'horizontal' | 'vertical',
    values: CornerStringValues,
    numericValues: CornerValues,
  ) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {CORNER_KEYS.map(corner => {
        const num = numericValues[corner]
        const sliderVal = Number.isFinite(num) ? Math.max(0, Math.min(sliderMax, num)) : 0
        const hasCornerError =
          validationError !== null &&
          validationError.axis === axis &&
          validationError.corner === corner
        return (
          <div
            key={`${axis}-${corner}`}
            className={`p-3 rounded-xl border transition-colors ${
              hasCornerError
                ? 'border-red-400 dark:border-red-700 bg-red-50/50 dark:bg-red-950/20'
                : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/50'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <label
                htmlFor={`${axis}-${corner}`}
                className="text-xs font-medium text-gray-700 dark:text-gray-300"
              >
                {ui.corners[corner]}
              </label>
              <div className="flex items-center gap-1">
                <input
                  id={`${axis}-${corner}`}
                  type="number"
                  min={0}
                  max={hardMax}
                  step={1}
                  value={values[corner]}
                  onChange={e => handleCornerChange(axis, corner, e.target.value)}
                  className="w-20 px-2 py-1 text-right text-xs font-mono rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
                <span className="text-xs font-mono text-gray-500 dark:text-gray-400 w-5">
                  {unit}
                </span>
              </div>
            </div>
            <input
              type="range"
              min={0}
              max={sliderMax}
              step={1}
              value={sliderVal}
              aria-label={ui.corners[corner]}
              onChange={e => handleCornerChange(axis, corner, e.target.value)}
              className="w-full accent-brand-500 cursor-pointer"
            />
          </div>
        )
      })}
    </div>
  )

  return (
    <ToolPage>
      <div className="flex flex-col gap-6">
        {/* Presets card */}
        <section className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div>
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-brand-500" />
                {ui.presetsTitle}
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{ui.presetsHint}</p>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {ui.resetBtn}
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {BORDER_RADIUS_PRESETS.map(preset => {
              const meta = ui.presets[preset.id]
              const isActive = activePresetId === preset.id
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`text-left px-3 py-2.5 rounded-xl border transition-all ${
                    isActive
                      ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                      : 'border-gray-200 dark:border-gray-800 hover:border-brand-300 dark:hover:border-brand-700 bg-gray-50/50 dark:bg-gray-950/40'
                  }`}
                >
                  <div className="text-xs font-semibold">{meta?.label ?? preset.id}</div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5 truncate">
                    {meta?.hint}
                  </div>
                </button>
              )
            })}
          </div>
        </section>

        {/* Main 2-column grid: Preview + Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Live Preview */}
          <section className="lg:col-span-5 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                  <Square className="w-4 h-4 text-brand-500" />
                  {ui.previewTitle}
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{ui.previewHint}</p>
              </div>
              {output && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 border border-brand-200 dark:border-brand-800">
                  {output.isEllipticalOutput ? ui.ellipticalActiveTag : ui.shorthandTag}
                </span>
              )}
            </div>

            {/* Canvas */}
            <div className="flex-1 min-h-[260px] rounded-xl border border-dashed border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-950/70 flex items-center justify-center p-6 overflow-hidden">
              <div
                className={`transition-all duration-150 flex flex-col items-center justify-center select-none ${previewBoxClass}`}
                style={{
                  width: `${previewWidth}px`,
                  height: `${previewHeight}px`,
                  maxWidth: '100%',
                  borderRadius: output ? output.value : '0px',
                }}
              >
                <span className="text-xs font-mono font-semibold opacity-95 px-3 text-center break-all">
                  {output ? output.value : '—'}
                </span>
                <span className="text-[11px] opacity-75 mt-1 font-mono">
                  {previewWidth} × {previewHeight}px
                </span>
              </div>
            </div>

            {/* Preview appearance & size controls */}
            <div className="flex flex-col gap-3 pt-2 border-t border-gray-100 dark:border-gray-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                  {ui.previewStyleLabel}
                </span>
                <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-800 p-0.5 bg-gray-50 dark:bg-gray-950">
                  {(
                    [
                      ['gradient', ui.styleGradient],
                      ['solid', ui.styleSolid],
                      ['outline', ui.styleOutline],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setPreviewStyle(key)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                        previewStyle === key
                          ? 'bg-white dark:bg-gray-800 text-brand-600 dark:text-brand-400 shadow-sm'
                          : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1">
                      <Maximize2 className="w-3 h-3" />
                      {ui.previewWidth}
                    </span>
                    <span className="font-mono">{previewWidth}px</span>
                  </span>
                  <input
                    type="range"
                    min={80}
                    max={300}
                    step={4}
                    value={previewWidth}
                    onChange={e => setPreviewWidth(Number(e.target.value))}
                    className="w-full accent-brand-500 cursor-pointer"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1">
                      <Maximize2 className="w-3 h-3" />
                      {ui.previewHeight}
                    </span>
                    <span className="font-mono">{previewHeight}px</span>
                  </span>
                  <input
                    type="range"
                    min={64}
                    max={240}
                    step={4}
                    value={previewHeight}
                    onChange={e => setPreviewHeight(Number(e.target.value))}
                    className="w-full accent-brand-500 cursor-pointer"
                  />
                </label>
              </div>
            </div>
          </section>

          {/* Controls */}
          <section className="lg:col-span-7 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                <Sliders className="w-4 h-4 text-brand-500" />
                {ui.controlsTitle}
              </h2>

              <div className="flex flex-wrap items-center gap-2">
                {/* Unit switch */}
                <div className="inline-flex items-center rounded-lg border border-gray-200 dark:border-gray-800 p-0.5 bg-gray-50 dark:bg-gray-950">
                  {(['px', '%'] as const).map(u => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => handleUnitChange(u)}
                      className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold transition-colors ${
                        unit === u
                          ? 'bg-white dark:bg-gray-800 text-brand-600 dark:text-brand-400 shadow-sm'
                          : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>

                {/* Elliptical toggle */}
                <button
                  type="button"
                  onClick={handleToggleElliptical}
                  aria-pressed={elliptical}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                    elliptical
                      ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300'
                      : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                  }`}
                >
                  {ui.ellipticalLabel}
                </button>
              </div>
            </div>

            {elliptical && (
              <p className="text-xs text-gray-500 dark:text-gray-400 -mt-2">{ui.ellipticalHint}</p>
            )}

            {/* Uniform quick sync bar */}
            <div className="p-3.5 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/80 dark:bg-gray-950/60 flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                    {ui.uniformSliderLabel}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${
                      linked && !elliptical
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                        : 'bg-gray-200/70 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
                    }`}
                  >
                    {linked && !elliptical ? (
                      <Link2 className="w-3 h-3" />
                    ) : (
                      <Unlink2 className="w-3 h-3" />
                    )}
                    {linked && !elliptical ? ui.linkedBadge : ui.independentBadge}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleSyncAllFromTopLeft}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-brand-300 dark:border-brand-700 bg-white dark:bg-gray-900 text-xs font-medium text-brand-600 dark:text-brand-400 hover:bg-brand-50 dark:hover:bg-brand-950/40 transition-colors"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  {ui.syncAllBtn}
                </button>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={0}
                  max={sliderMax}
                  step={1}
                  value={uniformPreviewValue}
                  aria-label={ui.syncUniformLabel}
                  onChange={e => handleUniformChange(e.target.value)}
                  className="flex-1 accent-brand-500 cursor-pointer"
                />
                <span className="text-xs font-mono text-gray-600 dark:text-gray-300 w-14 text-right">
                  {uniformPreviewValue}
                  {unit}
                </span>
              </div>
            </div>

            {/* Horizontal / Primary corner inputs */}
            <div className="flex flex-col gap-2">
              {elliptical && (
                <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                  {ui.horizontalGroup}
                </h3>
              )}
              {renderCornerInputs('horizontal', horizontalStr, horizontalNum)}
            </div>

            {/* Vertical corner inputs (elliptical mode) */}
            {elliptical && (
              <div className="flex flex-col gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                  {ui.verticalGroup}
                </h3>
                {renderCornerInputs('vertical', verticalStr, verticalNum)}
              </div>
            )}

            {/* Validation error banner */}
            {validationError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300 text-xs"
              >
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">{ui.errorTitle}</div>
                  <div className="mt-0.5">{formatErrorMessage(validationError, ui)}</div>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Generated Code Outputs */}
        {output && (
          <section className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 flex flex-col gap-4">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <Code2 className="w-4 h-4 text-brand-500" />
              {ui.outputTitle}
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Standard CSS declaration */}
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950/70 p-3.5 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                    {ui.cssDeclLabel}
                  </span>
                  <CopyButton text={output.cssDeclaration} label={ui.copyCss} />
                </div>
                <pre className="text-xs sm:text-sm font-mono text-gray-900 dark:text-gray-100 overflow-x-auto whitespace-pre-wrap break-all">
                  {output.cssDeclaration}
                </pre>
              </div>

              {/* Tailwind arbitrary class */}
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950/70 p-3.5 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                    {ui.tailwindLabel}
                  </span>
                  <CopyButton text={output.tailwindClass} label={ui.copyTailwind} />
                </div>
                <pre className="text-xs sm:text-sm font-mono text-brand-700 dark:text-brand-300 overflow-x-auto whitespace-pre-wrap break-all">
                  {output.tailwindClass}
                </pre>
              </div>

              {/* Full CSS rule block */}
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950/70 p-3.5 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                    {ui.cssRuleLabel}
                  </span>
                  <CopyButton text={output.cssSnippet} label={ui.copyRule} />
                </div>
                <pre className="text-xs font-mono text-gray-800 dark:text-gray-200 overflow-x-auto">
                  {output.cssSnippet}
                </pre>
              </div>

              {/* Expanded per-corner declarations */}
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950/70 p-3.5 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                    {ui.expandedLabel}
                  </span>
                  <CopyButton text={output.expandedDeclarations} label={ui.copyExpanded} />
                </div>
                <pre className="text-xs font-mono text-gray-800 dark:text-gray-200 overflow-x-auto">
                  {output.expandedDeclarations}
                </pre>
              </div>
            </div>
          </section>
        )}
      </div>
    </ToolPage>
  )
}
