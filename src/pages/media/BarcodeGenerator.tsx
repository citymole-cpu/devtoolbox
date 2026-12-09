import { useMemo, useState } from 'react'
import {
  AlertCircle,
  Barcode as BarcodeIcon,
  Code2,
  Download,
  Eraser,
  Printer,
  RotateCcw,
  Sliders,
  Sparkles,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  BARCODE_EXAMPLES,
  BARCODE_FORMATS,
  generateBarcode,
  renderBarcodeToCanvas,
  type BarcodeFormat,
  type BarcodeValidationErrorCode,
} from '../../lib/barcodeGenerator'

interface UiCopy {
  examplesTitle: string
  exampleLabels: Record<'product-ean13' | 'express-code128' | 'inventory-code39', string>
  formatLabel: string
  formatDescriptions: Record<BarcodeFormat, string>
  inputLabel: string
  inputPlaceholders: Record<BarcodeFormat, string>
  clearBtn: string
  eanCheckDigitBadge: string
  optionsTitle: string
  barHeightLabel: string
  barWidthLabel: string
  showTextLabel: string
  fgColorLabel: string
  bgColorLabel: string
  resetColorsBtn: string
  previewTitle: string
  previewSubtitle: string
  emptyPreviewText: string
  copyContentBtn: string
  downloadPngBtn: string
  downloadSvgBtn: string
  printBtn: string
  metaFormat: string
  metaValue: string
  metaModules: string
  metaSize: string
  svgCodeTitle: string
  showSvgCode: string
  hideSvgCode: string
  errors: Record<BarcodeValidationErrorCode, string>
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    examplesTitle: '快速示例（一键填入）',
    exampleLabels: {
      'product-ean13': '商品条码 EAN-13',
      'express-code128': '快递单号 Code128',
      'inventory-code39': '库存编码 Code39',
    },
    formatLabel: '条形码标准',
    formatDescriptions: {
      CODE128: '支持任意 ASCII 字符（0–127），高密度通用编码，适合快递单号与序列号。',
      EAN13: '输入 12 位数字将自动计算第 13 位校验位；输入 13 位数字将校验末尾校验位是否正确。',
      CODE39: '支持大写字母 A–Z、数字 0–9 及 - . 空格 $ / + %，自动添加起止符 *。',
    },
    inputLabel: '条码内容',
    inputPlaceholders: {
      CODE128: '例如：SF1234567890123',
      EAN13: '输入 12 或 13 位数字，例如：690123456789',
      CODE39: '输入大写字母/数字，例如：SKU-A102-WH',
    },
    clearBtn: '清空',
    eanCheckDigitBadge: '自动校验位',
    optionsTitle: '尺寸与外观设置',
    barHeightLabel: '条码高度',
    barWidthLabel: '窄条宽度',
    showTextLabel: '显示下方数字 / 文本',
    fgColorLabel: '前景色（条纹）',
    bgColorLabel: '背景色',
    resetColorsBtn: '恢复黑白',
    previewTitle: '实时条形码预览',
    previewSubtitle: '纯前端矢量 SVG 实时渲染，清晰可扫，数据不离开浏览器',
    emptyPreviewText: '输入有效内容后将在此实时显示条形码',
    copyContentBtn: '复制条码内容',
    downloadPngBtn: '下载 PNG',
    downloadSvgBtn: '下载 SVG',
    printBtn: '打印条码',
    metaFormat: '编码格式',
    metaValue: '完整码值',
    metaModules: '模块数',
    metaSize: '输出尺寸',
    svgCodeTitle: 'SVG 矢量源码',
    showSvgCode: '展开 SVG 代码',
    hideSvgCode: '收起 SVG 代码',
    errors: {
      EMPTY_INPUT: '请输入条码内容后再生成。',
      INVALID_CODE128_CHARS: 'Code 128 仅支持标准 ASCII 字符（字符编码 0–127），请勿输入中文或非 ASCII 字符。',
      INVALID_EAN13_CHARS: 'EAN-13 仅支持纯数字 0–9，请移除字母、连字符或空格。',
      INVALID_EAN13_LENGTH: 'EAN-13 必须为 12 位（自动生成校验位）或 13 位数字。',
      INVALID_EAN13_CHECKSUM: 'EAN-13 第 13 位校验位不正确：应为 {expected}，当前输入为 {actual}。',
      INVALID_CODE39_ASTERISK: 'Code 39 中的 * 为起止保留符，系统会自动包裹，请勿在内容中输入 *。',
      INVALID_CODE39_CHARS: 'Code 39 仅支持大写字母 A–Z、数字 0–9 及 - . 空格 $ / + %。',
      INVALID_FG_COLOR: '前景色格式不合法，请输入有效的十六进制颜色（如 #000000）。',
      INVALID_BG_COLOR: '背景色格式不合法，请输入有效的十六进制颜色（如 #FFFFFF）。',
      INVALID_BAR_WIDTH: '窄条宽度需在 1–5 px 之间。',
      INVALID_BAR_HEIGHT: '条码高度需在 40–220 px 之间。',
    },
  },
  'en-US': {
    examplesTitle: 'Quick Examples',
    exampleLabels: {
      'product-ean13': 'Product EAN-13',
      'express-code128': 'Tracking Code128',
      'inventory-code39': 'Inventory Code39',
    },
    formatLabel: 'Barcode Symbology',
    formatDescriptions: {
      CODE128: 'Supports any ASCII text (0–127). High-density format ideal for shipping labels and serial numbers.',
      EAN13: 'Enter 12 digits to auto-compute the check digit, or 13 digits to validate the trailing check digit.',
      CODE39: 'Supports uppercase A–Z, digits 0–9, and - . space $ / + %. Start/stop * delimiters are added automatically.',
    },
    inputLabel: 'Barcode Content',
    inputPlaceholders: {
      CODE128: 'e.g. SF1234567890123',
      EAN13: 'Enter 12 or 13 digits, e.g. 690123456789',
      CODE39: 'Uppercase letters/digits, e.g. SKU-A102-WH',
    },
    clearBtn: 'Clear',
    eanCheckDigitBadge: 'Check Digit',
    optionsTitle: 'Dimensions & Appearance',
    barHeightLabel: 'Bar Height',
    barWidthLabel: 'Narrow Bar Width',
    showTextLabel: 'Show text below bars',
    fgColorLabel: 'Foreground Color',
    bgColorLabel: 'Background Color',
    resetColorsBtn: 'Reset B/W',
    previewTitle: 'Live Barcode Preview',
    previewSubtitle: 'Crisp client-side SVG rendering — nothing leaves your browser',
    emptyPreviewText: 'Enter valid content to preview the barcode here',
    copyContentBtn: 'Copy Content',
    downloadPngBtn: 'Download PNG',
    downloadSvgBtn: 'Download SVG',
    printBtn: 'Print',
    metaFormat: 'Format',
    metaValue: 'Encoded Value',
    metaModules: 'Modules',
    metaSize: 'Dimensions',
    svgCodeTitle: 'SVG Source Code',
    showSvgCode: 'Show SVG Code',
    hideSvgCode: 'Hide SVG Code',
    errors: {
      EMPTY_INPUT: 'Please enter barcode content to generate.',
      INVALID_CODE128_CHARS: 'Code 128 only supports standard ASCII characters (0–127).',
      INVALID_EAN13_CHARS: 'EAN-13 accepts digits 0–9 only. Please remove letters, dashes, or spaces.',
      INVALID_EAN13_LENGTH: 'EAN-13 requires 12 digits (auto check digit) or 13 digits.',
      INVALID_EAN13_CHECKSUM: 'Invalid EAN-13 check digit: expected {expected}, got {actual}.',
      INVALID_CODE39_ASTERISK: 'Asterisk (*) is reserved as the start/stop delimiter in Code 39 and is added automatically.',
      INVALID_CODE39_CHARS: 'Code 39 only supports uppercase A–Z, 0–9, space, and - . $ / + %.',
      INVALID_FG_COLOR: 'Invalid foreground hex color (e.g. #000000).',
      INVALID_BG_COLOR: 'Invalid background hex color (e.g. #FFFFFF).',
      INVALID_BAR_WIDTH: 'Narrow bar width must be between 1 and 5 px.',
      INVALID_BAR_HEIGHT: 'Bar height must be between 40 and 220 px.',
    },
  },
  'ja-JP': {
    examplesTitle: 'クイックサンプル',
    exampleLabels: {
      'product-ean13': '商品バーコード EAN-13',
      'express-code128': '配送伝票 Code128',
      'inventory-code39': '在庫コード Code39',
    },
    formatLabel: 'バーコード規格',
    formatDescriptions: {
      CODE128: 'ASCII 文字（0–127）全般に対応。高密度で配送伝票やシリアル番号に最適です。',
      EAN13: '12 桁入力でチェックディジットを自動計算、13 桁入力で末尾のチェックディジットを検証します。',
      CODE39: '英大文字 A–Z、数字 0–9、記号 - . 半角スペース $ / + % に対応（開始・終了文字 * は自動付与）。',
    },
    inputLabel: 'バーコード文字列',
    inputPlaceholders: {
      CODE128: '例：SF1234567890123',
      EAN13: '12桁または13桁の数字（例：690123456789）',
      CODE39: '英大文字・数字（例：SKU-A102-WH）',
    },
    clearBtn: 'クリア',
    eanCheckDigitBadge: 'チェックデジット',
    optionsTitle: 'サイズ・外観設定',
    barHeightLabel: 'バーの高さ',
    barWidthLabel: '細バー幅',
    showTextLabel: '下部に文字・数字を表示',
    fgColorLabel: '前景色（バー）',
    bgColorLabel: '背景色',
    resetColorsBtn: '白黒に戻す',
    previewTitle: 'リアルタイムプレビュー',
    previewSubtitle: 'ブラウザ上で高精細 SVG を生成（外部送信なし）',
    emptyPreviewText: '有効なデータを入力するとここにバーコードが表示されます',
    copyContentBtn: '内容をコピー',
    downloadPngBtn: 'PNG を保存',
    downloadSvgBtn: 'SVG を保存',
    printBtn: '印刷',
    metaFormat: '規格',
    metaValue: '確定コード値',
    metaModules: 'モジュール数',
    metaSize: 'サイズ',
    svgCodeTitle: 'SVG ソースコード',
    showSvgCode: 'SVG コードを表示',
    hideSvgCode: 'SVG コードを隠す',
    errors: {
      EMPTY_INPUT: 'バーコードにする文字列を入力してください。',
      INVALID_CODE128_CHARS: 'Code 128 は標準 ASCII 文字（0–127）のみ対応しています。',
      INVALID_EAN13_CHARS: 'EAN-13 は数字 0–9 のみ使用できます。記号や空白を削除してください。',
      INVALID_EAN13_LENGTH: 'EAN-13 は 12 桁（チェックデジット自動計算）または 13 桁で入力してください。',
      INVALID_EAN13_CHECKSUM: 'EAN-13 のチェックデジットが一致しません（正解: {expected} / 入力: {actual}）。',
      INVALID_CODE39_ASTERISK: 'Code 39 の * は開始・終了文字として自動付与されるため入力不要です。',
      INVALID_CODE39_CHARS: 'Code 39 は英大文字 A–Z、数字 0–9、空白、- . $ / + % のみ対応しています。',
      INVALID_FG_COLOR: '前景色の HEX 形式が正しくありません（例：#000000）。',
      INVALID_BG_COLOR: '背景色の HEX 形式が正しくありません（例：#FFFFFF）。',
      INVALID_BAR_WIDTH: '細バー幅は 1〜5 px の範囲で指定してください。',
      INVALID_BAR_HEIGHT: 'バーの高さは 40〜220 px の範囲で指定してください。',
    },
  },
}

const FORMAT_LABELS: Record<BarcodeFormat, string> = {
  CODE128: 'Code 128',
  EAN13: 'EAN-13',
  CODE39: 'Code 39',
}

export default function BarcodeGenerator() {
  const { language } = useI18n()
  const ui = UI_COPY[language]

  const [format, setFormat] = useState<BarcodeFormat>('CODE128')
  const [text, setText] = useState<string>('SF1234567890123')
  const [barHeight, setBarHeight] = useState<number>(96)
  const [barWidth, setBarWidth] = useState<number>(2)
  const [showText, setShowText] = useState<boolean>(true)
  const [fgColor, setFgColor] = useState<string>('#000000')
  const [bgColor, setBgColor] = useState<string>('#FFFFFF')
  const [showSvgCode, setShowSvgCode] = useState<boolean>(false)

  const result = useMemo(
    () =>
      generateBarcode({
        format,
        text,
        barWidth,
        barHeight,
        showText,
        fgColor,
        bgColor,
      }),
    [format, text, barWidth, barHeight, showText, fgColor, bgColor]
  )

  const formatErrorMessage = () => {
    if (!('error' in result)) return ''
    const template = ui.errors[result.error]
    return template
      .replace('{expected}', String(result.expectedCheckDigit ?? ''))
      .replace('{actual}', String(result.actualCheckDigit ?? ''))
  }

  const applyExample = (presetId: 'product-ean13' | 'express-code128' | 'inventory-code39') => {
    const preset = BARCODE_EXAMPLES.find(item => item.id === presetId)
    if (!preset) return
    setFormat(preset.format)
    setText(preset.text)
  }

  const handleClear = () => {
    setText('')
  }

  const handleDownloadPng = () => {
    if (!result.ok) return
    const canvas = document.createElement('canvas')
    renderBarcodeToCanvas(canvas, result, 2)
    const dataUrl = canvas.toDataURL('image/png')
    const link = document.createElement('a')
    link.href = dataUrl
    link.download = `barcode-${result.format.toLowerCase()}-${result.displayText.replace(/[^a-zA-Z0-9_-]/g, '_')}.png`
    link.click()
  }

  const handleDownloadSvg = () => {
    if (!result.ok) return
    const blob = new Blob([result.svg], { type: 'image/svg+xml;charset=utf-8' })
    const objectUrl = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = objectUrl
    link.download = `barcode-${result.format.toLowerCase()}-${result.displayText.replace(/[^a-zA-Z0-9_-]/g, '_')}.svg`
    link.click()
    URL.revokeObjectURL(objectUrl)
  }

  const handlePrint = () => {
    if (!result.ok) return
    try {
      const iframe = document.createElement('iframe')
      iframe.style.position = 'fixed'
      iframe.style.right = '0'
      iframe.style.bottom = '0'
      iframe.style.width = '0'
      iframe.style.height = '0'
      iframe.style.border = '0'
      document.body.appendChild(iframe)

      const doc = iframe.contentWindow?.document
      if (!doc) {
        document.body.removeChild(iframe)
        window.print()
        return
      }
      doc.open()
      doc.write(`<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${result.format} - ${result.displayText}</title>
    <style>
      body {
        margin: 0;
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        background: #fff;
      }
      svg {
        max-width: 90vw;
        height: auto;
      }
    </style>
  </head>
  <body>${result.svg}</body>
</html>`)
      doc.close()
      iframe.contentWindow?.focus()
      iframe.contentWindow?.print()
      setTimeout(() => {
        if (iframe.parentNode) {
          iframe.parentNode.removeChild(iframe)
        }
      }, 1000)
    } catch {
      window.print()
    }
  }

  return (
    <ToolPage>
      <div className="flex flex-col gap-6">
        {/* Quick Examples */}
        <div className="card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
            <Sparkles className="w-4 h-4 text-brand-500" />
            <span>{ui.examplesTitle}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {BARCODE_EXAMPLES.map(example => (
              <button
                key={example.id}
                type="button"
                onClick={() => applyExample(example.id)}
                className="btn-secondary btn-sm"
              >
                {ui.exampleLabels[example.id]}
              </button>
            ))}
          </div>
        </div>

        {/* Main Responsive Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Panel: Format, Input & Appearance */}
          <div className="lg:col-span-6 flex flex-col gap-6">
            <div className="card p-5 sm:p-6 flex flex-col gap-5">
              <div>
                <span className="label">{ui.formatLabel}</span>
                <div className="grid grid-cols-3 gap-2 mt-1.5">
                  {BARCODE_FORMATS.map(fmt => {
                    const active = format === fmt
                    return (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => setFormat(fmt)}
                        className={`px-3 py-2.5 rounded-lg border text-sm font-mono font-medium transition-colors ${
                          active
                            ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                            : 'bg-gray-50 dark:bg-gray-800/70 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                        }`}
                      >
                        {FORMAT_LABELS[fmt]}
                      </button>
                    )
                  })}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                  {ui.formatDescriptions[format]}
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label htmlFor="barcode-content-input" className="label !mb-0">
                    {ui.inputLabel}
                  </label>
                  <div className="flex items-center gap-2">
                    {result.ok && result.checkDigit !== null && (
                      <span className="badge bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-mono">
                        {ui.eanCheckDigitBadge}: {result.checkDigit}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={handleClear}
                      disabled={!text}
                      className="btn-ghost btn-sm !px-2 !py-1"
                    >
                      <Eraser className="w-3.5 h-3.5" />
                      <span>{ui.clearBtn}</span>
                    </button>
                  </div>
                </div>
                <input
                  id="barcode-content-input"
                  type="text"
                  value={text}
                  onChange={e => setText(e.target.value)}
                  placeholder={ui.inputPlaceholders[format]}
                  className="input-field font-mono"
                />
              </div>

              {!result.ok && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-sm"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formatErrorMessage()}</span>
                </div>
              )}
            </div>

            {/* Parameters & Colors */}
            <div className="card p-5 sm:p-6 flex flex-col gap-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-brand-500" />
                  <span>{ui.optionsTitle}</span>
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setFgColor('#000000')
                    setBgColor('#FFFFFF')
                  }}
                  className="btn-ghost btn-sm"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{ui.resetColorsBtn}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex justify-between text-sm mb-1.5">
                    <label htmlFor="barcode-height-range" className="font-medium text-gray-700 dark:text-gray-300">
                      {ui.barHeightLabel}
                    </label>
                    <span className="font-mono text-xs text-gray-500 dark:text-gray-400">
                      {barHeight}px
                    </span>
                  </div>
                  <input
                    id="barcode-height-range"
                    type="range"
                    min={40}
                    max={220}
                    step={4}
                    value={barHeight}
                    onChange={e => setBarHeight(Number(e.target.value))}
                    className="w-full accent-brand-600 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-sm mb-1.5">
                    <label htmlFor="barcode-width-range" className="font-medium text-gray-700 dark:text-gray-300">
                      {ui.barWidthLabel}
                    </label>
                    <span className="font-mono text-xs text-gray-500 dark:text-gray-400">
                      {barWidth}px
                    </span>
                  </div>
                  <input
                    id="barcode-width-range"
                    type="range"
                    min={1}
                    max={5}
                    step={1}
                    value={barWidth}
                    onChange={e => setBarWidth(Number(e.target.value))}
                    className="w-full accent-brand-600 cursor-pointer"
                  />
                </div>

                <div>
                  <label htmlFor="barcode-fg-color" className="label">
                    {ui.fgColorLabel}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      aria-label={ui.fgColorLabel}
                      value={/^#([0-9a-fA-F]{6})$/.test(fgColor) ? fgColor : '#000000'}
                      onChange={e => setFgColor(e.target.value.toUpperCase())}
                      className="w-10 h-9 rounded-lg cursor-pointer border p-0.5 bg-transparent shrink-0"
                    />
                    <input
                      id="barcode-fg-color"
                      type="text"
                      value={fgColor}
                      onChange={e => setFgColor(e.target.value)}
                      className="input-field font-mono uppercase"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="barcode-bg-color" className="label">
                    {ui.bgColorLabel}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      aria-label={ui.bgColorLabel}
                      value={/^#([0-9a-fA-F]{6})$/.test(bgColor) ? bgColor : '#FFFFFF'}
                      onChange={e => setBgColor(e.target.value.toUpperCase())}
                      className="w-10 h-9 rounded-lg cursor-pointer border p-0.5 bg-transparent shrink-0"
                    />
                    <input
                      id="barcode-bg-color"
                      type="text"
                      value={bgColor}
                      onChange={e => setBgColor(e.target.value)}
                      className="input-field font-mono uppercase"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t">
                <label className="inline-flex items-center gap-2.5 text-sm font-medium text-gray-800 dark:text-gray-200 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={showText}
                    onChange={e => setShowText(e.target.checked)}
                    className="rounded border-gray-300 dark:border-gray-700 text-brand-600 focus:ring-brand-500"
                  />
                  <span>{ui.showTextLabel}</span>
                </label>
              </div>
            </div>
          </div>

          {/* Right Panel: Live Preview & Export */}
          <div className="lg:col-span-6 flex flex-col gap-6">
            <div className="card p-5 sm:p-6 flex flex-col items-center gap-4">
              <div className="w-full text-center">
                <h2 className="text-base font-semibold">{ui.previewTitle}</h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.previewSubtitle}
                </p>
              </div>

              <div className="w-full flex items-center justify-center min-h-[220px] p-4 sm:p-6 rounded-xl border bg-gray-50 dark:bg-gray-950/60 overflow-x-auto">
                {result.ok ? (
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width={result.width}
                    height={result.height}
                    viewBox={`0 0 ${result.width} ${result.height}`}
                    shapeRendering="crispEdges"
                    role="img"
                    aria-label={`${FORMAT_LABELS[result.format]} ${result.displayText}`}
                    className="max-w-full h-auto rounded-lg shadow-sm border"
                  >
                    <rect width="100%" height="100%" fill={result.bgColor} />
                    {result.rects.map((r, idx) => (
                      <rect
                        key={idx}
                        x={r.x}
                        y={r.y}
                        width={r.width}
                        height={r.height}
                        fill={result.fgColor}
                      />
                    ))}
                    {result.textSegments.map((seg, idx) => (
                      <text
                        key={idx}
                        x={seg.x}
                        y={seg.y}
                        textAnchor={seg.anchor}
                        fill={result.fgColor}
                        fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
                        fontSize={result.fontSize}
                        fontWeight={600}
                      >
                        {seg.text}
                      </text>
                    ))}
                  </svg>
                ) : (
                  <div className="flex flex-col items-center justify-center text-center text-gray-400 gap-2.5 px-4">
                    <BarcodeIcon className="w-12 h-12 stroke-[1.25]" />
                    <span className="text-sm">{ui.emptyPreviewText}</span>
                  </div>
                )}
              </div>

              {result.ok && (
                <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                  <div className="p-2 rounded-lg bg-gray-50 dark:bg-gray-800/70 border">
                    <div className="text-[11px] text-gray-500 dark:text-gray-400">
                      {ui.metaFormat}
                    </div>
                    <div className="text-xs font-mono font-semibold mt-0.5">
                      {FORMAT_LABELS[result.format]}
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-gray-50 dark:bg-gray-800/70 border">
                    <div className="text-[11px] text-gray-500 dark:text-gray-400">
                      {ui.metaValue}
                    </div>
                    <div
                      className="text-xs font-mono font-semibold mt-0.5 truncate"
                      title={result.displayText}
                    >
                      {result.displayText}
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-gray-50 dark:bg-gray-800/70 border">
                    <div className="text-[11px] text-gray-500 dark:text-gray-400">
                      {ui.metaModules}
                    </div>
                    <div className="text-xs font-mono font-semibold mt-0.5">
                      {result.moduleCount}
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-gray-50 dark:bg-gray-800/70 border">
                    <div className="text-[11px] text-gray-500 dark:text-gray-400">
                      {ui.metaSize}
                    </div>
                    <div className="text-xs font-mono font-semibold mt-0.5">
                      {result.width}×{result.height}
                    </div>
                  </div>
                </div>
              )}

              <div className="w-full grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={handleDownloadPng}
                  disabled={!result.ok}
                  className="btn-primary"
                >
                  <Download className="w-4 h-4" />
                  <span>{ui.downloadPngBtn}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadSvg}
                  disabled={!result.ok}
                  className="btn-secondary"
                >
                  <Download className="w-4 h-4" />
                  <span>{ui.downloadSvgBtn}</span>
                </button>

                <CopyButton
                  text={result.ok ? result.displayText : ''}
                  label={ui.copyContentBtn}
                  className="btn-secondary !px-3.5 !py-2 justify-center"
                />
              </div>

              <div className="w-full flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowSvgCode(v => !v)}
                  disabled={!result.ok}
                  className="btn-ghost btn-sm"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>{showSvgCode ? ui.hideSvgCode : ui.showSvgCode}</span>
                </button>

                <button
                  type="button"
                  onClick={handlePrint}
                  disabled={!result.ok}
                  className="btn-ghost btn-sm"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{ui.printBtn}</span>
                </button>
              </div>
            </div>

            {result.ok && showSvgCode && (
              <div className="card p-4 sm:p-5 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    {ui.svgCodeTitle}
                  </span>
                  <CopyButton text={result.svg} />
                </div>
                <pre className="p-3 rounded-lg bg-gray-50 dark:bg-gray-950/70 border font-mono text-xs whitespace-pre-wrap break-all max-h-52 overflow-y-auto text-gray-800 dark:text-gray-200">
                  {result.svg}
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
