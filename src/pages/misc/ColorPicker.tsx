import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  clamp,
  evaluateColorContrast,
  formatColorFormats,
  generatePalettes,
  generateRandomHsv,
  MATERIAL_PALETTE,
  parseColorString,
  rgbToHsv,
  TAILWIND_PALETTE,
  type ColorInputError,
  type HsvColor,
  type PaletteMode,
} from '../../lib/colorPicker'
import { copyToClipboard } from '../../lib/utils'
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Eye,
  Palette,
  Pipette,
  Shuffle,
  Sparkles,
  XCircle,
} from 'lucide-react'

const CHECKERBOARD_STYLE: React.CSSProperties = {
  backgroundImage:
    'linear-gradient(45deg, #d1d5db 25%, transparent 25%), linear-gradient(-45deg, #d1d5db 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #d1d5db 75%), linear-gradient(-45deg, transparent 75%, #d1d5db 75%)',
  backgroundSize: '12px 12px',
  backgroundPosition: '0 0, 0 6px, 6px -6px, -6px 0px',
}

interface EyeDropperResult {
  sRGBHex: string
}

interface EyeDropperConstructor {
  new (): {
    open: () => Promise<EyeDropperResult>
  }
}

export default function ColorPicker() {
  const { language } = useI18n()

  const [hsv, setHsv] = useState<HsvColor>(() => rgbToHsv({ r: 59, g: 130, b: 246 }))
  const [alpha, setAlpha] = useState<number>(1)

  const formats = useMemo(() => formatColorFormats(hsv, alpha), [hsv, alpha])

  const [parseInput, setParseInput] = useState('#3B82F6')
  const [parseError, setParseError] = useState<ColorInputError | null>(null)

  const [hexDraft, setHexDraft] = useState(formats.hex)
  const [rgbDraft, setRgbDraft] = useState(formats.rgbString)
  const [hslDraft, setHslDraft] = useState(formats.hslString)
  const [hsvDraft, setHsvDraft] = useState(formats.hsvString)
  const [activeField, setActiveField] = useState<'hex' | 'rgb' | 'hsl' | 'hsv' | null>(null)
  const [fieldError, setFieldError] = useState<Partial<Record<'hex' | 'rgb' | 'hsl' | 'hsv', ColorInputError>>>({})

  const [swatchTab, setSwatchTab] = useState<'tailwind' | 'material'>('tailwind')
  const [copiedSwatchHex, setCopiedSwatchHex] = useState<string | null>(null)

  const svPanelRef = useRef<HTMLDivElement>(null)
  const hueBarRef = useRef<HTMLDivElement>(null)
  const alphaBarRef = useRef<HTMLDivElement>(null)

  const supportsEyeDropper =
    typeof window !== 'undefined' &&
    'EyeDropper' in window &&
    typeof (window as unknown as { EyeDropper?: EyeDropperConstructor }).EyeDropper === 'function'

  // Sync format drafts whenever color changes externally (sliders, swatches, random, paste)
  useEffect(() => {
    const activeHex = alpha < 1 ? formats.hexAlpha : formats.hex
    const activeRgb = alpha < 1 ? formats.rgbaString : formats.rgbString
    const activeHsl = alpha < 1 ? formats.hslaString : formats.hslString
    const activeHsv = alpha < 1 ? formats.hsvaString : formats.hsvString

    if (activeField !== 'hex') setHexDraft(activeHex)
    if (activeField !== 'rgb') setRgbDraft(activeRgb)
    if (activeField !== 'hsl') setHslDraft(activeHsl)
    if (activeField !== 'hsv') setHsvDraft(activeHsv)
  }, [formats, alpha, activeField])

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        pickerTitle: 'Visual Color Picker',
        hueLabel: 'Hue',
        alphaLabel: 'Opacity',
        randomBtn: 'Random Color',
        eyedropperBtn: 'Eyedropper',
        pasteBtn: 'Paste',
        parseLabel: 'Parse / Paste Color Value',
        parsePlaceholder: 'Supports #RGB, #RRGGBB, #RRGGBBAA, rgb(), hsl(), hsv()',
        applyBtn: 'Apply',
        formatsTitle: 'Color Formats (Live Bidirectional Conversion)',
        hexLabel: 'HEX',
        rgbLabel: 'RGB',
        hslLabel: 'HSL',
        hsvLabel: 'HSV',
        copy: 'Copy',
        palettesTitle: 'Color Harmonies & Palettes',
        copyGroup: 'Copy Palette',
        swatchHint: 'Click swatch to pick · hover icon to copy',
        referenceTitle: 'Reference Swatches',
        tailwindTab: 'Tailwind CSS',
        materialTab: 'Material Design',
        previewContrastTitle: 'Text Preview & WCAG 2.1 Contrast',
        lightBgTitle: 'On White Background (#FFFFFF)',
        darkBgTitle: 'On Black Background (#000000)',
        sampleHeading: 'The quick brown fox jumps over the lazy dog',
        sampleBody: 'Sample body copy at 16px to inspect visual readability and contrast against standard backgrounds.',
        contrastRatio: 'Contrast Ratio',
        pass: 'Pass',
        fail: 'Fail',
        aaNormal: 'AA Normal (≥4.5:1)',
        aaLarge: 'AA Large (≥3.0:1)',
        aaaNormal: 'AAA Normal (≥7.0:1)',
        aaaLarge: 'AAA Large (≥4.5:1)',
        alphaNote: 'Alpha < 100%: contrast is evaluated after compositing over the target background.',
        levelLabels: {
          AAA: 'Excellent (AAA)',
          AA: 'Good (AA)',
          'AA-Large': 'Large Text Only (AA)',
          Fail: 'Insufficient Contrast',
        },
        paletteModes: {
          monochromatic: {
            title: 'Monochromatic',
            desc: 'Lightness variations of the same hue for cohesive hierarchy',
          },
          analogous: {
            title: 'Analogous',
            desc: 'Adjacent hues (±15° / ±30°) for natural, harmonious schemes',
          },
          complementary: {
            title: 'Complementary',
            desc: 'Opposite hue (+180°) for high-impact focal contrast',
          },
          triadic: {
            title: 'Triadic',
            desc: 'Three evenly spaced hues (0°, +120°, +240°) for balanced vibrancy',
          },
          'split-complementary': {
            title: 'Split-Complementary',
            desc: 'Base hue paired with ±30° neighbors of its complement (+150°, +210°)',
          },
        } as Record<PaletteMode, { title: string; desc: string }>,
        errors: {
          empty: 'Please enter a color value.',
          invalid: 'Invalid color format. Try #3B82F6, #FFF, rgb(59, 130, 246), or hsl(217, 91%, 60%).',
          out_of_range: 'Color channel out of range (RGB: 0–255, H: 0–360, S/L/V: 0–100%, Alpha: 0–1).',
        } as Record<ColorInputError, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        pickerTitle: 'ビジュアルカラーピッカー',
        hueLabel: '色相 (Hue)',
        alphaLabel: '不透明度 (Alpha)',
        randomBtn: 'ランダム配色',
        eyedropperBtn: 'スポイト',
        pasteBtn: '貼り付け',
        parseLabel: 'カラーコード解析・貼り付け',
        parsePlaceholder: '#RGB / #RRGGBB / #RRGGBBAA / rgb() / hsl() / hsv() に対応',
        applyBtn: '適用',
        formatsTitle: 'カラー形式（双方向リアルタイム変換）',
        hexLabel: 'HEX',
        rgbLabel: 'RGB',
        hslLabel: 'HSL',
        hsvLabel: 'HSV',
        copy: 'コピー',
        palettesTitle: '配色パレット生成',
        copyGroup: '一括コピー',
        swatchHint: 'クリックで色を選択・アイコンで個別コピー',
        referenceTitle: '定番カラーパレット',
        tailwindTab: 'Tailwind CSS',
        materialTab: 'Material Design',
        previewContrastTitle: 'テキストプレビュー & WCAG 2.1 コントラスト',
        lightBgTitle: '白背景 (#FFFFFF)',
        darkBgTitle: '黒背景 (#000000)',
        sampleHeading: '美しい配色の見出しサンプル AaBbCc 123',
        sampleBody: '16px の本文サンプルです。白背景および黒背景での視認性とアクセシビリティ基準を確認できます。',
        contrastRatio: 'コントラスト比',
        pass: '合格',
        fail: '不合格',
        aaNormal: 'AA 通常 (≥4.5:1)',
        aaLarge: 'AA 大きい文字 (≥3.0:1)',
        aaaNormal: 'AAA 通常 (≥7.0:1)',
        aaaLarge: 'AAA 大きい文字 (≥4.5:1)',
        alphaNote: '不透明度 100% 未満のため、対象背景と合成後の色でコントラストを算出しています。',
        levelLabels: {
          AAA: '非常に良好（AAA）',
          AA: '良好（AA）',
          'AA-Large': '大きい文字のみ適合（AA）',
          Fail: 'コントラスト不足',
        },
        paletteModes: {
          monochromatic: {
            title: 'モノクロマティック（単色）',
            desc: '同一色相で明度を段階変化させた統一感のある配色',
          },
          analogous: {
            title: '類似色（アナログ）',
            desc: '隣接する色相（±15° / ±30°）で自然に調和する配色',
          },
          complementary: {
            title: '補色（コンプリメンタリー）',
            desc: '正反対の色相（+180°）で強い対比を作る配色',
          },
          triadic: {
            title: 'トライアド（3色配色）',
            desc: '色相環を 120° 間隔で 3 分割したバランスの良い配色',
          },
          'split-complementary': {
            title: 'スプリットコンプリメンタリー',
            desc: '補色の両隣（+150° / +210°）を組み合わせた洗練された配色',
          },
        } as Record<PaletteMode, { title: string; desc: string }>,
        errors: {
          empty: 'カラーコードを入力してください。',
          invalid: '形式が不正です。#3B82F6、#FFF、rgb(59, 130, 246)、hsl(217, 91%, 60%) などを入力してください。',
          out_of_range: '値の範囲が不正です（RGB: 0–255、H: 0–360、S/L/V: 0–100%、Alpha: 0–1）。',
        } as Record<ColorInputError, string>,
      }
    }

    return {
      pickerTitle: '可视化取色器',
      hueLabel: '色相 (Hue)',
      alphaLabel: '透明度 (Alpha)',
      randomBtn: '随机配色',
      eyedropperBtn: '屏幕吸色',
      pasteBtn: '粘贴并解析',
      parseLabel: '色值解析 / 粘贴色值',
      parsePlaceholder: '支持 #RGB、#RRGGBB、#RRGGBBAA、rgb()、hsl()、hsv()',
      applyBtn: '应用',
      formatsTitle: '颜色格式实时互转',
      hexLabel: 'HEX',
      rgbLabel: 'RGB',
      hslLabel: 'HSL',
      hsvLabel: 'HSV',
      copy: '复制',
      palettesTitle: '智能调色板生成',
      copyGroup: '复制整组',
      swatchHint: '点击色块设为当前色 · 点击右下角图标复制色值',
      referenceTitle: '常用参考色板',
      tailwindTab: 'Tailwind CSS',
      materialTab: 'Material Design',
      previewContrastTitle: '浅色/深色背景文字预览与 WCAG 2.1 对比度',
      lightBgTitle: '浅色 / 白色背景 (#FFFFFF)',
      darkBgTitle: '深色 / 黑色背景 (#000000)',
      sampleHeading: '清晰优雅的界面文字效果 AaBbCc 123',
      sampleBody: '这是一段 16px 常规正文字号的文字预览，用于直观检查当前颜色在白底与黑底上的可读性与无障碍对比度评级。',
      contrastRatio: 'WCAG 对比度',
      pass: '通过',
      fail: '未通过',
      aaNormal: 'AA 正常文本 (≥4.5:1)',
      aaLarge: 'AA 大文本 (≥3.0:1)',
      aaaNormal: 'AAA 正常文本 (≥7.0:1)',
      aaaLarge: 'AAA 大文本 (≥4.5:1)',
      alphaNote: '当前透明度小于 100%，已按叠加到目标背景后的实际视觉颜色计算对比度。',
      levelLabels: {
        AAA: '极佳（AAA）',
        AA: '良好（AA）',
        'AA-Large': '仅大文本通过（AA）',
        Fail: '对比度不足',
      },
      paletteModes: {
        monochromatic: {
          title: '单色（Monochromatic）',
          desc: '同一色相下不同明度梯度，适合层次统一的界面配色',
        },
        analogous: {
          title: '类比色（Analogous）',
          desc: '色相环相邻角度（±15° / ±30°），过渡自然和谐',
        },
        complementary: {
          title: '互补色（Complementary）',
          desc: '色相环正对角度（+180°），形成强烈视觉焦点对比',
        },
        triadic: {
          title: '三色（Triadic）',
          desc: '色相环等距 120° 分布（0° / +120° / +240°），饱满且均衡',
        },
        'split-complementary': {
          title: '分裂互补（Split-Complementary）',
          desc: '主色搭配互补色两侧邻近色（+150° / +210°），对比鲜明又柔和',
        },
      } as Record<PaletteMode, { title: string; desc: string }>,
      errors: {
        empty: '请输入颜色值。',
        invalid: '色值格式无效，支持 #3B82F6、#FFF、rgb(59, 130, 246)、hsl(217, 91%, 60%) 等格式。',
        out_of_range: '颜色分量超出有效范围（RGB: 0–255，H: 0–360，S/L/V: 0–100%，Alpha: 0–1）。',
      } as Record<ColorInputError, string>,
    }
  }, [language])

  const applyParsedColor = useCallback((raw: string, source: 'parse' | 'hex' | 'rgb' | 'hsl' | 'hsv') => {
    const res = parseColorString(raw)
    if (!res.ok) {
      const err = 'error' in res ? res.error : 'invalid'
      if (source === 'parse') {
        setParseError(err)
      } else {
        setFieldError(prev => ({ ...prev, [source]: err }))
      }
      return false
    }
    setHsv(res.hsv)
    setAlpha(res.rgba.a)
    setParseError(null)
    setFieldError({})
    const nextFormats = formatColorFormats(res.hsv, res.rgba.a)
    setParseInput(res.rgba.a < 1 ? nextFormats.hexAlpha : nextFormats.hex)
    return true
  }, [])

  const handleApplyParseInput = () => {
    applyParsedColor(parseInput, 'parse')
  }

  const handlePasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText()
      setParseInput(text)
      applyParsedColor(text, 'parse')
    } catch {
      // Fallback: focus input or leave existing error untouched if clipboard permission denied
      setParseError(parseInput.trim() ? null : 'empty')
    }
  }

  const handleRandomColor = () => {
    const nextHsv = generateRandomHsv()
    setHsv(nextHsv)
    setAlpha(1)
    setParseError(null)
    setFieldError({})
    const nextFormats = formatColorFormats(nextHsv, 1)
    setParseInput(nextFormats.hex)
  }

  const handleEyeDropper = async () => {
    if (!supportsEyeDropper) return
    try {
      const EyeDropperCtor = (window as unknown as { EyeDropper: EyeDropperConstructor }).EyeDropper
      const dropper = new EyeDropperCtor()
      const result = await dropper.open()
      if (result?.sRGBHex) {
        setParseInput(result.sRGBHex)
        applyParsedColor(result.sRGBHex, 'parse')
      }
    } catch {
      // User cancelled eyedropper
    }
  }

  const handleSelectSwatchHex = (hex: string) => {
    setParseInput(hex)
    applyParsedColor(hex, 'parse')
  }

  const handleCopySwatch = async (hex: string) => {
    const ok = await copyToClipboard(hex)
    if (ok) {
      setCopiedSwatchHex(hex)
      setTimeout(() => setCopiedSwatchHex(prev => (prev === hex ? null : prev)), 1500)
    }
  }

  // Pointer drag handlers for 2D SV panel
  const updateSvFromPointer = useCallback((clientX: number, clientY: number) => {
    const el = svPanelRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return
    const s = Math.round(clamp(((clientX - rect.left) / rect.width) * 100, 0, 100))
    const v = Math.round(clamp((1 - (clientY - rect.top) / rect.height) * 100, 0, 100))
    setHsv(prev => {
      const next = { ...prev, s, v }
      setParseInput(formatColorFormats(next, alpha).hex)
      return next
    })
    setParseError(null)
    setFieldError({})
  }, [alpha])

  const handleSvPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    updateSvFromPointer(e.clientX, e.clientY)
  }

  const handleSvPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.buttons !== 1 && e.pointerType === 'mouse') return
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    updateSvFromPointer(e.clientX, e.clientY)
  }

  const handleSvKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 10 : 1
    let ds = 0
    let dv = 0
    if (e.key === 'ArrowLeft') ds = -step
    else if (e.key === 'ArrowRight') ds = step
    else if (e.key === 'ArrowUp') dv = step
    else if (e.key === 'ArrowDown') dv = -step
    else return

    e.preventDefault()
    setHsv(prev => {
      const next = {
        ...prev,
        s: clamp(prev.s + ds, 0, 100),
        v: clamp(prev.v + dv, 0, 100),
      }
      setParseInput(formatColorFormats(next, alpha).hex)
      return next
    })
  }

  // Pointer drag handlers for Hue bar
  const updateHueFromPointer = useCallback((clientX: number) => {
    const el = hueBarRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    if (rect.width <= 0) return
    const h = Math.round(clamp(((clientX - rect.left) / rect.width) * 360, 0, 360)) % 360
    setHsv(prev => {
      const next = { ...prev, h }
      setParseInput(formatColorFormats(next, alpha).hex)
      return next
    })
    setParseError(null)
    setFieldError({})
  }, [alpha])

  // Pointer drag handlers for Alpha bar
  const updateAlphaFromPointer = useCallback((clientX: number) => {
    const el = alphaBarRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    if (rect.width <= 0) return
    const nextAlpha = Math.round(clamp((clientX - rect.left) / rect.width, 0, 1) * 100) / 100
    setAlpha(nextAlpha)
    setParseError(null)
    setFieldError({})
  }, [])

  const palettes = useMemo(() => generatePalettes(formats.hsl), [formats.hsl])
  const contrast = useMemo(() => evaluateColorContrast(formats.rgba), [formats.rgba])
  const referenceSwatches = swatchTab === 'tailwind' ? TAILWIND_PALETTE : MATERIAL_PALETTE

  const getLevelBadgeClass = (level: 'AAA' | 'AA' | 'AA-Large' | 'Fail') => {
    switch (level) {
      case 'AAA':
        return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
      case 'AA':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-800'
      case 'AA-Large':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800'
      default:
        return 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300 border-red-200 dark:border-red-800'
    }
  }

  return (
    <ToolPage>
      <div className="flex flex-col gap-6">
        {/* Top Section: Visual Picker + Format Converters */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Interactive Picker & Parse Bar */}
          <div className="card p-5 lg:col-span-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                <Palette className="w-4 h-4 text-brand-500" />
                <span>{ui.pickerTitle}</span>
              </div>
              <div className="flex items-center gap-2">
                {supportsEyeDropper && (
                  <button
                    type="button"
                    onClick={handleEyeDropper}
                    className="btn-secondary btn-sm inline-flex items-center gap-1.5"
                  >
                    <Pipette className="w-3.5 h-3.5" />
                    <span>{ui.eyedropperBtn}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleRandomColor}
                  className="btn-secondary btn-sm inline-flex items-center gap-1.5"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>{ui.randomBtn}</span>
                </button>
              </div>
            </div>

            {/* 2D Saturation / Value Panel */}
            <div
              ref={svPanelRef}
              role="slider"
              tabIndex={0}
              aria-label="Saturation and Brightness"
              aria-valuetext={`Saturation ${Math.round(hsv.s)}%, Brightness ${Math.round(hsv.v)}%`}
              onPointerDown={handleSvPointerDown}
              onPointerMove={handleSvPointerMove}
              onKeyDown={handleSvKeyDown}
              className="relative w-full h-56 sm:h-64 rounded-xl overflow-hidden cursor-crosshair select-none touch-none border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
              style={{ backgroundColor: `hsl(${hsv.h}, 100%, 50%)` }}
            >
              <div
                className="absolute inset-0"
                style={{ background: 'linear-gradient(to right, #ffffff, rgba(255,255,255,0))' }}
              />
              <div
                className="absolute inset-0"
                style={{ background: 'linear-gradient(to top, #000000, rgba(0,0,0,0))' }}
              />
              {/* Thumb */}
              <div
                className="absolute w-4 h-4 -ml-2 -mt-2 rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgba(0,0,0,0.45)] pointer-events-none"
                style={{
                  left: `${hsv.s}%`,
                  top: `${100 - hsv.v}%`,
                  backgroundColor: formats.hex,
                }}
              />
            </div>

            {/* Preview + Sliders */}
            <div className="flex items-center gap-4">
              {/* Checkerboard-backed Preview Swatch */}
              <div
                className="relative w-14 h-14 rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 flex-shrink-0 shadow-inner"
                style={CHECKERBOARD_STYLE}
              >
                <div
                  className="absolute inset-0"
                  style={{ backgroundColor: formats.rgbaString }}
                />
              </div>

              <div className="flex-1 flex flex-col gap-3 min-w-0">
                {/* Hue Slider */}
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                    <span>{ui.hueLabel}</span>
                    <span className="font-mono">{Math.round(hsv.h)}°</span>
                  </div>
                  <div
                    ref={hueBarRef}
                    role="slider"
                    aria-label={ui.hueLabel}
                    aria-valuemin={0}
                    aria-valuemax={360}
                    aria-valuenow={Math.round(hsv.h)}
                    onPointerDown={e => {
                      e.preventDefault()
                      e.currentTarget.setPointerCapture(e.pointerId)
                      updateHueFromPointer(e.clientX)
                    }}
                    onPointerMove={e => {
                      if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
                      updateHueFromPointer(e.clientX)
                    }}
                    className="relative h-4 rounded-full cursor-pointer select-none touch-none border border-black/10"
                    style={{
                      background:
                        'linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)',
                    }}
                  >
                    <div
                      className="absolute top-1/2 -translate-y-1/2 -ml-2 w-4 h-4 rounded-full bg-white border-2 border-gray-800 shadow pointer-events-none"
                      style={{ left: `${(hsv.h / 360) * 100}%` }}
                    />
                  </div>
                </div>

                {/* Alpha Slider */}
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                    <span>{ui.alphaLabel}</span>
                    <span className="font-mono">{Math.round(alpha * 100)}%</span>
                  </div>
                  <div
                    ref={alphaBarRef}
                    role="slider"
                    aria-label={ui.alphaLabel}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(alpha * 100)}
                    onPointerDown={e => {
                      e.preventDefault()
                      e.currentTarget.setPointerCapture(e.pointerId)
                      updateAlphaFromPointer(e.clientX)
                    }}
                    onPointerMove={e => {
                      if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
                      updateAlphaFromPointer(e.clientX)
                    }}
                    className="relative h-4 rounded-full cursor-pointer select-none touch-none overflow-hidden border border-black/10"
                    style={CHECKERBOARD_STYLE}
                  >
                    <div
                      className="absolute inset-0"
                      style={{
                        background: `linear-gradient(to right, rgba(${formats.rgb.r}, ${formats.rgb.g}, ${formats.rgb.b}, 0), rgba(${formats.rgb.r}, ${formats.rgb.g}, ${formats.rgb.b}, 1))`,
                      }}
                    />
                    <div
                      className="absolute top-1/2 -translate-y-1/2 -ml-2 w-4 h-4 rounded-full bg-white border-2 border-gray-800 shadow pointer-events-none"
                      style={{ left: `${alpha * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Parse / Paste Color Input */}
            <div className="pt-2 border-t border-gray-100 dark:border-gray-800 flex flex-col gap-2">
              <label htmlFor="color-parse-input" className="text-xs font-medium text-gray-600 dark:text-gray-400">
                {ui.parseLabel}
              </label>
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                <input
                  id="color-parse-input"
                  type="text"
                  value={parseInput}
                  onChange={e => {
                    const val = e.target.value
                    setParseInput(val)
                    const res = parseColorString(val)
                    if (res.ok) {
                      setHsv(res.hsv)
                      setAlpha(res.rgba.a)
                      setParseError(null)
                      setFieldError({})
                    } else if ('error' in res) {
                      setParseError(res.error)
                    }
                  }}
                  onKeyDown={e => {
                    if (e.key === 'Enter') handleApplyParseInput()
                  }}
                  placeholder={ui.parsePlaceholder}
                  spellCheck={false}
                  className={`input-field font-mono flex-1 min-w-0 ${
                    parseError ? 'border-red-400 dark:border-red-600 focus:ring-red-500' : ''
                  }`}
                />
                <button
                  type="button"
                  onClick={handleApplyParseInput}
                  className="btn-primary btn-sm flex-shrink-0"
                >
                  {ui.applyBtn}
                </button>
                <button
                  type="button"
                  onClick={handlePasteFromClipboard}
                  className="btn-secondary btn-sm inline-flex items-center gap-1.5 flex-shrink-0"
                >
                  <ClipboardPaste className="w-3.5 h-3.5" />
                  <span>{ui.pasteBtn}</span>
                </button>
              </div>
              {parseError && (
                <div className="flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400">
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>{ui.errors[parseError]}</span>
                </div>
              )}
            </div>
          </div>

          {/* Right: 4 Formats Conversion + Reference Swatches */}
          <div className="lg:col-span-6 flex flex-col gap-6">
            {/* 4 Format Fields */}
            <div className="card p-5 flex flex-col gap-4">
              <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.formatsTitle}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {(
                  [
                    {
                      key: 'hex',
                      label: ui.hexLabel,
                      value: hexDraft,
                      setValue: setHexDraft,
                      copyValue: alpha < 1 ? formats.hexAlpha : formats.hex,
                    },
                    {
                      key: 'rgb',
                      label: ui.rgbLabel,
                      value: rgbDraft,
                      setValue: setRgbDraft,
                      copyValue: alpha < 1 ? formats.rgbaString : formats.rgbString,
                    },
                    {
                      key: 'hsl',
                      label: ui.hslLabel,
                      value: hslDraft,
                      setValue: setHslDraft,
                      copyValue: alpha < 1 ? formats.hslaString : formats.hslString,
                    },
                    {
                      key: 'hsv',
                      label: ui.hsvLabel,
                      value: hsvDraft,
                      setValue: setHsvDraft,
                      copyValue: alpha < 1 ? formats.hsvaString : formats.hsvString,
                    },
                  ] as const
                ).map(item => (
                  <div key={item.key} className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor={`format-${item.key}`}
                        className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400"
                      >
                        {item.label}
                      </label>
                      <CopyButton text={item.copyValue} label={ui.copy} />
                    </div>
                    <input
                      id={`format-${item.key}`}
                      type="text"
                      value={item.value}
                      spellCheck={false}
                      onFocus={() => setActiveField(item.key)}
                      onBlur={() => {
                        setActiveField(null)
                        const res = parseColorString(item.value)
                        if (!res.ok && 'error' in res) {
                          setFieldError(prev => ({ ...prev, [item.key]: res.error }))
                        }
                      }}
                      onChange={e => {
                        const val = e.target.value
                        item.setValue(val)
                        applyParsedColor(val, item.key)
                      }}
                      className={`input-field font-mono text-xs sm:text-sm ${
                        fieldError[item.key]
                          ? 'border-red-400 dark:border-red-600 focus:ring-red-500'
                          : ''
                      }`}
                    />
                    {fieldError[item.key] && (
                      <div className="flex items-center gap-1 text-[11px] text-red-600 dark:text-red-400">
                        <AlertCircle className="w-3 h-3 flex-shrink-0" />
                        <span>{ui.errors[fieldError[item.key]!]}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Reference Swatches: Tailwind & Material */}
            <div className="card p-5 flex flex-col gap-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-sm font-semibold text-gray-900 dark:text-gray-100">
                  <Sparkles className="w-4 h-4 text-brand-500" />
                  <span>{ui.referenceTitle}</span>
                </div>
                <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 p-0.5 bg-gray-50 dark:bg-gray-800/60">
                  <button
                    type="button"
                    onClick={() => setSwatchTab('tailwind')}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                      swatchTab === 'tailwind'
                        ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 shadow-sm'
                        : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                    }`}
                  >
                    {ui.tailwindTab}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSwatchTab('material')}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                      swatchTab === 'material'
                        ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 shadow-sm'
                        : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                    }`}
                  >
                    {ui.materialTab}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-6 sm:grid-cols-9 gap-2">
                {referenceSwatches.map(swatch => {
                  const isActive = formats.hex === swatch.hex
                  return (
                    <button
                      key={swatch.name}
                      type="button"
                      onClick={() => handleSelectSwatchHex(swatch.hex)}
                      title={`${swatch.name} (${swatch.hex})`}
                      aria-label={`${swatch.name} ${swatch.hex}`}
                      className={`group relative h-9 rounded-lg border transition-transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-brand-500 ${
                        isActive
                          ? 'ring-2 ring-brand-500 ring-offset-2 dark:ring-offset-gray-900 border-white'
                          : 'border-black/10 dark:border-white/10'
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    />
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Palette Harmonies Section (5 modes) */}
        <div className="card p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
              {ui.palettesTitle}
            </h2>
            <span className="text-xs text-gray-500 dark:text-gray-400">{ui.swatchHint}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {palettes.map(group => {
              const info = ui.paletteModes[group.mode]
              const groupCopyText = group.colors.map(c => c.hex).join(', ')

              return (
                <div
                  key={group.mode}
                  className="rounded-xl border border-gray-200 dark:border-gray-800 p-4 flex flex-col gap-3 bg-gray-50/50 dark:bg-gray-950/40"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {info.title}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        {info.desc}
                      </div>
                    </div>
                    <CopyButton text={groupCopyText} label={ui.copyGroup} className="flex-shrink-0" />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                    {group.colors.map((swatch, idx) => (
                      <div
                        key={`${group.mode}-${idx}-${swatch.hex}`}
                        className="group relative rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 flex flex-col"
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectSwatchHex(swatch.hex)}
                          className="h-12 w-full transition-opacity hover:opacity-90 focus:outline-none"
                          style={{ backgroundColor: swatch.hex }}
                          title={swatch.hex}
                          aria-label={`Select ${swatch.hex}`}
                        />
                        <div className="px-1.5 py-1 flex items-center justify-between gap-1 text-[11px] font-mono text-gray-700 dark:text-gray-300">
                          <span className="truncate">{swatch.hex}</span>
                          <button
                            type="button"
                            onClick={() => handleCopySwatch(swatch.hex)}
                            aria-label={`Copy ${swatch.hex}`}
                            className="text-gray-400 hover:text-brand-500 flex-shrink-0"
                          >
                            {copiedSwatchHex === swatch.hex ? (
                              <Check className="w-3 h-3 text-emerald-500" />
                            ) : (
                              <span className="text-[10px] underline">HEX</span>
                            )}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Text Preview & WCAG Contrast Section */}
        <div className="card p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100">
              <Eye className="w-4 h-4 text-brand-500" />
              <span>{ui.previewContrastTitle}</span>
            </div>
            {alpha < 1 && (
              <span className="text-xs text-amber-600 dark:text-amber-400">{ui.alphaNote}</span>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {(
              [
                {
                  key: 'light',
                  title: ui.lightBgTitle,
                  bgHex: '#FFFFFF',
                  result: contrast.onLight,
                },
                {
                  key: 'dark',
                  title: ui.darkBgTitle,
                  bgHex: '#000000',
                  result: contrast.onDark,
                },
              ] as const
            ).map(card => (
              <div
                key={card.key}
                className="rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden flex flex-col"
              >
                {/* Live Text Preview Area */}
                <div
                  className="p-5 flex flex-col gap-2.5 border-b border-gray-200 dark:border-gray-700"
                  style={{
                    backgroundColor: card.bgHex,
                    color: formats.rgbaString,
                  }}
                >
                  <div className="flex items-center justify-between text-xs font-mono opacity-75">
                    <span>{card.title}</span>
                    <span>{alpha < 1 ? formats.rgbaString : formats.hex}</span>
                  </div>
                  <div className="text-lg font-bold leading-snug">{ui.sampleHeading}</div>
                  <p className="text-sm leading-relaxed">{ui.sampleBody}</p>
                </div>

                {/* WCAG Contrast Metrics */}
                <div className="p-4 bg-gray-50/70 dark:bg-gray-900/70 flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-baseline gap-2">
                      <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                        {ui.contrastRatio}
                      </span>
                      <span className="text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                        {card.result.ratioText}
                      </span>
                    </div>
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getLevelBadgeClass(
                        card.result.level
                      )}`}
                    >
                      {ui.levelLabels[card.result.level]}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { label: ui.aaNormal, passed: card.result.ratings.aaNormal },
                        { label: ui.aaLarge, passed: card.result.ratings.aaLarge },
                        { label: ui.aaaNormal, passed: card.result.ratings.aaaNormal },
                        { label: ui.aaaLarge, passed: card.result.ratings.aaaLarge },
                      ] as const
                    ).map(rating => (
                      <div
                        key={rating.label}
                        className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 text-xs"
                      >
                        <span className="text-gray-600 dark:text-gray-300 truncate">
                          {rating.label}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 font-semibold flex-shrink-0 ${
                            rating.passed
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          {rating.passed ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5" />
                          )}
                          <span>{rating.passed ? ui.pass : ui.fail}</span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
