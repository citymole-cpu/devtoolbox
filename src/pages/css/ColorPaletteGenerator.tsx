import { useMemo, useState } from 'react'
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  Image as ImageIcon,
  Lock,
  Palette,
  RotateCcw,
  Shuffle,
  Sliders,
  Sparkles,
  Unlock,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import { copyToClipboard, downloadFile } from '../../lib/utils'
import {
  DEFAULT_BASE_HEX,
  MAX_DELTA,
  MIN_DELTA,
  PALETTE_SCHEMES,
  PALETTE_SIZE,
  PRESET_BASE_COLORS,
  exportCssVariables,
  exportTailwindPalette,
  formatHsl,
  formatRgb,
  generatePalette,
  generateRandomBaseHex,
  normalizeHex,
  renderPaletteToCanvas,
  type PaletteScheme,
} from '../../lib/colorPalette'

interface SchemeCopy {
  name: string
  hint: string
}

interface UiCopy {
  controlsTitle: string
  baseColorLabel: string
  hexPlaceholder: string
  invalidHexError: string
  presetsLabel: string
  schemeLabel: string
  schemes: Record<PaletteScheme, SchemeCopy>
  adjustmentsTitle: string
  saturationLabel: string
  lightnessLabel: string
  resetAdjustments: string
  randomBtn: string
  unlockAllBtn: string
  paletteTitle: string
  paletteHint: string
  baseBadge: string
  lockedBadge: string
  lockTitle: string
  unlockTitle: string
  useAsBaseTitle: string
  copiedToast: string
  exportTitle: string
  downloadPngBtn: string
  cssVarsTitle: string
  cssPrefixLabel: string
  downloadCssBtn: string
  tailwindTitle: string
  tailwindTokenLabel: string
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    controlsTitle: '基础色与配色规则',
    baseColorLabel: '基础颜色 (HEX)',
    hexPlaceholder: '#3B82F6',
    invalidHexError: '请输入有效的 HEX 色值（如 #3B82F6 或 #38F）',
    presetsLabel: '常用基础色',
    schemeLabel: '配色方案类型',
    schemes: {
      monochromatic: { name: '单色配色', hint: '同一色相明暗层次' },
      analogous: { name: '类似色', hint: '相邻 ±30° 柔和过渡' },
      complementary: { name: '互补色', hint: '180° 对立高对比' },
      triadic: { name: '三色配色', hint: '120° 等距活力均衡' },
      tetradic: { name: '四色配色', hint: '双互补矩形丰富配色' },
      'split-complementary': { name: '分裂互补', hint: '150° / 210° 柔和对比' },
      square: { name: '方形配色', hint: '90° 均分四象限' },
    },
    adjustmentsTitle: '饱和度与亮度微调',
    saturationLabel: '饱和度微调',
    lightnessLabel: '亮度微调',
    resetAdjustments: '重置微调',
    randomBtn: '随机生成',
    unlockAllBtn: '全部解锁',
    paletteTitle: '配色色板预览（5 色）',
    paletteHint: '点击色值即可复制 HEX / RGB / HSL，点击锁图标可固定单个颜色',
    baseBadge: '基础色',
    lockedBadge: '已锁定',
    lockTitle: '锁定此颜色',
    unlockTitle: '解锁此颜色',
    useAsBaseTitle: '设为基础色',
    copiedToast: '已复制',
    exportTitle: '导出代码与色板图片',
    downloadPngBtn: '下载色板 PNG',
    cssVarsTitle: 'CSS 变量 (:root)',
    cssPrefixLabel: '变量前缀',
    downloadCssBtn: '下载 .css',
    tailwindTitle: 'Tailwind 风格色板',
    tailwindTokenLabel: '色板名称',
  },
  'en-US': {
    controlsTitle: 'Base Color & Harmony Rules',
    baseColorLabel: 'Base Color (HEX)',
    hexPlaceholder: '#3B82F6',
    invalidHexError: 'Please enter a valid HEX color (e.g. #3B82F6 or #38F)',
    presetsLabel: 'Quick Base Presets',
    schemeLabel: 'Color Harmony Scheme',
    schemes: {
      monochromatic: { name: 'Monochromatic', hint: 'Tints & shades of one hue' },
      analogous: { name: 'Analogous', hint: 'Adjacent ±30° smooth blend' },
      complementary: { name: 'Complementary', hint: '180° opposite high contrast' },
      triadic: { name: 'Triadic', hint: '120° balanced triangle' },
      tetradic: { name: 'Tetradic', hint: 'Double-complementary rectangle' },
      'split-complementary': { name: 'Split Complementary', hint: '150° / 210° softer contrast' },
      square: { name: 'Square', hint: '90° evenly spaced four-way' },
    },
    adjustmentsTitle: 'Saturation & Lightness Tuning',
    saturationLabel: 'Saturation Offset',
    lightnessLabel: 'Lightness Offset',
    resetAdjustments: 'Reset Tuning',
    randomBtn: 'Randomize',
    unlockAllBtn: 'Unlock All',
    paletteTitle: 'Generated Palette (5 Colors)',
    paletteHint: 'Click HEX, RGB, or HSL to copy, or lock individual swatches before randomizing',
    baseBadge: 'Base',
    lockedBadge: 'Locked',
    lockTitle: 'Lock this swatch',
    unlockTitle: 'Unlock this swatch',
    useAsBaseTitle: 'Use as base',
    copiedToast: 'Copied',
    exportTitle: 'Export Variables & Palette PNG',
    downloadPngBtn: 'Download PNG',
    cssVarsTitle: 'CSS Variables (:root)',
    cssPrefixLabel: 'Variable Prefix',
    downloadCssBtn: 'Download .css',
    tailwindTitle: 'Tailwind Color Config',
    tailwindTokenLabel: 'Token Name',
  },
  'ja-JP': {
    controlsTitle: 'ベースカラーと配色ルール',
    baseColorLabel: 'ベースカラー (HEX)',
    hexPlaceholder: '#3B82F6',
    invalidHexError: '有効な HEX カラーコードを入力してください（例: #3B82F6 または #38F）',
    presetsLabel: 'プリセットベースカラー',
    schemeLabel: '配色ハーモニータイプ',
    schemes: {
      monochromatic: { name: 'モノクロマティック', hint: '同一色相の明暗バリエーション' },
      analogous: { name: '類似色', hint: '隣接 ±30° の自然な調和' },
      complementary: { name: '補色', hint: '180° 対比のハイコントラスト' },
      triadic: { name: 'トライアド（3色）', hint: '120° 均等配置のバランス' },
      tetradic: { name: 'テトラード（4色）', hint: '二重補色のリッチな配色' },
      'split-complementary': { name: 'スプリット補色', hint: '150° / 210° 柔らかな対比' },
      square: { name: 'スクエア（4色）', hint: '90° 間隔の均等4色' },
    },
    adjustmentsTitle: '彩度・明度の微調整',
    saturationLabel: '彩度調整',
    lightnessLabel: '明度調整',
    resetAdjustments: '調整をリセット',
    randomBtn: 'ランダム生成',
    unlockAllBtn: 'すべて解除',
    paletteTitle: '生成パレット（5色）',
    paletteHint: 'HEX / RGB / HSL をクリックしてコピー、鍵アイコンで個別ロックできます',
    baseBadge: 'ベース',
    lockedBadge: 'ロック中',
    lockTitle: 'この色をロック',
    unlockTitle: 'ロック解除',
    useAsBaseTitle: 'ベース色に設定',
    copiedToast: 'コピー完了',
    exportTitle: 'コード出力 & パレット PNG',
    downloadPngBtn: 'PNG をダウンロード',
    cssVarsTitle: 'CSS 変数 (:root)',
    cssPrefixLabel: '変数プレフィックス',
    downloadCssBtn: '.css を保存',
    tailwindTitle: 'Tailwind 形式パレット',
    tailwindTokenLabel: 'トークン名',
  },
}

export default function ColorPaletteGenerator() {
  const { language } = useI18n()
  const copy = UI_COPY[language]

  const [baseHex, setBaseHex] = useState<string>(DEFAULT_BASE_HEX)
  const [hexInput, setHexInput] = useState<string>(DEFAULT_BASE_HEX)
  const [scheme, setScheme] = useState<PaletteScheme>('analogous')
  const [saturationDelta, setSaturationDelta] = useState<number>(0)
  const [lightnessDelta, setLightnessDelta] = useState<number>(0)
  const [lockedColors, setLockedColors] = useState<(string | null)[]>(
    () => Array(PALETTE_SIZE).fill(null),
  )
  const [cssPrefix, setCssPrefix] = useState<string>('palette')
  const [tailwindToken, setTailwindToken] = useState<string>('brand')
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  const hexError = useMemo(() => normalizeHex(hexInput) === null, [hexInput])

  const palette = useMemo(() => {
    return generatePalette(baseHex, {
      scheme,
      saturationDelta,
      lightnessDelta,
      lockedColors,
    })!
  }, [baseHex, scheme, saturationDelta, lightnessDelta, lockedColors])

  const hexList = useMemo(() => palette.colors.map(c => c.hex), [palette.colors])
  const cssVariablesCode = useMemo(
    () => exportCssVariables(hexList, cssPrefix),
    [hexList, cssPrefix],
  )
  const tailwindCode = useMemo(
    () => exportTailwindPalette(hexList, tailwindToken),
    [hexList, tailwindToken],
  )
  const lockedCount = useMemo(
    () => lockedColors.filter(Boolean).length,
    [lockedColors],
  )

  const handleHexTextChange = (value: string) => {
    setHexInput(value)
    const normalized = normalizeHex(value)
    if (normalized) {
      setBaseHex(normalized)
    }
  }

  const handlePickerChange = (value: string) => {
    const normalized = normalizeHex(value)
    if (normalized) {
      setBaseHex(normalized)
      setHexInput(normalized)
    }
  }

  const handleSelectBaseHex = (hex: string) => {
    const normalized = normalizeHex(hex)
    if (!normalized) return
    setBaseHex(normalized)
    setHexInput(normalized)
  }

  const handleRandomize = () => {
    const nextHex = generateRandomBaseHex()
    setBaseHex(nextHex)
    setHexInput(nextHex)
  }

  const handleToggleLock = (index: number) => {
    setLockedColors(prev => {
      const next = [...prev]
      if (next[index]) {
        next[index] = null
      } else {
        next[index] = palette.colors[index]?.hex ?? null
      }
      return next
    })
  }

  const handleUnlockAll = () => {
    setLockedColors(Array(PALETTE_SIZE).fill(null))
  }

  const handleCopyValue = async (key: string, value: string) => {
    const ok = await copyToClipboard(value)
    if (ok) {
      setCopiedKey(key)
      setTimeout(() => {
        setCopiedKey(curr => (curr === key ? null : curr))
      }, 1500)
    }
  }

  const handleDownloadPng = () => {
    const canvas = document.createElement('canvas')
    const schemeName = copy.schemes[scheme].name
    renderPaletteToCanvas(canvas, palette.colors, schemeName, palette.baseHex)
    const dataUrl = canvas.toDataURL('image/png')
    const a = document.createElement('a')
    a.href = dataUrl
    a.download = `palette-${palette.baseHex.slice(1).toLowerCase()}-${scheme}.png`
    a.click()
  }

  const handleDownloadCss = () => {
    downloadFile(
      cssVariablesCode,
      `palette-${palette.baseHex.slice(1).toLowerCase()}.css`,
      'text/css',
    )
  }

  return (
    <ToolPage>
      <div className="flex flex-col gap-6">
        {/* 基础色、配色规则与微调 */}
        <div className="card p-6 flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <Palette className="w-4 h-4 text-brand-500" />
              <span>{copy.controlsTitle}</span>
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              {lockedCount > 0 && (
                <button
                  type="button"
                  onClick={handleUnlockAll}
                  className="btn btn-sm btn-secondary"
                >
                  <Unlock className="w-3.5 h-3.5" />
                  <span>
                    {copy.unlockAllBtn} ({lockedCount})
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={handleRandomize}
                className="btn btn-sm btn-primary"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>{copy.randomBtn}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* 基础色选择 */}
            <div className="lg:col-span-5 flex flex-col gap-4">
              <div>
                <label className="label">{copy.baseColorLabel}</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={baseHex}
                    onChange={e => handlePickerChange(e.target.value)}
                    aria-label={copy.baseColorLabel}
                    className="w-12 h-10 p-0.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 cursor-pointer flex-shrink-0"
                  />
                  <input
                    type="text"
                    value={hexInput}
                    onChange={e => handleHexTextChange(e.target.value)}
                    placeholder={copy.hexPlaceholder}
                    spellCheck={false}
                    className={`input-field font-mono uppercase ${
                      hexError
                        ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30'
                        : ''
                    }`}
                  />
                </div>
                {hexError && (
                  <p className="error-text text-xs mt-1.5">
                    <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>{copy.invalidHexError}</span>
                  </p>
                )}
              </div>

              <div>
                <span className="label">{copy.presetsLabel}</span>
                <div className="flex flex-wrap gap-2">
                  {PRESET_BASE_COLORS.map(preset => {
                    const active = baseHex === preset.hex
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleSelectBaseHex(preset.hex)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors ${
                          active
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                            : 'border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/60 text-gray-700 dark:text-gray-300 hover:border-gray-300 dark:hover:border-gray-700'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded-full border border-black/10 dark:border-white/20"
                          style={{ backgroundColor: preset.hex }}
                        />
                        <span>{preset.label[language]}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* 配色方案切换 */}
            <div className="lg:col-span-7 flex flex-col gap-3">
              <span className="label">{copy.schemeLabel}</span>
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2">
                {PALETTE_SCHEMES.map(item => {
                  const active = scheme === item
                  const info = copy.schemes[item]
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setScheme(item)}
                      className={`text-left px-3 py-2 rounded-lg border transition-all ${
                        active
                          ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300 shadow-sm'
                          : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 hover:border-gray-300 dark:hover:border-gray-700'
                      }`}
                    >
                      <div className="text-xs font-semibold truncate">{info.name}</div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-400 truncate mt-0.5">
                        {info.hint}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* 饱和度与亮度微调 */}
          <div className="pt-4 border-t border-gray-200 dark:border-gray-800">
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-sm font-medium flex items-center gap-1.5 text-gray-700 dark:text-gray-300">
                <Sliders className="w-3.5 h-3.5 text-brand-500" />
                <span>{copy.adjustmentsTitle}</span>
              </span>
              {(saturationDelta !== 0 || lightnessDelta !== 0) && (
                <button
                  type="button"
                  onClick={() => {
                    setSaturationDelta(0)
                    setLightnessDelta(0)
                  }}
                  className="btn-ghost btn-sm text-xs"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{copy.resetAdjustments}</span>
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-600 dark:text-gray-400">{copy.saturationLabel}</span>
                  <span className="font-mono font-medium">
                    {saturationDelta > 0 ? `+${saturationDelta}%` : `${saturationDelta}%`}
                  </span>
                </div>
                <input
                  type="range"
                  min={MIN_DELTA}
                  max={MAX_DELTA}
                  step={1}
                  value={saturationDelta}
                  onChange={e => setSaturationDelta(Number(e.target.value))}
                  aria-label={copy.saturationLabel}
                  className="w-full accent-brand-600 cursor-pointer"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-600 dark:text-gray-400">{copy.lightnessLabel}</span>
                  <span className="font-mono font-medium">
                    {lightnessDelta > 0 ? `+${lightnessDelta}%` : `${lightnessDelta}%`}
                  </span>
                </div>
                <input
                  type="range"
                  min={MIN_DELTA}
                  max={MAX_DELTA}
                  step={1}
                  value={lightnessDelta}
                  onChange={e => setLightnessDelta(Number(e.target.value))}
                  aria-label={copy.lightnessLabel}
                  className="w-full accent-brand-600 cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>

        {/* 5 色大色块展示 */}
        <div className="card p-6 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-brand-500" />
                <span>{copy.paletteTitle}</span>
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {copy.paletteHint}
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadPng}
              className="btn btn-sm btn-secondary"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>{copy.downloadPngBtn}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {palette.colors.map((swatch, index) => {
              const isLocked = Boolean(lockedColors[index])
              const rgbStr = formatRgb(swatch.rgb)
              const hslStr = formatHsl(swatch.hsl)
              const hexKey = `hex-${index}`
              const rgbKey = `rgb-${index}`
              const hslKey = `hsl-${index}`

              return (
                <div
                  key={index}
                  className="rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden bg-white dark:bg-gray-900 shadow-sm flex flex-col"
                >
                  {/* 色块主体 */}
                  <div
                    className="relative h-44 sm:h-52 p-3.5 flex flex-col justify-between transition-colors duration-200"
                    style={{ backgroundColor: swatch.hex, color: swatch.textColor }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {swatch.isBase && !isLocked && (
                          <span
                            className="text-[11px] font-medium px-2 py-0.5 rounded-full backdrop-blur-sm"
                            style={{
                              backgroundColor:
                                swatch.textColor === '#FFFFFF'
                                  ? 'rgba(255,255,255,0.18)'
                                  : 'rgba(17,24,39,0.12)',
                            }}
                          >
                            {copy.baseBadge}
                          </span>
                        )}
                        {isLocked && (
                          <span
                            className="text-[11px] font-medium px-2 py-0.5 rounded-full backdrop-blur-sm"
                            style={{
                              backgroundColor:
                                swatch.textColor === '#FFFFFF'
                                  ? 'rgba(255,255,255,0.22)'
                                  : 'rgba(17,24,39,0.15)',
                            }}
                          >
                            {copy.lockedBadge}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleLock(index)}
                        title={isLocked ? copy.unlockTitle : copy.lockTitle}
                        aria-label={isLocked ? copy.unlockTitle : copy.lockTitle}
                        className="p-1.5 rounded-lg transition-colors"
                        style={{
                          backgroundColor:
                            swatch.textColor === '#FFFFFF'
                              ? 'rgba(255,255,255,0.16)'
                              : 'rgba(17,24,39,0.10)',
                        }}
                      >
                        {isLocked ? (
                          <Lock className="w-3.5 h-3.5" />
                        ) : (
                          <Unlock className="w-3.5 h-3.5 opacity-80" />
                        )}
                      </button>
                    </div>

                    <div className="flex items-end justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyValue(hexKey, swatch.hex)}
                        className="text-left group"
                        title={copy.copiedToast}
                      >
                        <div className="font-mono text-lg font-bold tracking-tight flex items-center gap-1.5">
                          <span>{swatch.hex}</span>
                          {copiedKey === hexKey ? (
                            <Check className="w-4 h-4" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 opacity-0 group-hover:opacity-80 transition-opacity" />
                          )}
                        </div>
                      </button>

                      {!swatch.isBase && (
                        <button
                          type="button"
                          onClick={() => handleSelectBaseHex(swatch.hex)}
                          title={copy.useAsBaseTitle}
                          className="text-[11px] font-medium px-2 py-0.5 rounded-md opacity-80 hover:opacity-100 transition-opacity"
                          style={{
                            backgroundColor:
                              swatch.textColor === '#FFFFFF'
                                ? 'rgba(255,255,255,0.16)'
                                : 'rgba(17,24,39,0.10)',
                          }}
                        >
                          {copy.useAsBaseTitle}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* HEX / RGB / HSL 快捷复制区 */}
                  <div className="p-3 flex flex-col gap-1.5 text-xs font-mono">
                    {[
                      { key: hexKey, label: 'HEX', value: swatch.hex },
                      { key: rgbKey, label: 'RGB', value: rgbStr },
                      { key: hslKey, label: 'HSL', value: hslStr },
                    ].map(row => {
                      const isCopied = copiedKey === row.key
                      return (
                        <button
                          key={row.key}
                          type="button"
                          onClick={() => handleCopyValue(row.key, row.value)}
                          className="w-full flex items-center justify-between gap-2 px-2 py-1 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-left"
                        >
                          <span className="truncate text-gray-700 dark:text-gray-300">
                            {row.value}
                          </span>
                          {isCopied ? (
                            <span className="text-green-600 dark:text-green-400 flex items-center gap-1 flex-shrink-0">
                              <Check className="w-3 h-3" />
                            </span>
                          ) : (
                            <Copy className="w-3 h-3 text-gray-400 flex-shrink-0" />
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* 导出 CSS 变量与 Tailwind 风格色板 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* CSS Variables */}
          <div className="card p-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold">{copy.cssVarsTitle}</h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadCss}
                  className="btn btn-sm btn-secondary"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{copy.downloadCssBtn}</span>
                </button>
                <CopyButton text={cssVariablesCode} />
              </div>
            </div>

            <div className="flex items-center gap-3">
              <label className="text-xs font-medium text-gray-600 dark:text-gray-400 whitespace-nowrap">
                {copy.cssPrefixLabel}
              </label>
              <input
                type="text"
                value={cssPrefix}
                onChange={e => setCssPrefix(e.target.value)}
                placeholder="palette"
                className="input-field font-mono text-xs max-w-[200px]"
              />
            </div>

            <pre className="p-4 rounded-lg bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 font-mono text-xs leading-relaxed overflow-x-auto text-gray-800 dark:text-gray-200">
              {cssVariablesCode}
            </pre>
          </div>

          {/* Tailwind Palette */}
          <div className="card p-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold">{copy.tailwindTitle}</h2>
              <CopyButton text={tailwindCode} />
            </div>

            <div className="flex items-center gap-3">
              <label className="text-xs font-medium text-gray-600 dark:text-gray-400 whitespace-nowrap">
                {copy.tailwindTokenLabel}
              </label>
              <input
                type="text"
                value={tailwindToken}
                onChange={e => setTailwindToken(e.target.value)}
                placeholder="brand"
                className="input-field font-mono text-xs max-w-[200px]"
              />
            </div>

            <pre className="p-4 rounded-lg bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 font-mono text-xs leading-relaxed overflow-x-auto text-gray-800 dark:text-gray-200">
              {tailwindCode}
            </pre>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
