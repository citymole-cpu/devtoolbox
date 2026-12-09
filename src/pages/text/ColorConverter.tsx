import { useMemo, useState } from 'react'
import {
  AlertCircle,
  BookmarkPlus,
  Check,
  Copy,
  Palette,
  Pipette,
  Shuffle,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import { copyToClipboard } from '../../lib/utils'
import {
  MAX_RECENT_COLORS,
  clampAlpha,
  clampHsl,
  clampHsv,
  clampRgb,
  clearRecentColors,
  evaluateWcagContrast,
  formatColorOutputs,
  generateRandomColor,
  getColorHarmonies,
  hexToRgba,
  hslToRgb,
  hsvToRgb,
  loadRecentColors,
  parseColorInput,
  rgbToHsl,
  rgbToHsv,
  rgbaToHex,
  saveRecentColor,
  type HslColor,
  type HsvColor,
  type RgbaColor,
} from '../../lib/colorConverter'

const INITIAL_RGBA: RgbaColor = { r: 59, g: 130, b: 246, a: 1 }

export default function ColorConverter() {
  const { language } = useI18n()

  const [rgba, setRgba] = useState<RgbaColor>(INITIAL_RGBA)
  const [hsl, setHsl] = useState<HslColor>(() =>
    rgbToHsl(INITIAL_RGBA.r, INITIAL_RGBA.g, INITIAL_RGBA.b)
  )
  const [hsv, setHsv] = useState<HsvColor>(() =>
    rgbToHsv(INITIAL_RGBA.r, INITIAL_RGBA.g, INITIAL_RGBA.b)
  )

  const [smartInput, setSmartInput] = useState('#3B82F6')
  const [smartError, setSmartError] = useState<string | null>(null)
  const [hexInput, setHexInput] = useState('#3B82F6')
  const [hexError, setHexError] = useState<string | null>(null)
  const [cssVarName, setCssVarName] = useState('--color-primary')
  const [recentColors, setRecentColors] = useState<string[]>(() => loadRecentColors())
  const [copiedSwatch, setCopiedSwatch] = useState<string | null>(null)

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        smartInputLabel: 'Quick Color Input (HEX / RGB / HSL / HSV)',
        smartInputPlaceholder: 'e.g. #3B82F6, #f06, #3B82F6CC, rgb(59, 130, 246), hsl(217, 91%, 60%), hsv(217, 76%, 96%)',
        invalidColorError: 'Invalid color format. Supports #RGB, #RRGGBB, #RRGGBBAA, rgb(), hsl(), and hsv().',
        invalidHexError: 'Invalid HEX color. Use #RGB, #RGBA, #RRGGBB, or #RRGGBBAA.',
        pickerLabel: 'Color Picker',
        randomBtn: 'Random Color',
        saveRecentBtn: 'Save to Recent',
        previewTitle: 'Color Preview',
        alphaLabel: 'Opacity (Alpha)',
        contrastTitle: 'WCAG Contrast Check',
        whiteTextSample: 'White Text (#FFFFFF)',
        blackTextSample: 'Black Text (#000000)',
        sampleHeadline: 'Aa Bb Cc Sample Text',
        normalText: 'Normal Text',
        largeText: 'Large Text',
        pass: 'Pass',
        fail: 'Fail',
        inputsTitle: 'Interactive Color Channels',
        hexSection: 'HEX (#RGB / #RRGGBB / #RRGGBBAA)',
        rgbSection: 'RGB (0–255)',
        hslSection: 'HSL (H 0–360°, S/L 0–100%)',
        hsvSection: 'HSV (H 0–360°, S/V 0–100%)',
        hueLabel: 'Hue (H)',
        saturationLabel: 'Saturation (S)',
        lightnessLabel: 'Lightness (L)',
        valueLabel: 'Value (V)',
        formatsTitle: 'Converted Color Formats',
        cssVarNameLabel: 'CSS Variable Name',
        formatLabels: {
          hex: 'HEX',
          hexAlpha: 'HEX8 (with Alpha)',
          rgb: 'RGB / RGBA',
          hsl: 'HSL / HSLA',
          hsv: 'HSV / HSVA',
          cssVar: 'CSS Variable',
        },
        harmoniesTitle: 'Color Harmonies',
        complementary: 'Complementary',
        analogous: 'Analogous',
        triadic: 'Triadic',
        clickToApply: 'Click swatch to apply',
        recentTitle: `Recent Colors (max ${MAX_RECENT_COLORS})`,
        recentEmpty: 'No saved colors yet. Click "Save to Recent" to store colors locally.',
        clearRecent: 'Clear',
        copiedToast: 'Copied',
        featureHint:
          'All conversions run locally in your browser with bidirectional HEX, RGB, HSL, HSV, and CSS variable sync, WCAG AA/AAA contrast checks, and local recent color history.',
      }
    }
    if (language === 'ja-JP') {
      return {
        smartInputLabel: 'クイックカラー入力 (HEX / RGB / HSL / HSV)',
        smartInputPlaceholder: '例: #3B82F6, #f06, #3B82F6CC, rgb(59, 130, 246), hsl(217, 91%, 60%), hsv(217, 76%, 96%)',
        invalidColorError: '無効なカラー形式です。#RGB、#RRGGBB、#RRGGBBAA、rgb()、hsl()、hsv() に対応しています。',
        invalidHexError: '無効な HEX 形式です。#RGB、#RGBA、#RRGGBB、#RRGGBBAA を入力してください。',
        pickerLabel: 'カラーピッカー',
        randomBtn: 'ランダム色',
        saveRecentBtn: '履歴に保存',
        previewTitle: 'カラープレビュー',
        alphaLabel: '不透明度 (Alpha)',
        contrastTitle: 'WCAG コントラスト判定',
        whiteTextSample: '白文字 (#FFFFFF)',
        blackTextSample: '黒文字 (#000000)',
        sampleHeadline: 'Aa あア 漢字 サンプル',
        normalText: '通常テキスト',
        largeText: '大きい文字',
        pass: '合格',
        fail: '不合格',
        inputsTitle: 'カラーチャンネル調整',
        hexSection: 'HEX (#RGB / #RRGGBB / #RRGGBBAA)',
        rgbSection: 'RGB (0–255)',
        hslSection: 'HSL (H 0–360°, S/L 0–100%)',
        hsvSection: 'HSV (H 0–360°, S/V 0–100%)',
        hueLabel: '色相 (H)',
        saturationLabel: '彩度 (S)',
        lightnessLabel: '輝度 (L)',
        valueLabel: '明度 (V)',
        formatsTitle: '変換後のフォーマット',
        cssVarNameLabel: 'CSS 変数名',
        formatLabels: {
          hex: 'HEX',
          hexAlpha: 'HEX8 (Alpha 含む)',
          rgb: 'RGB / RGBA',
          hsl: 'HSL / HSLA',
          hsv: 'HSV / HSVA',
          cssVar: 'CSS 変数',
        },
        harmoniesTitle: '配色サジェスト',
        complementary: '補色',
        analogous: '類似色',
        triadic: 'トライアド',
        clickToApply: 'クリックで適用',
        recentTitle: `最近使った色（最大 ${MAX_RECENT_COLORS} 件）`,
        recentEmpty: '保存された色はありません。「履歴に保存」をクリックするとローカルに保存されます。',
        clearRecent: 'クリア',
        copiedToast: 'コピー済み',
        featureHint:
          'すべてブラウザ内でローカル処理され、HEX・RGB・HSL・HSV・CSS 変数の双方向同期、WCAG AA/AAA コントラスト判定、ローカル履歴保存に対応しています。',
      }
    }
    return {
      smartInputLabel: '快速颜色输入（支持 HEX / RGB / HSL / HSV）',
      smartInputPlaceholder: '如 #3B82F6、#f06、#3B82F6CC、rgb(59, 130, 246)、hsl(217, 91%, 60%)、hsv(217, 76%, 96%)',
      invalidColorError: '颜色格式无效，支持 #RGB、#RRGGBB、#RRGGBBAA、rgb()、hsl()、hsv() 等格式。',
      invalidHexError: 'HEX 格式无效，请输入 #RGB、#RGBA、#RRGGBB 或 #RRGGBBAA。',
      pickerLabel: '取色器',
      randomBtn: '随机颜色',
      saveRecentBtn: '保存到最近',
      previewTitle: '颜色预览',
      alphaLabel: '透明度 (Alpha)',
      contrastTitle: 'WCAG 文字对比度判定',
      whiteTextSample: '白色文字 (#FFFFFF)',
      blackTextSample: '黑色文字 (#000000)',
      sampleHeadline: 'Aa Bb 文本对比示例',
      normalText: '正文',
      largeText: '大号字',
      pass: '通过',
      fail: '未通过',
      inputsTitle: '通道与滑杆微调',
      hexSection: 'HEX（支持 #RGB / #RRGGBB / #RRGGBBAA）',
      rgbSection: 'RGB (0–255)',
      hslSection: 'HSL (H 0–360°, S/L 0–100%)',
      hsvSection: 'HSV (H 0–360°, S/V 0–100%)',
      hueLabel: '色相 (H)',
      saturationLabel: '饱和度 (S)',
      lightnessLabel: '亮度 (L)',
      valueLabel: '明度 (V)',
      formatsTitle: '五种格式实时输出',
      cssVarNameLabel: 'CSS 变量名',
      formatLabels: {
        hex: 'HEX',
        hexAlpha: 'HEX8（含透明度）',
        rgb: 'RGB / RGBA',
        hsl: 'HSL / HSLA',
        hsv: 'HSV / HSVA',
        cssVar: 'CSS 变量',
      },
      harmoniesTitle: '相近配色建议',
      complementary: '互补色',
      analogous: '类比色',
      triadic: '三角色',
      clickToApply: '点击色块即可切换',
      recentTitle: `最近颜色列表（最多 ${MAX_RECENT_COLORS} 个）`,
      recentEmpty: '暂无保存的颜色，点击“保存到最近”即可存入本地列表。',
      clearRecent: '清空',
      copiedToast: '已复制',
      featureHint:
        '纯前端本地计算：支持 HEX、RGB、HSL、HSV、CSS 变量五种格式实时互转，自动计算黑白文字 WCAG AA/AAA 对比度、生成配色建议并持久化最近颜色。',
    }
  }, [language])

  const syncFromRgba = (next: RgbaColor, rawHexText?: string, rawSmartText?: string) => {
    const clamped: RgbaColor = {
      ...clampRgb(next),
      a: clampAlpha(next.a),
    }
    const nextHsl = rgbToHsl(clamped.r, clamped.g, clamped.b)
    const nextHsv = rgbToHsv(clamped.r, clamped.g, clamped.b)
    const formattedHex = rgbaToHex(clamped, clamped.a < 1)

    setRgba(clamped)
    setHsl(nextHsl)
    setHsv(nextHsv)
    setHexInput(rawHexText ?? formattedHex)
    setSmartInput(rawSmartText ?? formattedHex)
    setHexError(null)
    setSmartError(null)
  }

  const handleSmartInputChange = (val: string) => {
    setSmartInput(val)
    if (!val.trim()) {
      setSmartError(ui.invalidColorError)
      return
    }
    const parsed = parseColorInput(val)
    if (!parsed) {
      setSmartError(ui.invalidColorError)
      return
    }
    const nextHsl = rgbToHsl(parsed.r, parsed.g, parsed.b)
    const nextHsv = rgbToHsv(parsed.r, parsed.g, parsed.b)
    setRgba(parsed)
    setHsl(nextHsl)
    setHsv(nextHsv)
    setHexInput(rgbaToHex(parsed, parsed.a < 1))
    setHexError(null)
    setSmartError(null)
  }

  const handleHexInputChange = (val: string) => {
    setHexInput(val)
    const parsed = hexToRgba(val)
    if (!parsed) {
      setHexError(ui.invalidHexError)
      return
    }
    const nextHsl = rgbToHsl(parsed.r, parsed.g, parsed.b)
    const nextHsv = rgbToHsv(parsed.r, parsed.g, parsed.b)
    setRgba(parsed)
    setHsl(nextHsl)
    setHsv(nextHsv)
    setSmartInput(rgbaToHex(parsed, parsed.a < 1))
    setHexError(null)
    setSmartError(null)
  }

  const handleRgbChannelChange = (channel: 'r' | 'g' | 'b', rawVal: number) => {
    const next = clampRgb({
      ...rgba,
      [channel]: Number.isFinite(rawVal) ? rawVal : 0,
    })
    syncFromRgba({ ...next, a: rgba.a })
  }

  const handleAlphaChange = (rawAlpha: number) => {
    const nextAlpha = clampAlpha(Number.isFinite(rawAlpha) ? rawAlpha : 1)
    syncFromRgba({ ...rgba, a: nextAlpha })
  }

  const handleHslChannelChange = (channel: keyof HslColor, rawVal: number) => {
    const nextHsl = clampHsl({
      ...hsl,
      [channel]: Number.isFinite(rawVal) ? rawVal : 0,
    })
    const nextRgb = hslToRgb(nextHsl.h, nextHsl.s, nextHsl.l)
    const nextRgba: RgbaColor = { ...nextRgb, a: rgba.a }
    const nextHsv = rgbToHsv(nextRgb.r, nextRgb.g, nextRgb.b)
    const formattedHex = rgbaToHex(nextRgba, nextRgba.a < 1)

    setHsl(nextHsl)
    setRgba(nextRgba)
    setHsv(nextHsv)
    setHexInput(formattedHex)
    setSmartInput(formattedHex)
    setHexError(null)
    setSmartError(null)
  }

  const handleHsvChannelChange = (channel: keyof HsvColor, rawVal: number) => {
    const nextHsv = clampHsv({
      ...hsv,
      [channel]: Number.isFinite(rawVal) ? rawVal : 0,
    })
    const nextRgb = hsvToRgb(nextHsv.h, nextHsv.s, nextHsv.v)
    const nextRgba: RgbaColor = { ...nextRgb, a: rgba.a }
    const nextHsl = rgbToHsl(nextRgb.r, nextRgb.g, nextRgb.b)
    const formattedHex = rgbaToHex(nextRgba, nextRgba.a < 1)

    setHsv(nextHsv)
    setRgba(nextRgba)
    setHsl(nextHsl)
    setHexInput(formattedHex)
    setSmartInput(formattedHex)
    setHexError(null)
    setSmartError(null)
  }

  const handleRandomColor = () => {
    syncFromRgba(generateRandomColor())
  }

  const handleSaveRecent = () => {
    const hexToStore = rgbaToHex(rgba, rgba.a < 1)
    setRecentColors(prev => saveRecentColor(hexToStore, prev))
  }

  const handleClearRecent = () => {
    setRecentColors(clearRecentColors())
  }

  const handleSelectColorHex = (hex: string) => {
    const parsed = hexToRgba(hex)
    if (parsed) {
      syncFromRgba(parsed)
    }
  }

  const handleCopySwatch = async (hex: string) => {
    const ok = await copyToClipboard(hex)
    if (ok) {
      setCopiedSwatch(hex)
      setTimeout(() => setCopiedSwatch(prev => (prev === hex ? null : prev)), 1500)
    }
  }

  const formats = useMemo(
    () => formatColorOutputs(rgba, hsl, hsv, cssVarName),
    [rgba, hsl, hsv, cssVarName]
  )

  const contrastWhite = useMemo(
    () => evaluateWcagContrast(rgba, { r: 255, g: 255, b: 255 }),
    [rgba]
  )
  const contrastBlack = useMemo(
    () => evaluateWcagContrast(rgba, { r: 0, g: 0, b: 0 }),
    [rgba]
  )

  const harmonies = useMemo(() => getColorHarmonies(rgba, hsl), [rgba, hsl])

  const previewCssColor = formats.rgba
  const pickerHex = formats.hex

  return (
    <ToolPage>
      <div className="flex flex-col gap-6">
        {/* Top Toolbar: Smart Input + Picker + Random + Save */}
        <div className="card p-4 sm:p-5 flex flex-col gap-3">
          <label htmlFor="smart-color-input" className="label">
            {ui.smartInputLabel}
          </label>
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
            <div className="flex items-center gap-2.5 flex-1">
              <div className="relative flex-shrink-0">
                <input
                  type="color"
                  aria-label={ui.pickerLabel}
                  title={ui.pickerLabel}
                  value={pickerHex}
                  onChange={e => syncFromRgba({ ...(hexToRgba(e.target.value) ?? rgba), a: rgba.a })}
                  className="w-11 h-10 rounded-lg cursor-pointer border bg-transparent p-0.5"
                />
              </div>
              <input
                id="smart-color-input"
                type="text"
                value={smartInput}
                onChange={e => handleSmartInputChange(e.target.value)}
                placeholder={ui.smartInputPlaceholder}
                className="input-field font-mono flex-1"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleRandomColor}
                className="btn-secondary btn-sm whitespace-nowrap"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>{ui.randomBtn}</span>
              </button>
              <button
                type="button"
                onClick={handleSaveRecent}
                className="btn-primary btn-sm whitespace-nowrap"
              >
                <BookmarkPlus className="w-3.5 h-3.5" />
                <span>{ui.saveRecentBtn}</span>
              </button>
            </div>
          </div>

          {smartError && (
            <p className="error-text mt-0" role="alert">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{smartError}</span>
            </p>
          )}
        </div>

        {/* Main Grid: Left Preview & Contrast, Right Channel Inputs & Format Outputs */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Preview + WCAG Contrast + Harmonies */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            {/* Large Color Preview */}
            <div className="card p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-2">
                  <Pipette className="w-4 h-4 text-brand-500" />
                  <span>{ui.previewTitle}</span>
                </h2>
                <span className="font-mono text-xs text-gray-500 dark:text-gray-400">
                  {rgba.a < 1 ? formats.hexAlpha : formats.hex}
                </span>
              </div>

              {/* Checkerboard wrapper to visualize alpha */}
              <div
                className="w-full h-44 rounded-xl border overflow-hidden relative"
                style={{
                  backgroundImage:
                    'linear-gradient(45deg, #e5e7eb 25%, transparent 25%), linear-gradient(-45deg, #e5e7eb 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e5e7eb 75%), linear-gradient(-45deg, transparent 75%, #e5e7eb 75%)',
                  backgroundSize: '16px 16px',
                  backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
                }}
              >
                <div
                  className="w-full h-full flex flex-col justify-between p-4 transition-colors duration-150"
                  style={{ backgroundColor: previewCssColor }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-1 rounded-md text-xs font-mono bg-white/85 text-gray-900 shadow-sm">
                      {formats.hex}
                    </span>
                    <span className="px-2.5 py-1 rounded-md text-xs font-mono bg-black/60 text-white shadow-sm">
                      {formats.rgba}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-base font-semibold text-white drop-shadow-sm">
                      {ui.sampleHeadline}
                    </span>
                    <span className="text-base font-semibold text-black">
                      {ui.sampleHeadline}
                    </span>
                  </div>
                </div>
              </div>

              {/* Alpha Slider */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-400">
                  <span>{ui.alphaLabel}</span>
                  <span className="font-mono">{Math.round(rgba.a * 100)}% ({rgba.a})</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={rgba.a}
                  onChange={e => handleAlphaChange(Number(e.target.value))}
                  className="w-full accent-brand-600 cursor-pointer"
                />
              </div>

              {/* WCAG Contrast */}
              <div className="pt-2 border-t flex flex-col gap-3">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                  {ui.contrastTitle}
                </h3>

                {[
                  {
                    label: ui.whiteTextSample,
                    textColor: '#FFFFFF',
                    result: contrastWhite,
                  },
                  {
                    label: ui.blackTextSample,
                    textColor: '#000000',
                    result: contrastBlack,
                  },
                ].map(item => (
                  <div
                    key={item.label}
                    className="rounded-lg border p-3 bg-gray-50/70 dark:bg-gray-800/40 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-6 h-6 rounded border flex items-center justify-center text-xs font-bold flex-shrink-0"
                          style={{ backgroundColor: previewCssColor, color: item.textColor }}
                        >
                          A
                        </span>
                        <span className="text-xs font-medium truncate">{item.label}</span>
                      </div>
                      <span className="font-mono text-sm font-semibold">
                        {item.result.ratio.toFixed(2)}:1
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                      <ContrastBadge
                        label={`${ui.normalText} AA`}
                        passed={item.result.aaNormal}
                        passText={ui.pass}
                        failText={ui.fail}
                      />
                      <ContrastBadge
                        label={`${ui.normalText} AAA`}
                        passed={item.result.aaaNormal}
                        passText={ui.pass}
                        failText={ui.fail}
                      />
                      <ContrastBadge
                        label={`${ui.largeText} AA`}
                        passed={item.result.aaLarge}
                        passText={ui.pass}
                        failText={ui.fail}
                      />
                      <ContrastBadge
                        label={`${ui.largeText} AAA`}
                        passed={item.result.aaaLarge}
                        passText={ui.pass}
                        failText={ui.fail}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Color Harmonies */}
            <div className="card p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-brand-500" />
                  <span>{ui.harmoniesTitle}</span>
                </h2>
                <span className="text-xs text-gray-400">{ui.clickToApply}</span>
              </div>

              {(
                [
                  { label: ui.complementary, colors: harmonies.complementary },
                  { label: ui.analogous, colors: harmonies.analogous },
                  { label: ui.triadic, colors: harmonies.triadic },
                ] as const
              ).map(group => (
                <div key={group.label} className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {group.label}
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {group.colors.map((hex, idx) => (
                      <div
                        key={`${group.label}-${idx}-${hex}`}
                        className="rounded-lg border overflow-hidden bg-white dark:bg-gray-900"
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectColorHex(hex)}
                          className="w-full h-10 block transition-opacity hover:opacity-90"
                          style={{ backgroundColor: hex }}
                          title={hex}
                        />
                        <div className="px-2 py-1 flex items-center justify-between gap-1">
                          <button
                            type="button"
                            onClick={() => handleSelectColorHex(hex)}
                            className="font-mono text-[11px] text-gray-700 dark:text-gray-300 truncate hover:text-brand-600 dark:hover:text-brand-400"
                          >
                            {hex}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopySwatch(hex)}
                            className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 flex-shrink-0"
                            title={hex}
                          >
                            {copiedSwatch === hex ? (
                              <Check className="w-3 h-3 text-green-500" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Channel Inputs + Format Outputs + Recent Colors */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            {/* Channel Inputs */}
            <div className="card p-5 flex flex-col gap-5">
              <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-2">
                <Palette className="w-4 h-4 text-brand-500" />
                <span>{ui.inputsTitle}</span>
              </h2>

              {/* HEX Input */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="hex-channel-input" className="label mb-0">
                    {ui.hexSection}
                  </label>
                  <CopyButton text={rgba.a < 1 ? formats.hexAlpha : formats.hex} />
                </div>
                <input
                  id="hex-channel-input"
                  type="text"
                  value={hexInput}
                  onChange={e => handleHexInputChange(e.target.value)}
                  placeholder="#3B82F6"
                  className="input-field font-mono"
                />
                {hexError && (
                  <p className="error-text mt-1.5" role="alert">
                    <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>{hexError}</span>
                  </p>
                )}
              </div>

              {/* RGB Inputs */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="label mb-0">{ui.rgbSection}</span>
                  <CopyButton text={rgba.a < 1 ? formats.rgba : formats.rgb} />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(
                    [
                      { key: 'r', label: 'R', value: rgba.r },
                      { key: 'g', label: 'G', value: rgba.g },
                      { key: 'b', label: 'B', value: rgba.b },
                    ] as const
                  ).map(ch => (
                    <div
                      key={ch.key}
                      className="rounded-lg border p-2.5 bg-gray-50/70 dark:bg-gray-800/40 flex flex-col gap-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-mono font-semibold text-gray-500">
                          {ch.label}
                        </span>
                        <input
                          type="number"
                          min={0}
                          max={255}
                          value={ch.value}
                          onChange={e => handleRgbChannelChange(ch.key, Number(e.target.value))}
                          className="w-16 px-2 py-1 rounded border bg-white dark:bg-gray-900 font-mono text-xs text-right"
                        />
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={255}
                        value={ch.value}
                        onChange={e => handleRgbChannelChange(ch.key, Number(e.target.value))}
                        className="w-full accent-brand-600 cursor-pointer"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* HSL Sliders + Numeric Inputs */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="label mb-0">{ui.hslSection}</span>
                  <CopyButton text={rgba.a < 1 ? formats.hsla : formats.hsl} />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(
                    [
                      { key: 'h', label: ui.hueLabel, max: 360, unit: '°', value: hsl.h },
                      { key: 's', label: ui.saturationLabel, max: 100, unit: '%', value: hsl.s },
                      { key: 'l', label: ui.lightnessLabel, max: 100, unit: '%', value: hsl.l },
                    ] as const
                  ).map(ch => (
                    <div
                      key={ch.key}
                      className="rounded-lg border p-2.5 bg-gray-50/70 dark:bg-gray-800/40 flex flex-col gap-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-gray-600 dark:text-gray-400 truncate">
                          {ch.label}
                        </span>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={0}
                            max={ch.max}
                            value={ch.value}
                            onChange={e => handleHslChannelChange(ch.key, Number(e.target.value))}
                            className="w-14 px-1.5 py-1 rounded border bg-white dark:bg-gray-900 font-mono text-xs text-right"
                          />
                          <span className="text-xs text-gray-400 font-mono">{ch.unit}</span>
                        </div>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={ch.max}
                        value={ch.value}
                        onChange={e => handleHslChannelChange(ch.key, Number(e.target.value))}
                        className="w-full accent-brand-600 cursor-pointer"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* HSV Sliders + Numeric Inputs */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="label mb-0">{ui.hsvSection}</span>
                  <CopyButton text={rgba.a < 1 ? formats.hsva : formats.hsv} />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(
                    [
                      { key: 'h', label: ui.hueLabel, max: 360, unit: '°', value: hsv.h },
                      { key: 's', label: ui.saturationLabel, max: 100, unit: '%', value: hsv.s },
                      { key: 'v', label: ui.valueLabel, max: 100, unit: '%', value: hsv.v },
                    ] as const
                  ).map(ch => (
                    <div
                      key={ch.key}
                      className="rounded-lg border p-2.5 bg-gray-50/70 dark:bg-gray-800/40 flex flex-col gap-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-gray-600 dark:text-gray-400 truncate">
                          {ch.label}
                        </span>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={0}
                            max={ch.max}
                            value={ch.value}
                            onChange={e => handleHsvChannelChange(ch.key, Number(e.target.value))}
                            className="w-14 px-1.5 py-1 rounded border bg-white dark:bg-gray-900 font-mono text-xs text-right"
                          />
                          <span className="text-xs text-gray-400 font-mono">{ch.unit}</span>
                        </div>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={ch.max}
                        value={ch.value}
                        onChange={e => handleHsvChannelChange(ch.key, Number(e.target.value))}
                        className="w-full accent-brand-600 cursor-pointer"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Five Output Formats Card */}
            <div className="card p-5 flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  {ui.formatsTitle}
                </h2>
                <div className="flex items-center gap-2">
                  <label htmlFor="css-var-name" className="text-xs text-gray-500 whitespace-nowrap">
                    {ui.cssVarNameLabel}:
                  </label>
                  <input
                    id="css-var-name"
                    type="text"
                    value={cssVarName}
                    onChange={e => setCssVarName(e.target.value)}
                    className="px-2 py-1 rounded border bg-white dark:bg-gray-900 font-mono text-xs w-36"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  { label: ui.formatLabels.hex, value: formats.hex },
                  { label: ui.formatLabels.hexAlpha, value: formats.hexAlpha },
                  {
                    label: ui.formatLabels.rgb,
                    value: rgba.a < 1 ? formats.rgba : formats.rgb,
                  },
                  {
                    label: ui.formatLabels.hsl,
                    value: rgba.a < 1 ? formats.hsla : formats.hsl,
                  },
                  {
                    label: ui.formatLabels.hsv,
                    value: rgba.a < 1 ? formats.hsva : formats.hsv,
                  },
                  { label: ui.formatLabels.cssVar, value: formats.cssVar },
                ].map(row => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 bg-gray-50/70 dark:bg-gray-800/40"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] text-gray-500 dark:text-gray-400">
                        {row.label}
                      </div>
                      <div className="font-mono text-xs sm:text-sm font-medium truncate">
                        {row.value}
                      </div>
                    </div>
                    <CopyButton text={row.value} />
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Colors (localStorage, max 8) */}
            <div className="card p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  {ui.recentTitle}
                </h2>
                {recentColors.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearRecent}
                    className="btn-ghost btn-sm text-gray-500 hover:text-red-500"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{ui.clearRecent}</span>
                  </button>
                )}
              </div>

              {recentColors.length === 0 ? (
                <p className="text-xs text-gray-500 dark:text-gray-400">{ui.recentEmpty}</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {recentColors.map(hex => (
                    <div
                      key={hex}
                      className="rounded-lg border overflow-hidden bg-white dark:bg-gray-900 flex flex-col"
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectColorHex(hex)}
                        className="w-full h-9 block transition-opacity hover:opacity-90"
                        style={{ backgroundColor: hex }}
                        title={hex}
                      />
                      <div className="px-2 py-1 flex items-center justify-between gap-1">
                        <button
                          type="button"
                          onClick={() => handleSelectColorHex(hex)}
                          className="font-mono text-[11px] truncate hover:text-brand-600 dark:hover:text-brand-400"
                        >
                          {hex}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopySwatch(hex)}
                          className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 flex-shrink-0"
                          title={hex}
                        >
                          {copiedSwatch === hex ? (
                            <Check className="w-3 h-3 text-green-500" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <p className="text-xs text-gray-500 dark:text-gray-400">{ui.featureHint}</p>
      </div>
    </ToolPage>
  )
}

function ContrastBadge({
  label,
  passed,
  passText,
  failText,
}: {
  label: string
  passed: boolean
  passText: string
  failText: string
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-medium ${
        passed
          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
          : 'bg-gray-200 text-gray-600 dark:bg-gray-700/70 dark:text-gray-400'
      }`}
    >
      <span>{label}</span>
      <span>{passed ? passText : failText}</span>
    </span>
  )
}
