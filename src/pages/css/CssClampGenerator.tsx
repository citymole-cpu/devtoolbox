import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  Box,
  Calculator,
  Monitor,
  RotateCcw,
  Ruler,
  Sliders,
  Sparkles,
  Type as TypeIcon,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  CLAMP_PRESETS,
  DEFAULT_CLAMP_INPUT,
  DEFAULT_DECIMALS,
  buildCssSnippet,
  calculateClamp,
  evaluateClampAtViewport,
  formatClampNumber,
  pxToRem,
  type ClampErrorCode,
  type ClampPreset,
  type ClampScenario,
  type ClampUnit,
} from '../../lib/cssClampGenerator'

interface PresetMeta {
  label: string
  hint: string
}

interface UiCopy {
  scenarioLabel: string
  scenarioTypography: string
  scenarioSpacing: string
  presetsTitle: string
  presetsHint: string
  resetBtn: string
  paramsTitle: string
  minViewportLabel: string
  maxViewportLabel: string
  minSizeLabel: string
  maxSizeLabel: string
  rootFontSizeLabel: string
  outputUnitLabel: string
  outputUnitRem: string
  outputUnitPx: string
  cssPropLabel: string
  outputTitle: string
  clampPrimaryLabel: string
  clampAltLabel: string
  cssDeclLabel: string
  cssVarLabel: string
  copyExpr: string
  copySnippet: string
  formulaTitle: string
  slopeLabel: string
  interceptLabel: string
  rangeLabel: string
  roundingNote: string
  previewTitle: string
  previewHint: string
  viewportSliderLabel: string
  computedSizeLabel: string
  stateMin: string
  stateFluid: string
  stateMax: string
  sampleTextLabel: string
  defaultSampleText: string
  spacingBoxTitle: string
  spacingBoxInner: string
  tableTitle: string
  tableHint: string
  colBreakpoint: string
  colViewport: string
  colActualPx: string
  colActualRem: string
  colStatus: string
  bpMin: string
  bpMid: string
  bpMax: string
  statusLockedMin: string
  statusFluid: string
  statusLockedMax: string
  errorTitle: string
  errors: Record<ClampErrorCode, string>
  presets: Record<string, PresetMeta>
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    scenarioLabel: '应用场景',
    scenarioTypography: '字号 (Typography)',
    scenarioSpacing: '间距 (Spacing)',
    presetsTitle: '快捷预设',
    presetsHint: '按场景切换常用流式字号与间距配置，点击一键填入',
    resetBtn: '重置默认',
    paramsTitle: '参数配置',
    minViewportLabel: '最小视口宽度 (px)',
    maxViewportLabel: '最大视口宽度 (px)',
    minSizeLabel: '最小尺寸 (px)',
    maxSizeLabel: '最大尺寸 (px)',
    rootFontSizeLabel: '根字号 1rem (px)',
    outputUnitLabel: '输出单位',
    outputUnitRem: 'rem（推荐，尊重用户缩放）',
    outputUnitPx: 'px（像素直出）',
    cssPropLabel: 'CSS 属性名',
    outputTitle: '生成的 CSS clamp()',
    clampPrimaryLabel: '推荐表达式',
    clampAltLabel: '等效换算表达式',
    cssDeclLabel: 'CSS 属性声明',
    cssVarLabel: 'CSS 变量声明',
    copyExpr: '复制表达式',
    copySnippet: '复制代码',
    formulaTitle: '斜率与截距计算明细',
    slopeLabel: '斜率 (Slope)',
    interceptLabel: '截距 (Intercept)',
    rangeLabel: '流式区间',
    roundingNote: '舍入说明：所有计算数值采用四舍五入最多保留 4 位小数，并自动去除末尾多余的 0（例如 2.5000 → 2.5），在保持浏览器渲染精度的同时确保 CSS 简洁可读。',
    previewTitle: '实时视口预览',
    previewHint: '拖动下方视口宽度滑杆，观察尺寸在最小/流式/最大区间的实时变化',
    viewportSliderLabel: '模拟视口宽度',
    computedSizeLabel: '当前计算尺寸',
    stateMin: '锁定最小值',
    stateFluid: '流式线性缩放',
    stateMax: '锁定最大值',
    sampleTextLabel: '预览文本（可编辑）',
    defaultSampleText: 'Fluid CSS clamp() 流式响应式排版预览 123',
    spacingBoxTitle: '流式间距盒子预览',
    spacingBoxInner: '内容区域（外侧阴影区域代表当前计算间距）',
    tableTitle: 'min / mid / max 视口实际值对照表',
    tableHint: '点击任意一行可将上方预览滑杆快速定位到对应视口',
    colBreakpoint: '节点',
    colViewport: '视口宽度',
    colActualPx: '实际尺寸 (px)',
    colActualRem: '实际尺寸 (rem)',
    colStatus: '区间状态',
    bpMin: '最小视口 (Min)',
    bpMid: '中间视口 (Mid)',
    bpMax: '最大视口 (Max)',
    statusLockedMin: '下限起点',
    statusFluid: '线性中点',
    statusLockedMax: '上限终点',
    errorTitle: '输入参数无效',
    errors: {
      INVALID_NUMBER: '请输入有效的数字，所有参数均不能为空或非数字。',
      INVALID_ROOT_FONT_SIZE: '根字号必须大于 0（常见为 16px）。',
      INVALID_VIEWPORT: '最小视口宽度和最大视口宽度必须大于 0。',
      VIEWPORT_ORDER: '最小视口宽度必须严格小于最大视口宽度（min < max）。',
      NEGATIVE_SIZE: '最小尺寸和最大尺寸不能为负数。',
      SIZE_ORDER: '最小尺寸不能大于最大尺寸（min ≤ max），否则 CSS clamp() 下限会覆盖上限。',
    },
    presets: {
      'h1-hero': { label: '主标题 H1', hint: '320→1280px · 28→56px' },
      'h2-section': { label: '区块标题 H2', hint: '375→1440px · 22→36px' },
      'body-fluid': { label: '流式正文', hint: '375→1280px · 15→18px' },
      'display-title': { label: '展示大字', hint: '400→1440px · 36→72px' },
      'section-padding': { label: '区块上下留白', hint: '375→1440px · 32→96px' },
      'container-gap': { label: '网格间距 Gap', hint: '320→1280px · 12→32px' },
      'card-padding': { label: '卡片内边距', hint: '375→1200px · 16→40px' },
      'element-margin': { label: '元素外边距', hint: '320→1280px · 8→24px' },
    },
  },
  'en-US': {
    scenarioLabel: 'Scenario',
    scenarioTypography: 'Typography',
    scenarioSpacing: 'Spacing',
    presetsTitle: 'Quick Presets',
    presetsHint: 'Switch between typography and spacing presets with one click',
    resetBtn: 'Reset',
    paramsTitle: 'Parameters',
    minViewportLabel: 'Min Viewport Width (px)',
    maxViewportLabel: 'Max Viewport Width (px)',
    minSizeLabel: 'Min Size (px)',
    maxSizeLabel: 'Max Size (px)',
    rootFontSizeLabel: 'Root Font Size 1rem (px)',
    outputUnitLabel: 'Output Unit',
    outputUnitRem: 'rem (Recommended, accessible)',
    outputUnitPx: 'px (Direct pixels)',
    cssPropLabel: 'CSS Property',
    outputTitle: 'Generated CSS clamp()',
    clampPrimaryLabel: 'Preferred Expression',
    clampAltLabel: 'Alternative Unit',
    cssDeclLabel: 'CSS Declaration',
    cssVarLabel: 'CSS Custom Property',
    copyExpr: 'Copy clamp()',
    copySnippet: 'Copy CSS',
    formulaTitle: 'Slope & Intercept Breakdown',
    slopeLabel: 'Slope',
    interceptLabel: 'Intercept',
    rangeLabel: 'Fluid Range',
    roundingNote: 'Rounding note: values are rounded half-away-from-zero to at most 4 decimal places with trailing zeros stripped (e.g. 2.5000 → 2.5) for clean CSS and accurate browser rendering.',
    previewTitle: 'Live Viewport Preview',
    previewHint: 'Drag the viewport slider to inspect clamped min, fluid scaling, and clamped max behavior',
    viewportSliderLabel: 'Simulated Viewport',
    computedSizeLabel: 'Computed Size',
    stateMin: 'Clamped (Min)',
    stateFluid: 'Fluid Scaling',
    stateMax: 'Clamped (Max)',
    sampleTextLabel: 'Preview Text (Editable)',
    defaultSampleText: 'Fluid CSS clamp() Responsive Typography Preview 123',
    spacingBoxTitle: 'Fluid Spacing Box Preview',
    spacingBoxInner: 'Content box (shaded outer band equals the computed spacing)',
    tableTitle: 'Min / Mid / Max Viewport Reference Table',
    tableHint: 'Click any row to jump the preview slider to that viewport width',
    colBreakpoint: 'Breakpoint',
    colViewport: 'Viewport',
    colActualPx: 'Actual Size (px)',
    colActualRem: 'Actual Size (rem)',
    colStatus: 'State',
    bpMin: 'Min Viewport',
    bpMid: 'Mid Viewport',
    bpMax: 'Max Viewport',
    statusLockedMin: 'Lower Bound',
    statusFluid: 'Fluid Midpoint',
    statusLockedMax: 'Upper Bound',
    errorTitle: 'Invalid Input',
    errors: {
      INVALID_NUMBER: 'Please enter valid numbers for all fields.',
      INVALID_ROOT_FONT_SIZE: 'Root font size must be greater than 0 (typically 16px).',
      INVALID_VIEWPORT: 'Min and max viewport widths must be greater than 0.',
      VIEWPORT_ORDER: 'Min viewport width must be strictly less than max viewport width (min < max).',
      NEGATIVE_SIZE: 'Min size and max size cannot be negative.',
      SIZE_ORDER: 'Min size cannot exceed max size (min ≤ max), otherwise CSS clamp() min overrides max.',
    },
    presets: {
      'h1-hero': { label: 'Hero H1', hint: '320→1280px · 28→56px' },
      'h2-section': { label: 'Section H2', hint: '375→1440px · 22→36px' },
      'body-fluid': { label: 'Fluid Body', hint: '375→1280px · 15→18px' },
      'display-title': { label: 'Display Title', hint: '400→1440px · 36→72px' },
      'section-padding': { label: 'Section Padding', hint: '375→1440px · 32→96px' },
      'container-gap': { label: 'Grid Gap', hint: '320→1280px · 12→32px' },
      'card-padding': { label: 'Card Padding', hint: '375→1200px · 16→40px' },
      'element-margin': { label: 'Element Margin', hint: '320→1280px · 8→24px' },
    },
  },
  'ja-JP': {
    scenarioLabel: '用途プリセット',
    scenarioTypography: 'フォントサイズ (Typography)',
    scenarioSpacing: '余白・間隔 (Spacing)',
    presetsTitle: 'クイックプリセット',
    presetsHint: 'よく使うフルードタイポグラフィ・余白設定をワンクリックで適用',
    resetBtn: 'リセット',
    paramsTitle: 'パラメータ設定',
    minViewportLabel: '最小ビューポート幅 (px)',
    maxViewportLabel: '最大ビューポート幅 (px)',
    minSizeLabel: '最小サイズ (px)',
    maxSizeLabel: '最大サイズ (px)',
    rootFontSizeLabel: 'ルート文字サイズ 1rem (px)',
    outputUnitLabel: '出力単位',
    outputUnitRem: 'rem（推奨・ズーム対応）',
    outputUnitPx: 'px（ピクセル出力）',
    cssPropLabel: 'CSS プロパティ',
    outputTitle: '生成された CSS clamp()',
    clampPrimaryLabel: '推奨 clamp() 式',
    clampAltLabel: '別単位の式',
    cssDeclLabel: 'CSS 宣言',
    cssVarLabel: 'CSS カスタムプロパティ',
    copyExpr: '式をコピー',
    copySnippet: 'コードをコピー',
    formulaTitle: '傾きと切片の計算内訳',
    slopeLabel: '傾き (Slope)',
    interceptLabel: '切片 (Intercept)',
    rangeLabel: '可変レンジ',
    roundingNote: '丸めルール：すべての数値は小数点以下最大 4 桁で四捨五入し、末尾の不要な 0 を省略します（例：2.5000 → 2.5）。',
    previewTitle: 'リアルタイムプレビュー',
    previewHint: 'ビューポート幅スライダーを動かして最小・可変・最大の変化を確認',
    viewportSliderLabel: '仮想ビューポート幅',
    computedSizeLabel: '計算サイズ',
    stateMin: '最小値で固定',
    stateFluid: 'フルード伸縮中',
    stateMax: '最大値で固定',
    sampleTextLabel: 'プレビュー文字列（編集可能）',
    defaultSampleText: 'Fluid CSS clamp() レスポンシブサイズ プレビュー 123',
    spacingBoxTitle: 'フルード余白ボックスプレビュー',
    spacingBoxInner: 'コンテンツ領域（外側の色付き帯が計算された余白）',
    tableTitle: 'min / mid / max ビューポート実測値テーブル',
    tableHint: '行をクリックすると上のプレビュースライダーがその幅へ移動します',
    colBreakpoint: 'ポイント',
    colViewport: 'ビューポート幅',
    colActualPx: '実測サイズ (px)',
    colActualRem: '実測サイズ (rem)',
    colStatus: '状態',
    bpMin: '最小 (Min)',
    bpMid: '中間 (Mid)',
    bpMax: '最大 (Max)',
    statusLockedMin: '下限開始点',
    statusFluid: '線形中間点',
    statusLockedMax: '上限到達点',
    errorTitle: '入力エラー',
    errors: {
      INVALID_NUMBER: 'すべての項目に有効な数値を入力してください。',
      INVALID_ROOT_FONT_SIZE: 'ルート文字サイズは 0 より大きい値にしてください（通常 16px）。',
      INVALID_VIEWPORT: '最小・最大ビューポート幅は 0 より大きい値にしてください。',
      VIEWPORT_ORDER: '最小ビューポート幅は最大ビューポート幅より小さくしてください（min < max）。',
      NEGATIVE_SIZE: '最小サイズ・最大サイズに負の値は指定できません。',
      SIZE_ORDER: '最小サイズは最大サイズ以下にしてください（min ≤ max）。',
    },
    presets: {
      'h1-hero': { label: '見出し H1', hint: '320→1280px · 28→56px' },
      'h2-section': { label: 'セクション H2', hint: '375→1440px · 22→36px' },
      'body-fluid': { label: '本文テキスト', hint: '375→1280px · 15→18px' },
      'display-title': { label: 'ディスプレイ見出し', hint: '400→1440px · 36→72px' },
      'section-padding': { label: 'セクション上下余白', hint: '375→1440px · 32→96px' },
      'container-gap': { label: 'グリッド間隔 Gap', hint: '320→1280px · 12→32px' },
      'card-padding': { label: 'カード内余白', hint: '375→1200px · 16→40px' },
      'element-margin': { label: '要素マージン', hint: '320→1280px · 8→24px' },
    },
  },
}

const ROOT_FONT_QUICK_OPTIONS = [10, 14, 16, 18]
const TYPOGRAPHY_PROPS = ['font-size', 'line-height']
const SPACING_PROPS = ['padding', 'padding-block', 'gap', 'margin-bottom']

function parseField(raw: string): number {
  if (raw.trim() === '') return Number.NaN
  return Number(raw)
}

export default function CssClampGenerator() {
  const { language } = useI18n()
  const copy = UI_COPY[language] ?? UI_COPY['zh-CN']

  const [scenario, setScenario] = useState<ClampScenario>('typography')
  const [unit, setUnit] = useState<ClampUnit>('rem')
  const [cssProperty, setCssProperty] = useState<string>('font-size')

  const [minViewportRaw, setMinViewportRaw] = useState<string>(String(DEFAULT_CLAMP_INPUT.minViewport))
  const [maxViewportRaw, setMaxViewportRaw] = useState<string>(String(DEFAULT_CLAMP_INPUT.maxViewport))
  const [minSizeRaw, setMinSizeRaw] = useState<string>(String(DEFAULT_CLAMP_INPUT.minSize))
  const [maxSizeRaw, setMaxSizeRaw] = useState<string>(String(DEFAULT_CLAMP_INPUT.maxSize))
  const [rootFontSizeRaw, setRootFontSizeRaw] = useState<string>(String(DEFAULT_CLAMP_INPUT.rootFontSize))

  const [previewViewport, setPreviewViewport] = useState<number>(828)
  const [sampleText, setSampleText] = useState<string>(copy.defaultSampleText)
  const [hasEditedSample, setHasEditedSample] = useState<boolean>(false)

  useEffect(() => {
    if (!hasEditedSample) {
      setSampleText(copy.defaultSampleText)
    }
  }, [copy.defaultSampleText, hasEditedSample])

  const result = useMemo(
    () =>
      calculateClamp({
        minViewport: parseField(minViewportRaw),
        maxViewport: parseField(maxViewportRaw),
        minSize: parseField(minSizeRaw),
        maxSize: parseField(maxSizeRaw),
        rootFontSize: parseField(rootFontSizeRaw),
        decimals: DEFAULT_DECIMALS,
      }),
    [minViewportRaw, maxViewportRaw, minSizeRaw, maxSizeRaw, rootFontSizeRaw],
  )

  const sliderBounds = useMemo(() => {
    if (!result.ok) {
      return { min: 240, max: 1600 }
    }
    const min = Math.max(160, Math.round(result.data.minViewport * 0.75))
    const max = Math.max(result.data.maxViewport + 160, Math.round(result.data.maxViewport * 1.2))
    return { min, max }
  }, [result])

  useEffect(() => {
    if (previewViewport < sliderBounds.min) {
      setPreviewViewport(sliderBounds.min)
    } else if (previewViewport > sliderBounds.max) {
      setPreviewViewport(sliderBounds.max)
    }
  }, [sliderBounds.min, sliderBounds.max, previewViewport])

  const filteredPresets = useMemo(
    () => CLAMP_PRESETS.filter(p => p.scenario === scenario),
    [scenario],
  )

  const activePresetId = useMemo(() => {
    if (!result.ok) return null
    const d = result.data
    const found = CLAMP_PRESETS.find(
      p =>
        p.scenario === scenario &&
        p.minViewport === d.minViewport &&
        p.maxViewport === d.maxViewport &&
        p.minSize === d.minSizePx &&
        p.maxSize === d.maxSizePx &&
        p.rootFontSize === d.rootFontSize,
    )
    return found?.id ?? null
  }, [result, scenario])

  const handleScenarioChange = (next: ClampScenario) => {
    setScenario(next)
    const first = CLAMP_PRESETS.find(p => p.scenario === next)
    if (first) {
      applyPreset(first)
    }
  }

  const applyPreset = (preset: ClampPreset) => {
    setScenario(preset.scenario)
    setCssProperty(preset.cssProperty)
    setMinViewportRaw(String(preset.minViewport))
    setMaxViewportRaw(String(preset.maxViewport))
    setMinSizeRaw(String(preset.minSize))
    setMaxSizeRaw(String(preset.maxSize))
    setRootFontSizeRaw(String(preset.rootFontSize))
    setPreviewViewport(Math.round((preset.minViewport + preset.maxViewport) / 2))
  }

  const handleReset = () => {
    setScenario('typography')
    setUnit('rem')
    setCssProperty('font-size')
    setMinViewportRaw(String(DEFAULT_CLAMP_INPUT.minViewport))
    setMaxViewportRaw(String(DEFAULT_CLAMP_INPUT.maxViewport))
    setMinSizeRaw(String(DEFAULT_CLAMP_INPUT.minSize))
    setMaxSizeRaw(String(DEFAULT_CLAMP_INPUT.maxSize))
    setRootFontSizeRaw(String(DEFAULT_CLAMP_INPUT.rootFontSize))
    setPreviewViewport(Math.round((DEFAULT_CLAMP_INPUT.minViewport + DEFAULT_CLAMP_INPUT.maxViewport) / 2))
    setHasEditedSample(false)
    setSampleText(copy.defaultSampleText)
  }

  const liveEval = useMemo(() => {
    if (!result.ok) return null
    return evaluateClampAtViewport(result.data, previewViewport)
  }, [result, previewViewport])

  const primaryClamp = result.ok ? (unit === 'rem' ? result.data.clampRem : result.data.clampPx) : ''
  const altClamp = result.ok ? (unit === 'rem' ? result.data.clampPx : result.data.clampRem) : ''
  const cssDeclaration = result.ok ? buildCssSnippet(cssProperty, primaryClamp) : ''
  const cssVariable = result.ok ? `--fluid-${scenario === 'typography' ? 'text' : 'space'}: ${primaryClamp};` : ''

  const minSizePreviewRem = useMemo(() => {
    const px = parseField(minSizeRaw)
    const root = parseField(rootFontSizeRaw)
    if (!Number.isFinite(px) || !Number.isFinite(root) || root <= 0) return null
    return `${formatClampNumber(pxToRem(px, root), 4)}rem`
  }, [minSizeRaw, rootFontSizeRaw])

  const maxSizePreviewRem = useMemo(() => {
    const px = parseField(maxSizeRaw)
    const root = parseField(rootFontSizeRaw)
    if (!Number.isFinite(px) || !Number.isFinite(root) || root <= 0) return null
    return `${formatClampNumber(pxToRem(px, root), 4)}rem`
  }, [maxSizeRaw, rootFontSizeRaw])

  const propertyOptions = scenario === 'typography' ? TYPOGRAPHY_PROPS : SPACING_PROPS

  return (
    <ToolPage>
      <div className="flex flex-col gap-6">
        {/* Scenario switcher & Presets card */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-violet-500" />
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {copy.presetsTitle}
              </h2>
              <span className="hidden sm:inline text-xs text-gray-500 dark:text-gray-400">
                {copy.presetsHint}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 p-0.5">
                <button
                  type="button"
                  onClick={() => handleScenarioChange('typography')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    scenario === 'typography'
                      ? 'bg-white dark:bg-gray-900 text-violet-600 dark:text-violet-400 shadow-sm'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                  }`}
                >
                  <TypeIcon className="w-3.5 h-3.5" />
                  {copy.scenarioTypography}
                </button>
                <button
                  type="button"
                  onClick={() => handleScenarioChange('spacing')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    scenario === 'spacing'
                      ? 'bg-white dark:bg-gray-900 text-violet-600 dark:text-violet-400 shadow-sm'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                  }`}
                >
                  <Box className="w-3.5 h-3.5" />
                  {copy.scenarioSpacing}
                </button>
              </div>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {copy.resetBtn}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            {filteredPresets.map(preset => {
              const meta = copy.presets[preset.id]
              const isActive = activePresetId === preset.id
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`text-left px-3 py-2.5 rounded-lg border transition-colors ${
                    isActive
                      ? 'border-violet-400 dark:border-violet-500 bg-violet-50/70 dark:bg-violet-950/40'
                      : 'border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-800/40 hover:border-violet-300 dark:hover:border-violet-700'
                  }`}
                >
                  <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    {meta?.label ?? preset.id}
                  </div>
                  <div className="text-xs font-mono text-gray-500 dark:text-gray-400 mt-0.5">
                    {meta?.hint}
                  </div>
                </button>
              )
            })}
          </div>
        </section>

        {/* Main 2-column grid: Left inputs, Right generated output & formula */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Parameters panel */}
          <section className="lg:col-span-5 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 shadow-sm flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-violet-500" />
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {copy.paramsTitle}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                  {copy.minViewportLabel}
                </label>
                <input
                  type="number"
                  step="1"
                  value={minViewportRaw}
                  onChange={e => setMinViewportRaw(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 text-sm font-mono text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                  {copy.maxViewportLabel}
                </label>
                <input
                  type="number"
                  step="1"
                  value={maxViewportRaw}
                  onChange={e => setMaxViewportRaw(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 text-sm font-mono text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
                    {copy.minSizeLabel}
                  </label>
                  {minSizePreviewRem && (
                    <span className="text-[11px] font-mono text-violet-600 dark:text-violet-400">
                      ≈ {minSizePreviewRem}
                    </span>
                  )}
                </div>
                <input
                  type="number"
                  step="0.5"
                  value={minSizeRaw}
                  onChange={e => setMinSizeRaw(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 text-sm font-mono text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
                    {copy.maxSizeLabel}
                  </label>
                  {maxSizePreviewRem && (
                    <span className="text-[11px] font-mono text-violet-600 dark:text-violet-400">
                      ≈ {maxSizePreviewRem}
                    </span>
                  )}
                </div>
                <input
                  type="number"
                  step="0.5"
                  value={maxSizeRaw}
                  onChange={e => setMaxSizeRaw(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 text-sm font-mono text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>
            </div>

            {/* Root font size */}
            <div className="pt-1 border-t border-gray-100 dark:border-gray-800">
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
                  {copy.rootFontSizeLabel}
                </label>
                <div className="flex items-center gap-1">
                  {ROOT_FONT_QUICK_OPTIONS.map(val => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setRootFontSizeRaw(String(val))}
                      className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors ${
                        Number(rootFontSizeRaw) === val
                          ? 'bg-violet-100 dark:bg-violet-900/50 text-violet-700 dark:text-violet-300 font-semibold'
                          : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                      }`}
                    >
                      {val}px
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="number"
                step="1"
                value={rootFontSizeRaw}
                onChange={e => setRootFontSizeRaw(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 text-sm font-mono text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>

            {/* Output unit & CSS property */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1 border-t border-gray-100 dark:border-gray-800">
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                  {copy.outputUnitLabel}
                </label>
                <select
                  value={unit}
                  onChange={e => setUnit(e.target.value as ClampUnit)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 text-xs text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
                >
                  <option value="rem">{copy.outputUnitRem}</option>
                  <option value="px">{copy.outputUnitPx}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                  {copy.cssPropLabel}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {propertyOptions.map(prop => (
                    <button
                      key={prop}
                      type="button"
                      onClick={() => setCssProperty(prop)}
                      className={`px-2.5 py-1.5 rounded-md text-xs font-mono border transition-colors ${
                        cssProperty === prop
                          ? 'border-violet-400 dark:border-violet-500 bg-violet-50 dark:bg-violet-950/50 text-violet-700 dark:text-violet-300'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                      }`}
                    >
                      {prop}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Generated output & math breakdown */}
          <section className="lg:col-span-7 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 shadow-sm flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-violet-500" />
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {copy.outputTitle}
              </h2>
            </div>

            {'error' in result ? (
              <div
                role="alert"
                className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-4 flex items-start gap-3"
              >
                <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-red-700 dark:text-red-300">
                      {copy.errorTitle}
                    </span>
                    <code className="px-1.5 py-0.5 rounded bg-red-100 dark:bg-red-900/50 text-[11px] font-mono text-red-700 dark:text-red-300">
                      {result.error.code}
                    </code>
                  </div>
                  <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                    {copy.errors[result.error.code]}
                  </p>
                </div>
              </div>
            ) : (
              <>
                {/* Primary clamp expression */}
                <div className="rounded-xl border border-violet-200 dark:border-violet-800/70 bg-violet-50/60 dark:bg-violet-950/30 p-3.5">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-xs font-medium text-violet-700 dark:text-violet-300">
                      {copy.clampPrimaryLabel} ({unit})
                    </span>
                    <CopyButton text={primaryClamp} label={copy.copyExpr} />
                  </div>
                  <pre className="text-sm sm:text-base font-mono font-semibold text-gray-900 dark:text-gray-100 break-all whitespace-pre-wrap">
                    {primaryClamp}
                  </pre>
                </div>

                {/* Secondary outputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950/60 p-3">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                        {copy.cssDeclLabel}
                      </span>
                      <CopyButton text={cssDeclaration} label={copy.copySnippet} />
                    </div>
                    <code className="block text-xs font-mono text-gray-800 dark:text-gray-200 break-all">
                      {cssDeclaration}
                    </code>
                  </div>

                  <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950/60 p-3">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                        {copy.cssVarLabel}
                      </span>
                      <CopyButton text={cssVariable} label={copy.copySnippet} />
                    </div>
                    <code className="block text-xs font-mono text-gray-800 dark:text-gray-200 break-all">
                      {cssVariable}
                    </code>
                  </div>
                </div>

                {/* Alternative unit expression */}
                <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950/60 px-3 py-2 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <span className="text-xs text-gray-500 dark:text-gray-400 mr-2">
                      {copy.clampAltLabel} ({unit === 'rem' ? 'px' : 'rem'}):
                    </span>
                    <code className="text-xs font-mono text-gray-800 dark:text-gray-200 break-all">
                      {altClamp}
                    </code>
                  </div>
                  <CopyButton text={altClamp} />
                </div>

                {/* Slope & intercept cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 border-t border-gray-100 dark:border-gray-800">
                  <div className="rounded-lg bg-gray-50 dark:bg-gray-800/50 p-3">
                    <div className="text-[11px] text-gray-500 dark:text-gray-400">
                      {copy.slopeLabel}
                    </div>
                    <div className="mt-0.5 text-sm font-mono font-semibold text-gray-900 dark:text-gray-100">
                      {formatClampNumber(result.data.slopeVw)}vw
                    </div>
                    <div className="text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {formatClampNumber(result.data.slopePerPx, 6)} px/px
                    </div>
                  </div>

                  <div className="rounded-lg bg-gray-50 dark:bg-gray-800/50 p-3">
                    <div className="text-[11px] text-gray-500 dark:text-gray-400">
                      {copy.interceptLabel}
                    </div>
                    <div className="mt-0.5 text-sm font-mono font-semibold text-gray-900 dark:text-gray-100">
                      {formatClampNumber(result.data.interceptRem)}rem
                    </div>
                    <div className="text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {formatClampNumber(result.data.interceptPx)}px
                    </div>
                  </div>

                  <div className="rounded-lg bg-gray-50 dark:bg-gray-800/50 p-3">
                    <div className="text-[11px] text-gray-500 dark:text-gray-400">
                      {copy.rangeLabel}
                    </div>
                    <div className="mt-0.5 text-sm font-mono font-semibold text-gray-900 dark:text-gray-100">
                      {formatClampNumber(result.data.minSizePx)} → {formatClampNumber(result.data.maxSizePx)}px
                    </div>
                    <div className="text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {result.data.minViewport} → {result.data.maxViewport}px
                    </div>
                  </div>
                </div>

                <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                  {copy.roundingNote}
                </p>
              </>
            )}
          </section>
        </div>

        {/* Live Viewport Preview & Breakpoint Table */}
        {result.ok && liveEval && (
          <>
            <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 shadow-sm flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Monitor className="w-4 h-4 text-violet-500" />
                  <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {copy.previewTitle}
                  </h2>
                  <span className="hidden sm:inline text-xs text-gray-500 dark:text-gray-400">
                    {copy.previewHint}
                  </span>
                </div>

                <span
                  className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                    liveEval.state === 'fluid'
                      ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                      : 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {liveEval.state === 'min'
                    ? copy.stateMin
                    : liveEval.state === 'max'
                      ? copy.stateMax
                      : copy.stateFluid}
                </span>
              </div>

              {/* Viewport slider controls */}
              <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950/50 p-3.5 flex flex-col gap-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-gray-600 dark:text-gray-400">{copy.viewportSliderLabel}:</span>
                    <span className="font-mono font-semibold text-gray-900 dark:text-gray-100">
                      {previewViewport}px
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-gray-600 dark:text-gray-400">{copy.computedSizeLabel}:</span>
                    <span className="font-mono font-semibold text-violet-600 dark:text-violet-400">
                      {formatClampNumber(liveEval.clampedPx, 2)}px
                    </span>
                    <span className="font-mono text-gray-500 dark:text-gray-400">
                      ({formatClampNumber(pxToRem(liveEval.clampedPx, result.data.rootFontSize), 4)}rem)
                    </span>
                  </div>
                </div>

                <input
                  type="range"
                  min={sliderBounds.min}
                  max={sliderBounds.max}
                  step={1}
                  value={previewViewport}
                  onChange={e => setPreviewViewport(Number(e.target.value))}
                  aria-label={copy.viewportSliderLabel}
                  className="w-full accent-violet-600 cursor-pointer"
                />

                <div className="flex items-center justify-between text-[11px] font-mono text-gray-500 dark:text-gray-400">
                  <span>{sliderBounds.min}px</span>
                  <div className="flex items-center gap-2">
                    {result.data.breakpoints.map(bp => (
                      <button
                        key={bp.key}
                        type="button"
                        onClick={() => setPreviewViewport(Math.round(bp.viewportPx))}
                        className="px-2 py-0.5 rounded bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:border-violet-400 transition-colors"
                      >
                        {bp.key.toUpperCase()}: {bp.viewportPx}px
                      </button>
                    ))}
                  </div>
                  <span>{sliderBounds.max}px</span>
                </div>
              </div>

              {/* Visual preview box */}
              {scenario === 'typography' ? (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-2">
                    <label className="text-xs text-gray-500 dark:text-gray-400 flex-shrink-0">
                      {copy.sampleTextLabel}
                    </label>
                    <input
                      type="text"
                      value={sampleText}
                      onChange={e => {
                        setHasEditedSample(true)
                        setSampleText(e.target.value)
                      }}
                      className="flex-1 px-2.5 py-1 rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 text-xs text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
                    />
                  </div>
                  <div className="rounded-xl border border-dashed border-gray-300 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-950/60 p-6 min-h-[140px] flex items-center overflow-x-auto">
                    <p
                      style={{
                        fontSize: `${liveEval.clampedPx}px`,
                        lineHeight: 1.25,
                      }}
                      className="font-semibold text-gray-900 dark:text-gray-100 transition-[font-size] duration-75 break-words"
                    >
                      {sampleText || copy.defaultSampleText}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-gray-300 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-950/60 p-6 flex flex-col items-center justify-center gap-3 overflow-x-auto">
                  <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {copy.spacingBoxTitle} ({cssProperty}: {formatClampNumber(liveEval.clampedPx, 2)}px)
                  </div>
                  <div
                    style={{ padding: `${liveEval.clampedPx}px` }}
                    className="rounded-xl bg-violet-500/15 border border-violet-400/50 transition-[padding] duration-75 max-w-full"
                  >
                    <div className="rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 px-5 py-4 text-center shadow-sm">
                      <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                        {formatClampNumber(liveEval.clampedPx, 2)}px
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {copy.spacingBoxInner}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </section>

            {/* Min / Mid / Max comparison table */}
            <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <Ruler className="w-4 h-4 text-violet-500" />
                  <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {copy.tableTitle}
                  </h2>
                </div>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {copy.tableHint}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-4 font-medium">{copy.colBreakpoint}</th>
                      <th className="py-2 px-4 font-medium">{copy.colViewport}</th>
                      <th className="py-2 px-4 font-medium">{copy.colActualPx}</th>
                      <th className="py-2 px-4 font-medium">{copy.colActualRem}</th>
                      <th className="py-2 pl-4 font-medium">{copy.colStatus}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70">
                    {result.data.breakpoints.map(bp => {
                      const label =
                        bp.key === 'min'
                          ? copy.bpMin
                          : bp.key === 'mid'
                            ? copy.bpMid
                            : copy.bpMax
                      const statusLabel =
                        bp.key === 'min'
                          ? copy.statusLockedMin
                          : bp.key === 'mid'
                            ? copy.statusFluid
                            : copy.statusLockedMax
                      return (
                        <tr
                          key={bp.key}
                          onClick={() => setPreviewViewport(Math.round(bp.viewportPx))}
                          className="cursor-pointer hover:bg-violet-50/50 dark:hover:bg-violet-950/20 transition-colors"
                        >
                          <td className="py-2.5 pr-4 font-medium text-gray-900 dark:text-gray-100">
                            {label}
                          </td>
                          <td className="py-2.5 px-4 font-mono text-gray-700 dark:text-gray-300">
                            {formatClampNumber(bp.viewportPx, 2)}px
                          </td>
                          <td className="py-2.5 px-4 font-mono font-semibold text-violet-600 dark:text-violet-400">
                            {formatClampNumber(bp.clampedPx, 2)}px
                          </td>
                          <td className="py-2.5 px-4 font-mono text-gray-700 dark:text-gray-300">
                            {formatClampNumber(bp.clampedRem, 4)}rem
                          </td>
                          <td className="py-2.5 pl-4 text-xs text-gray-500 dark:text-gray-400">
                            {statusLabel}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </div>
    </ToolPage>
  )
}
