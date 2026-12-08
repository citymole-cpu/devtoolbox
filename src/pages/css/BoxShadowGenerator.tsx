import { useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Layers,
  Moon,
  Plus,
  RotateCcw,
  Sparkles,
  Sun,
  Trash2,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  BOX_SHADOW_PRESETS,
  DEFAULT_PREVIEW_CONFIG,
  MAX_BLUR,
  MAX_BORDER_RADIUS,
  MAX_CARD_HEIGHT,
  MAX_CARD_WIDTH,
  MAX_OFFSET,
  MAX_SHADOW_LAYERS,
  MAX_SPREAD,
  MIN_BLUR,
  MIN_BORDER_RADIUS,
  MIN_CARD_HEIGHT,
  MIN_CARD_WIDTH,
  MIN_OFFSET,
  MIN_SHADOW_LAYERS,
  MIN_SPREAD,
  addShadowLayer,
  applyBoxShadowPreset,
  buildBoxShadowValue,
  formatShadowLayer,
  generateBoxShadowProperty,
  generateBoxShadowSnippet,
  hexToRgba,
  isValidHexColor,
  moveShadowLayer,
  normalizeHexColor,
  removeShadowLayer,
  roundOpacity,
  toggleShadowLayerVisibility,
  type BoxShadowPreset,
  type ShadowLayer,
} from '../../lib/boxShadowGenerator'

interface UiCopy {
  previewTitle: string
  previewHint: string
  lightSurface: string
  darkSurface: string
  cardRadiusLabel: string
  cardWidthLabel: string
  cardHeightLabel: string
  previewCardLabel: string
  previewCardSub: (visibleCount: number) => string
  presetsTitle: string
  presetsHint: string
  layersTitle: string
  layersBadge: (count: number, max: number) => string
  addLayerBtn: string
  resetBtn: string
  layerName: (index: number) => string
  insetBadge: string
  hiddenBadge: string
  showLayerTitle: string
  hideLayerTitle: string
  moveUpTitle: string
  moveDownTitle: string
  deleteLayerTitle: string
  minLayersTip: string
  editorTitle: (index: number) => string
  offsetXLabel: string
  offsetYLabel: string
  blurLabel: string
  spreadLabel: string
  colorLabel: string
  invalidColorHint: string
  opacityLabel: string
  insetLabel: string
  insetHint: string
  visibleLabel: string
  cssOutputTitle: string
  propertyOutputLabel: string
  snippetOutputLabel: string
  selectorLabel: string
  includeRadiusLabel: string
  copyPropertyBtn: string
  copySnippetBtn: string
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    previewTitle: '实时阴影预览',
    previewHint: '调节左侧图层参数或卡片尺寸，阴影叠加效果实时渲染',
    lightSurface: '浅色背景',
    darkSurface: '深色背景',
    cardRadiusLabel: '卡片圆角',
    cardWidthLabel: '宽度',
    cardHeightLabel: '高度',
    previewCardLabel: 'Preview Card',
    previewCardSub: count => (count > 0 ? `已启用 ${count} 层阴影` : '当前无可见阴影 (none)'),
    presetsTitle: '预设阴影模板',
    presetsHint: '点击一键填入经典阴影配置（支持再编辑）',
    layersTitle: '阴影图层栈',
    layersBadge: (count, max) => `${count} / ${max} 层`,
    addLayerBtn: '添加阴影层',
    resetBtn: '恢复默认',
    layerName: idx => `图层 #${idx + 1}`,
    insetBadge: '内阴影',
    hiddenBadge: '已隐藏',
    showLayerTitle: '显示此层阴影',
    hideLayerTitle: '隐藏此层阴影',
    moveUpTitle: '上移图层',
    moveDownTitle: '下移图层',
    deleteLayerTitle: '删除图层',
    minLayersTip: '至少保留 1 个阴影图层',
    editorTitle: idx => `编辑图层 #${idx + 1}`,
    offsetXLabel: '水平偏移 (X)',
    offsetYLabel: '垂直偏移 (Y)',
    blurLabel: '模糊半径 (Blur)',
    spreadLabel: '扩散半径 (Spread)',
    colorLabel: '阴影颜色',
    invalidColorHint: '请输入有效的 #RGB 或 #RRGGBB 色值',
    opacityLabel: '不透明度',
    insetLabel: '内阴影 (inset)',
    insetHint: '开启后阴影向元素内部投射',
    visibleLabel: '显示该层',
    cssOutputTitle: '生成的 CSS 代码',
    propertyOutputLabel: 'box-shadow 属性（多层逗号拼接）',
    snippetOutputLabel: '完整 CSS 片段（含选择器）',
    selectorLabel: 'CSS 选择器',
    includeRadiusLabel: '包含 border-radius',
    copyPropertyBtn: '复制属性',
    copySnippetBtn: '复制完整片段',
  },
  'en-US': {
    previewTitle: 'Live Shadow Preview',
    previewHint: 'Adjust layer controls or card geometry to preview stacked shadows in real time',
    lightSurface: 'Light Canvas',
    darkSurface: 'Dark Canvas',
    cardRadiusLabel: 'Radius',
    cardWidthLabel: 'Width',
    cardHeightLabel: 'Height',
    previewCardLabel: 'Preview Card',
    previewCardSub: count => (count > 0 ? `${count} active shadow layer${count > 1 ? 's' : ''}` : 'No visible shadows (none)'),
    presetsTitle: 'Shadow Presets',
    presetsHint: 'Click a preset to load its layers immediately',
    layersTitle: 'Shadow Layers',
    layersBadge: (count, max) => `${count} / ${max} layers`,
    addLayerBtn: 'Add Layer',
    resetBtn: 'Reset',
    layerName: idx => `Layer #${idx + 1}`,
    insetBadge: 'Inset',
    hiddenBadge: 'Hidden',
    showLayerTitle: 'Show layer',
    hideLayerTitle: 'Hide layer',
    moveUpTitle: 'Move up',
    moveDownTitle: 'Move down',
    deleteLayerTitle: 'Delete layer',
    minLayersTip: 'At least 1 shadow layer required',
    editorTitle: idx => `Edit Layer #${idx + 1}`,
    offsetXLabel: 'Horizontal Offset (X)',
    offsetYLabel: 'Vertical Offset (Y)',
    blurLabel: 'Blur Radius',
    spreadLabel: 'Spread Radius',
    colorLabel: 'Shadow Color',
    invalidColorHint: 'Enter a valid #RGB or #RRGGBB hex color',
    opacityLabel: 'Opacity',
    insetLabel: 'Inner Shadow (inset)',
    insetHint: 'Casts shadow inside the element border',
    visibleLabel: 'Layer visible',
    cssOutputTitle: 'Generated CSS Code',
    propertyOutputLabel: 'box-shadow Declaration (comma-separated)',
    snippetOutputLabel: 'Full CSS Snippet (with selector)',
    selectorLabel: 'CSS Selector',
    includeRadiusLabel: 'Include border-radius',
    copyPropertyBtn: 'Copy Property',
    copySnippetBtn: 'Copy Full CSS',
  },
  'ja-JP': {
    previewTitle: 'リアルタイムプレビュー',
    previewHint: 'レイヤー設定やカードサイズを変更すると即座に反映されます',
    lightSurface: 'ライト背景',
    darkSurface: 'ダーク背景',
    cardRadiusLabel: '角丸',
    cardWidthLabel: '幅',
    cardHeightLabel: '高さ',
    previewCardLabel: 'Preview Card',
    previewCardSub: count => (count > 0 ? `${count} レイヤー適用中` : '表示中のシャドウなし (none)'),
    presetsTitle: 'プリセットテンプレート',
    presetsHint: 'クリックするとワンタッチで定番シャドウを適用できます',
    layersTitle: 'シャドウレイヤー',
    layersBadge: (count, max) => `${count} / ${max} 層`,
    addLayerBtn: 'レイヤー追加',
    resetBtn: 'リセット',
    layerName: idx => `レイヤー #${idx + 1}`,
    insetBadge: '内側 (inset)',
    hiddenBadge: '非表示',
    showLayerTitle: 'レイヤーを表示',
    hideLayerTitle: 'レイヤーを非表示',
    moveUpTitle: '上へ移動',
    moveDownTitle: '下へ移動',
    deleteLayerTitle: 'レイヤーを削除',
    minLayersTip: '最低 1 つのレイヤーが必要です',
    editorTitle: idx => `レイヤー #${idx + 1} の編集`,
    offsetXLabel: '水平オフセット (X)',
    offsetYLabel: '垂直オフセット (Y)',
    blurLabel: 'ぼかし半径 (Blur)',
    spreadLabel: '広がり半径 (Spread)',
    colorLabel: 'シャドウカラー',
    invalidColorHint: '有効な #RGB または #RRGGBB 形式で入力してください',
    opacityLabel: '不透明度',
    insetLabel: '内側シャドウ (inset)',
    insetHint: '要素の内側に向かって影を描画します',
    visibleLabel: 'このレイヤーを表示',
    cssOutputTitle: '生成された CSS コード',
    propertyOutputLabel: 'box-shadow プロパティ（カンマ区切り）',
    snippetOutputLabel: '完全な CSS スニペット（セレクタ付き）',
    selectorLabel: 'CSS セレクタ',
    includeRadiusLabel: 'border-radius を含める',
    copyPropertyBtn: 'プロパティをコピー',
    copySnippetBtn: 'スニペットをコピー',
  },
}

interface LayerDraft extends ShadowLayer {
  colorText: string
}

function toLayerDrafts(layers: readonly ShadowLayer[]): LayerDraft[] {
  return layers.map(layer => ({
    ...layer,
    color: normalizeHexColor(layer.color),
    colorText: normalizeHexColor(layer.color),
  }))
}

export default function BoxShadowGenerator() {
  const { language } = useI18n()
  const copy = UI_COPY[language] ?? UI_COPY['zh-CN']

  const idCounterRef = useRef(10)
  const createId = (prefix = 'shadow') => {
    idCounterRef.current += 1
    return `${prefix}-${idCounterRef.current}`
  }

  const initialPreset = BOX_SHADOW_PRESETS[0]
  const [layers, setLayers] = useState<LayerDraft[]>(() =>
    toLayerDrafts(applyBoxShadowPreset(initialPreset, idx => `shadow-${idx + 1}`)),
  )
  const [selectedLayerId, setSelectedLayerId] = useState<string>('shadow-1')
  const [activePresetId, setActivePresetId] = useState<string | null>(initialPreset.id)

  const [surface, setSurface] = useState<'light' | 'dark'>(DEFAULT_PREVIEW_CONFIG.surface)
  const [borderRadius, setBorderRadius] = useState<number>(DEFAULT_PREVIEW_CONFIG.borderRadius)
  const [cardWidth, setCardWidth] = useState<number>(DEFAULT_PREVIEW_CONFIG.cardWidth)
  const [cardHeight, setCardHeight] = useState<number>(DEFAULT_PREVIEW_CONFIG.cardHeight)

  const [selector, setSelector] = useState<string>('.shadow-box')
  const [includeBorderRadius, setIncludeBorderRadius] = useState<boolean>(true)

  const activeLayerIndex = useMemo(() => {
    const idx = layers.findIndex(l => l.id === selectedLayerId)
    return idx >= 0 ? idx : 0
  }, [layers, selectedLayerId])

  const activeLayer = layers[activeLayerIndex] ?? layers[0]

  const boxShadowValue = useMemo(() => buildBoxShadowValue(layers), [layers])
  const propertyCss = useMemo(() => generateBoxShadowProperty(layers), [layers])
  const fullSnippetCss = useMemo(
    () =>
      generateBoxShadowSnippet(layers, {
        selector,
        borderRadius,
        includeBorderRadius,
      }),
    [layers, selector, borderRadius, includeBorderRadius],
  )

  const visibleCount = useMemo(() => layers.filter(l => l.visible).length, [layers])

  const updateActiveLayer = (updater: (layer: LayerDraft) => LayerDraft) => {
    if (!activeLayer) return
    setActivePresetId(null)
    setLayers(prev => prev.map(l => (l.id === activeLayer.id ? updater(l) : l)))
  }

  const handleAddLayer = () => {
    if (layers.length >= MAX_SHADOW_LAYERS) return
    const newId = createId()
    const nextLayers = addShadowLayer(layers, newId)
    const added = nextLayers[nextLayers.length - 1]
    setActivePresetId(null)
    setLayers(prev => [...prev, { ...added, colorText: normalizeHexColor(added.color) }])
    setSelectedLayerId(newId)
  }

  const handleRemoveLayer = (id: string) => {
    if (layers.length <= MIN_SHADOW_LAYERS) return
    const remaining = removeShadowLayer(layers, id) as LayerDraft[]
    setActivePresetId(null)
    setLayers(remaining)
    if (selectedLayerId === id && remaining.length > 0) {
      setSelectedLayerId(remaining[0].id)
    }
  }

  const handleMoveLayer = (index: number, direction: 'up' | 'down') => {
    setActivePresetId(null)
    setLayers(prev => moveShadowLayer(prev, index, direction) as LayerDraft[])
  }

  const handleToggleVisibility = (id: string) => {
    setActivePresetId(null)
    setLayers(prev => toggleShadowLayerVisibility(prev, id) as LayerDraft[])
  }

  const handleApplyPreset = (preset: BoxShadowPreset) => {
    const next = toLayerDrafts(applyBoxShadowPreset(preset, () => createId()))
    setLayers(next)
    setSelectedLayerId(next[0]?.id ?? '')
    setActivePresetId(preset.id)
    setSurface(preset.recommendedSurface)
  }

  const handleReset = () => {
    handleApplyPreset(BOX_SHADOW_PRESETS[0])
    setSurface(DEFAULT_PREVIEW_CONFIG.surface)
    setBorderRadius(DEFAULT_PREVIEW_CONFIG.borderRadius)
    setCardWidth(DEFAULT_PREVIEW_CONFIG.cardWidth)
    setCardHeight(DEFAULT_PREVIEW_CONFIG.cardHeight)
  }

  const isColorTextValid = activeLayer ? isValidHexColor(activeLayer.colorText) : true

  return (
    <ToolPage>
      <div className="flex flex-col gap-6">
        {/* Top section: Preview + Presets | Layer Stack + Active Layer Editor */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Left / Preview & Presets */}
          <div className="xl:col-span-7 flex flex-col gap-6">
            {/* Live Preview Card */}
            <div className="card p-5 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold">{copy.previewTitle}</h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{copy.previewHint}</p>
                </div>
                <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 p-0.5 bg-gray-50 dark:bg-gray-800/70">
                  <button
                    type="button"
                    onClick={() => setSurface('light')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                      surface === 'light'
                        ? 'bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-gray-100'
                        : 'text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" />
                    <span>{copy.lightSurface}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSurface('dark')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                      surface === 'dark'
                        ? 'bg-gray-900 text-white shadow-sm dark:bg-gray-950'
                        : 'text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200'
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" />
                    <span>{copy.darkSurface}</span>
                  </button>
                </div>
              </div>

              {/* Preview Canvas */}
              <div
                className={`relative rounded-xl border min-h-[290px] sm:min-h-[320px] flex items-center justify-center p-8 overflow-hidden transition-colors duration-200 ${
                  surface === 'light'
                    ? 'bg-slate-100 border-slate-200'
                    : 'bg-slate-900 border-slate-800'
                }`}
                style={{
                  backgroundImage:
                    surface === 'light'
                      ? 'radial-gradient(rgba(15, 23, 42, 0.08) 1px, transparent 1px)'
                      : 'radial-gradient(rgba(255, 255, 255, 0.08) 1px, transparent 1px)',
                  backgroundSize: '18px 18px',
                }}
              >
                <div
                  className={`flex flex-col items-center justify-center text-center px-4 transition-all duration-150 select-none border ${
                    surface === 'light'
                      ? 'bg-white border-slate-200/70 text-slate-800'
                      : 'bg-slate-800 border-slate-700/70 text-slate-100'
                  }`}
                  style={{
                    width: `${cardWidth}px`,
                    height: `${cardHeight}px`,
                    borderRadius: `${borderRadius}px`,
                    boxShadow: boxShadowValue,
                  }}
                >
                  <span className="text-sm font-semibold tracking-tight">{copy.previewCardLabel}</span>
                  <span
                    className={`text-xs mt-1 ${
                      surface === 'light' ? 'text-slate-500' : 'text-slate-400'
                    }`}
                  >
                    {copy.previewCardSub(visibleCount)}
                  </span>
                </div>
              </div>

              {/* Card Geometry Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                <div>
                  <div className="flex items-center justify-between text-xs font-medium text-gray-600 dark:text-gray-300 mb-1.5">
                    <span>{copy.cardRadiusLabel}</span>
                    <span className="font-mono text-gray-900 dark:text-gray-100">{borderRadius}px</span>
                  </div>
                  <input
                    type="range"
                    min={MIN_BORDER_RADIUS}
                    max={MAX_BORDER_RADIUS}
                    value={borderRadius}
                    onChange={e => setBorderRadius(Number(e.target.value))}
                    className="w-full accent-brand-600 cursor-pointer"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between text-xs font-medium text-gray-600 dark:text-gray-300 mb-1.5">
                    <span>{copy.cardWidthLabel}</span>
                    <span className="font-mono text-gray-900 dark:text-gray-100">{cardWidth}px</span>
                  </div>
                  <input
                    type="range"
                    min={MIN_CARD_WIDTH}
                    max={MAX_CARD_WIDTH}
                    step={4}
                    value={cardWidth}
                    onChange={e => setCardWidth(Number(e.target.value))}
                    className="w-full accent-brand-600 cursor-pointer"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between text-xs font-medium text-gray-600 dark:text-gray-300 mb-1.5">
                    <span>{copy.cardHeightLabel}</span>
                    <span className="font-mono text-gray-900 dark:text-gray-100">{cardHeight}px</span>
                  </div>
                  <input
                    type="range"
                    min={MIN_CARD_HEIGHT}
                    max={MAX_CARD_HEIGHT}
                    step={4}
                    value={cardHeight}
                    onChange={e => setCardHeight(Number(e.target.value))}
                    className="w-full accent-brand-600 cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {/* 4 Presets */}
            <div className="card p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-brand-500" />
                  <h2 className="text-base font-semibold">{copy.presetsTitle}</h2>
                </div>
                <span className="text-xs text-gray-500 dark:text-gray-400">{copy.presetsHint}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {BOX_SHADOW_PRESETS.map(preset => {
                  const isActive = activePresetId === preset.id
                  const presetShadow = preset.layers
                    .map((l, idx) =>
                      formatShadowLayer({
                        ...l,
                        id: `${preset.id}-${idx}`,
                      }),
                    )
                    .join(', ')
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleApplyPreset(preset)}
                      className={`flex items-center gap-3.5 p-3 rounded-xl border text-left transition-all ${
                        isActive
                          ? 'border-brand-500 bg-brand-50/60 dark:bg-brand-950/30 ring-1 ring-brand-500/40'
                          : 'border-gray-200 dark:border-gray-800 hover:border-brand-300 dark:hover:border-brand-700 hover:bg-gray-50 dark:hover:bg-gray-800/50'
                      }`}
                    >
                      <div
                        className={`w-14 h-12 rounded-lg shrink-0 flex items-center justify-center border ${
                          preset.recommendedSurface === 'dark'
                            ? 'bg-slate-900 border-slate-700'
                            : 'bg-slate-100 border-slate-200'
                        }`}
                      >
                        <div
                          className={`w-8 h-6 rounded-md ${
                            preset.recommendedSurface === 'dark' ? 'bg-slate-800' : 'bg-white'
                          }`}
                          style={{ boxShadow: presetShadow }}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                          {preset.name[language] ?? preset.name['zh-CN']}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2 mt-0.5">
                          {preset.description[language] ?? preset.description['zh-CN']}
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Right / Layer Stack & Parameter Controls */}
          <div className="xl:col-span-5 flex flex-col gap-6">
            {/* Layer List */}
            <div className="card p-5 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-brand-500" />
                  <h2 className="text-base font-semibold">{copy.layersTitle}</h2>
                  <span className="badge bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                    {copy.layersBadge(layers.length, MAX_SHADOW_LAYERS)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="btn-ghost btn-sm"
                    title={copy.resetBtn}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{copy.resetBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleAddLayer}
                    disabled={layers.length >= MAX_SHADOW_LAYERS}
                    className="btn-primary btn-sm"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{copy.addLayerBtn}</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                {layers.map((layer, index) => {
                  const selected = activeLayer?.id === layer.id
                  const rgbaPreview = hexToRgba(layer.color, layer.opacity)
                  return (
                    <div
                      key={layer.id}
                      onClick={() => setSelectedLayerId(layer.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={e => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          setSelectedLayerId(layer.id)
                        }
                      }}
                      className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border cursor-pointer transition-all ${
                        selected
                          ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-950/30 ring-1 ring-brand-500/30'
                          : 'border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50'
                      } ${!layer.visible ? 'opacity-60' : ''}`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-5 h-5 rounded-md border border-gray-300 dark:border-gray-600 shrink-0"
                          style={{ backgroundColor: rgbaPreview }}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                              {copy.layerName(index)}
                            </span>
                            {layer.inset && (
                              <span className="badge bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-[10px]">
                                {copy.insetBadge}
                              </span>
                            )}
                            {!layer.visible && (
                              <span className="badge bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-[10px]">
                                {copy.hiddenBadge}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-mono text-gray-500 dark:text-gray-400 truncate">
                            {layer.offsetX}px {layer.offsetY}px {layer.blur}px {layer.spread}px
                          </div>
                        </div>
                      </div>

                      <div
                        className="flex items-center gap-0.5 shrink-0"
                        onClick={e => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => handleToggleVisibility(layer.id)}
                          title={layer.visible ? copy.hideLayerTitle : copy.showLayerTitle}
                          aria-label={layer.visible ? copy.hideLayerTitle : copy.showLayerTitle}
                          className="p-1.5 rounded-md text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800"
                        >
                          {layer.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveLayer(index, 'up')}
                          disabled={index === 0}
                          title={copy.moveUpTitle}
                          aria-label={copy.moveUpTitle}
                          className="p-1.5 rounded-md text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveLayer(index, 'down')}
                          disabled={index === layers.length - 1}
                          title={copy.moveDownTitle}
                          aria-label={copy.moveDownTitle}
                          className="p-1.5 rounded-md text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveLayer(layer.id)}
                          disabled={layers.length <= MIN_SHADOW_LAYERS}
                          title={
                            layers.length <= MIN_SHADOW_LAYERS
                              ? copy.minLayersTip
                              : copy.deleteLayerTitle
                          }
                          aria-label={copy.deleteLayerTitle}
                          className="p-1.5 rounded-md text-gray-500 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Active Layer Controls */}
            {activeLayer && (
              <div className="card p-5 flex flex-col gap-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-semibold">{copy.editorTitle(activeLayerIndex)}</h2>
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 dark:text-gray-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={activeLayer.visible}
                      onChange={e =>
                        updateActiveLayer(layer => ({ ...layer, visible: e.target.checked }))
                      }
                      className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                    />
                    <span>{copy.visibleLabel}</span>
                  </label>
                </div>

                {/* X & Y Offsets */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <div className="flex items-center justify-between text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                      <span>{copy.offsetXLabel}</span>
                      <span className="font-mono">{activeLayer.offsetX}px</span>
                    </div>
                    <input
                      type="range"
                      min={MIN_OFFSET}
                      max={MAX_OFFSET}
                      value={activeLayer.offsetX}
                      onChange={e =>
                        updateActiveLayer(layer => ({ ...layer, offsetX: Number(e.target.value) }))
                      }
                      className="w-full accent-brand-600 cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                      <span>{copy.offsetYLabel}</span>
                      <span className="font-mono">{activeLayer.offsetY}px</span>
                    </div>
                    <input
                      type="range"
                      min={MIN_OFFSET}
                      max={MAX_OFFSET}
                      value={activeLayer.offsetY}
                      onChange={e =>
                        updateActiveLayer(layer => ({ ...layer, offsetY: Number(e.target.value) }))
                      }
                      className="w-full accent-brand-600 cursor-pointer"
                    />
                  </div>
                </div>

                {/* Blur & Spread */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <div className="flex items-center justify-between text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                      <span>{copy.blurLabel}</span>
                      <span className="font-mono">{activeLayer.blur}px</span>
                    </div>
                    <input
                      type="range"
                      min={MIN_BLUR}
                      max={MAX_BLUR}
                      value={activeLayer.blur}
                      onChange={e =>
                        updateActiveLayer(layer => ({ ...layer, blur: Number(e.target.value) }))
                      }
                      className="w-full accent-brand-600 cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                      <span>{copy.spreadLabel}</span>
                      <span className="font-mono">{activeLayer.spread}px</span>
                    </div>
                    <input
                      type="range"
                      min={MIN_SPREAD}
                      max={MAX_SPREAD}
                      value={activeLayer.spread}
                      onChange={e =>
                        updateActiveLayer(layer => ({ ...layer, spread: Number(e.target.value) }))
                      }
                      className="w-full accent-brand-600 cursor-pointer"
                    />
                  </div>
                </div>

                {/* Color & Opacity */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                      {copy.colorLabel}
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={normalizeHexColor(activeLayer.color)}
                        onChange={e => {
                          const normalized = normalizeHexColor(e.target.value)
                          updateActiveLayer(layer => ({
                            ...layer,
                            color: normalized,
                            colorText: normalized,
                          }))
                        }}
                        className="w-10 h-9 rounded-lg border border-gray-200 dark:border-gray-700 cursor-pointer bg-transparent p-0.5 shrink-0"
                      />
                      <input
                        type="text"
                        value={activeLayer.colorText}
                        onChange={e => {
                          const text = e.target.value
                          updateActiveLayer(layer => ({
                            ...layer,
                            colorText: text,
                            color: isValidHexColor(text) ? normalizeHexColor(text) : layer.color,
                          }))
                        }}
                        placeholder="#0F172A"
                        className={`input-field font-mono text-xs ${
                          !isColorTextValid ? 'border-red-500 focus:ring-red-500/40' : ''
                        }`}
                      />
                    </div>
                    {!isColorTextValid && (
                      <p className="text-[11px] text-red-500 mt-1">{copy.invalidColorHint}</p>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                      <span>{copy.opacityLabel}</span>
                      <span className="font-mono">{Math.round(activeLayer.opacity * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(activeLayer.opacity * 100)}
                      onChange={e =>
                        updateActiveLayer(layer => ({
                          ...layer,
                          opacity: roundOpacity(Number(e.target.value) / 100),
                        }))
                      }
                      className="w-full accent-brand-600 cursor-pointer mt-2"
                    />
                  </div>
                </div>

                {/* Inset Toggle */}
                <label className="flex items-center justify-between gap-3 p-3 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 cursor-pointer select-none">
                  <div>
                    <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {copy.insetLabel}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">{copy.insetHint}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={activeLayer.inset}
                    onChange={e =>
                      updateActiveLayer(layer => ({ ...layer, inset: e.target.checked }))
                    }
                    className="w-4 h-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                  />
                </label>
              </div>
            )}
          </div>
        </div>

        {/* Bottom section: CSS Output */}
        <div className="card p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold">{copy.cssOutputTitle}</h2>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500 dark:text-gray-400">{copy.selectorLabel}</span>
                <input
                  type="text"
                  value={selector}
                  onChange={e => setSelector(e.target.value)}
                  placeholder=".shadow-box"
                  className="px-2.5 py-1 rounded-lg border bg-white dark:bg-gray-900 font-mono text-xs w-36 focus:outline-none focus:ring-2 focus:ring-brand-500/40"
                />
              </div>
              <label className="inline-flex items-center gap-1.5 text-xs text-gray-700 dark:text-gray-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeBorderRadius}
                  onChange={e => setIncludeBorderRadius(e.target.checked)}
                  className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                />
                <span>{copy.includeRadiusLabel}</span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* box-shadow property */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                  {copy.propertyOutputLabel}
                </span>
                <CopyButton text={propertyCss} label={copy.copyPropertyBtn} />
              </div>
              <pre className="p-4 rounded-xl bg-gray-950 text-gray-100 font-mono text-xs leading-relaxed overflow-x-auto border border-gray-800">
                <code>{propertyCss}</code>
              </pre>
            </div>

            {/* Full CSS Snippet */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                  {copy.snippetOutputLabel}
                </span>
                <CopyButton text={fullSnippetCss} label={copy.copySnippetBtn} />
              </div>
              <pre className="p-4 rounded-xl bg-gray-950 text-gray-100 font-mono text-xs leading-relaxed overflow-x-auto border border-gray-800">
                <code>{fullSnippetCss}</code>
              </pre>
            </div>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
