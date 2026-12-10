import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  Check,
  Code2,
  Download,
  Eraser,
  Eye,
  FileCode2,
  Image as ImageIcon,
  Link2,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import { downloadFile, formatFileSize } from '../../lib/utils'
import {
  SVG_EXAMPLES,
  SVG_EXPORT_SCALES,
  SVG_ZOOM_MAX,
  SVG_ZOOM_MIN,
  SVG_ZOOM_PRESETS,
  clampZoom,
  computeExportDimensions,
  parseAndSanitizeSvg,
  renderSvgToPngBlob,
  type SvgBgMode,
  type SvgExportScale,
  type SvgParseError,
  type SvgParseSuccess,
  type SvgValidationErrorCode,
} from '../../lib/svgViewer'

interface UiCopy {
  examplesTitle: string
  exampleLabels: Record<'simple-icon' | 'complex-illustration', string>
  importBtn: string
  clearBtn: string
  dropHint: string
  dropActiveHint: string
  codeTitle: string
  codePlaceholder: string
  previewTitle: string
  previewSubtitle: string
  emptyPreview: string
  bgLabel: string
  bgLabels: Record<SvgBgMode, string>
  zoomLabel: string
  resetZoom: string
  metaViewBox: string
  metaDimensions: string
  metaElements: string
  metaSize: string
  metaNone: string
  securityNotice: string
  exportTitle: string
  exportWidthLabel: string
  exportHeightLabel: string
  lockRatioLabel: string
  resetDimsBtn: string
  scaleLabel: string
  outputSizeLabel: string
  exportPngBtn: string
  exportingBtn: string
  downloadSvgBtn: string
  copySvgBtn: string
  exportPngFailed: string
  invalidFileType: string
  errorTitle: string
  errorCodes: Record<SvgValidationErrorCode, string>
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    examplesTitle: '示例模板',
    exampleLabels: {
      'simple-icon': '简单图标',
      'complex-illustration': '复杂插画',
    },
    importBtn: '导入 .svg 文件',
    clearBtn: '清空',
    dropHint: '支持直接粘贴代码、点击导入或将 .svg 文件拖拽至此',
    dropActiveHint: '松开鼠标以导入 SVG 文件',
    codeTitle: 'SVG 源码',
    codePlaceholder: '粘贴或拖入 <svg>...</svg> 代码，右侧将实时安全渲染预览...',
    previewTitle: '实时预览',
    previewSubtitle: '纯前端安全沙箱预览（自动剥离 script、on* 事件与 javascript: 链接）',
    emptyPreview: '粘贴 SVG 代码或导入 .svg 文件后即可在此实时预览',
    bgLabel: '背景',
    bgLabels: {
      checkerboard: '透明棋盘格',
      white: '白色',
      black: '黑色',
    },
    zoomLabel: '缩放',
    resetZoom: '100%',
    metaViewBox: 'viewBox',
    metaDimensions: '解析尺寸',
    metaElements: '节点数',
    metaSize: '源码体积',
    metaNone: '未设置',
    securityNotice: '已安全剥离 {scripts} 个 <script>、{events} 个 on* 事件属性、{urls} 处危险链接',
    exportTitle: '尺寸调整与导出',
    exportWidthLabel: '基础宽 (px)',
    exportHeightLabel: '基础高 (px)',
    lockRatioLabel: '锁定比例',
    resetDimsBtn: '恢复原始尺寸',
    scaleLabel: 'PNG 倍率',
    outputSizeLabel: '导出分辨率',
    exportPngBtn: '导出 PNG',
    exportingBtn: '导出中...',
    downloadSvgBtn: '下载 SVG',
    copySvgBtn: '复制 SVG',
    exportPngFailed: 'PNG 导出失败：SVG 可能包含无法离线解码的外部资源。',
    invalidFileType: '请选择有效的 .svg 或 XML 文本文件。',
    errorTitle: 'SVG 解析错误',
    errorCodes: {
      EMPTY_INPUT: '请输入或导入 SVG 代码。',
      INVALID_XML: 'XML 语法错误',
      NOT_SVG_ROOT: '根元素不是 <svg>',
      MULTIPLE_ROOTS: '存在多个根元素',
      NO_ROOT_ELEMENT: '未找到 <svg> 根元素',
    },
  },
  'en-US': {
    examplesTitle: 'Templates',
    exampleLabels: {
      'simple-icon': 'Simple Icon',
      'complex-illustration': 'Complex Illustration',
    },
    importBtn: 'Import .svg',
    clearBtn: 'Clear',
    dropHint: 'Paste SVG code, click Import, or drag & drop a .svg file here',
    dropActiveHint: 'Drop the .svg file to load it',
    codeTitle: 'SVG Source Code',
    codePlaceholder: 'Paste or drop <svg>...</svg> code here for instant sanitized preview...',
    previewTitle: 'Live Preview',
    previewSubtitle: 'Client-side sandboxed preview (strips script, on* handlers & javascript: URLs)',
    emptyPreview: 'Paste SVG code or import a .svg file to preview it here',
    bgLabel: 'Background',
    bgLabels: {
      checkerboard: 'Checkerboard',
      white: 'White',
      black: 'Black',
    },
    zoomLabel: 'Zoom',
    resetZoom: '100%',
    metaViewBox: 'viewBox',
    metaDimensions: 'Resolved Size',
    metaElements: 'Elements',
    metaSize: 'Source Size',
    metaNone: 'None',
    securityNotice: 'Sanitized {scripts} <script> tag(s), {events} on* handler(s), {urls} unsafe URL(s)',
    exportTitle: 'Resize & Export',
    exportWidthLabel: 'Base W (px)',
    exportHeightLabel: 'Base H (px)',
    lockRatioLabel: 'Lock Aspect',
    resetDimsBtn: 'Reset Size',
    scaleLabel: 'PNG Scale',
    outputSizeLabel: 'Export Size',
    exportPngBtn: 'Export PNG',
    exportingBtn: 'Exporting...',
    downloadSvgBtn: 'Download SVG',
    copySvgBtn: 'Copy SVG',
    exportPngFailed: 'PNG export failed: SVG may reference external resources that cannot be rasterized.',
    invalidFileType: 'Please select a valid .svg file.',
    errorTitle: 'SVG Validation Error',
    errorCodes: {
      EMPTY_INPUT: 'Please enter or import SVG markup.',
      INVALID_XML: 'Invalid XML syntax',
      NOT_SVG_ROOT: 'Root element is not <svg>',
      MULTIPLE_ROOTS: 'Multiple root elements found',
      NO_ROOT_ELEMENT: 'No root <svg> element found',
    },
  },
  'ja-JP': {
    examplesTitle: 'サンプル',
    exampleLabels: {
      'simple-icon': 'シンプルアイコン',
      'complex-illustration': 'リッチイラスト',
    },
    importBtn: '.svg を読み込む',
    clearBtn: 'クリア',
    dropHint: 'コードを貼り付けるか、クリックまたはドラッグ＆ドロップで .svg を読み込みます',
    dropActiveHint: 'ドロップして SVG ファイルを読み込む',
    codeTitle: 'SVG ソースコード',
    codePlaceholder: '<svg>...</svg> コードを貼り付けるかファイルをドロップしてください...',
    previewTitle: 'リアルタイムプレビュー',
    previewSubtitle: '安全なブラウザ内プレビュー（script / on* 属性 / javascript: URL を自動除去）',
    emptyPreview: 'SVG コードを入力するか .svg ファイルを読み込むとプレビューが表示されます',
    bgLabel: '背景',
    bgLabels: {
      checkerboard: '市松模様',
      white: '白',
      black: '黒',
    },
    zoomLabel: '拡大率',
    resetZoom: '100%',
    metaViewBox: 'viewBox',
    metaDimensions: '解析サイズ',
    metaElements: '要素数',
    metaSize: 'データ容量',
    metaNone: '未設定',
    securityNotice: '<script> {scripts}件、on* 属性 {events}件、危険な URL {urls}件を除去しました',
    exportTitle: 'サイズ調整＆エクスポート',
    exportWidthLabel: '基準幅 (px)',
    exportHeightLabel: '基準高 (px)',
    lockRatioLabel: '縦横比を固定',
    resetDimsBtn: '元のサイズに戻す',
    scaleLabel: 'PNG 倍率',
    outputSizeLabel: '出力解像度',
    exportPngBtn: 'PNG 出力',
    exportingBtn: '出力中...',
    downloadSvgBtn: 'SVG 保存',
    copySvgBtn: 'SVG コピー',
    exportPngFailed: 'PNG の出力に失敗しました（外部リソース等がブロックされた可能性があります）。',
    invalidFileType: '有効な .svg ファイルを選択してください。',
    errorTitle: 'SVG 構文エラー',
    errorCodes: {
      EMPTY_INPUT: 'SVG コードを入力または読み込んでください。',
      INVALID_XML: 'XML 構文エラー',
      NOT_SVG_ROOT: 'ルート要素が <svg> ではありません',
      MULTIPLE_ROOTS: '複数のルート要素があります',
      NO_ROOT_ELEMENT: 'ルート要素 <svg> が見つかりません',
    },
  },
}

const CHECKERBOARD_STYLE: React.CSSProperties = {
  backgroundColor: '#f8fafc',
  backgroundImage:
    'linear-gradient(45deg, #e2e8f0 25%, transparent 25%), linear-gradient(-45deg, #e2e8f0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e2e8f0 75%), linear-gradient(-45deg, transparent 75%, #e2e8f0 75%)',
  backgroundSize: '20px 20px',
  backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0',
}

export default function SvgViewer() {
  const { language } = useI18n()
  const ui = UI_COPY[language] ?? UI_COPY['zh-CN']

  const [svgCode, setSvgCode] = useState<string>(SVG_EXAMPLES[0].code)
  const [zoom, setZoom] = useState<number>(100)
  const [bgMode, setBgMode] = useState<SvgBgMode>('checkerboard')
  const [exportScale, setExportScale] = useState<SvgExportScale>(2)
  const [customWidth, setCustomWidth] = useState<number>(64)
  const [customHeight, setCustomHeight] = useState<number>(64)
  const [lockRatio, setLockRatio] = useState<boolean>(true)
  const [isDragging, setIsDragging] = useState<boolean>(false)
  const [fileError, setFileError] = useState<string>('')
  const [exportError, setExportError] = useState<string>('')
  const [isExporting, setIsExporting] = useState<boolean>(false)
  const [fileName, setFileName] = useState<string>('icon.svg')

  const fileInputRef = useRef<HTMLInputElement>(null)
  const dragDepthRef = useRef(0)

  const parsed = useMemo(() => parseAndSanitizeSvg(svgCode), [svgCode])
  const parsedSuccess: SvgParseSuccess | null = parsed.ok ? (parsed as SvgParseSuccess) : null
  const parsedError: SvgParseError | null = parsed.ok ? null : (parsed as SvgParseError)

  // Sync export dimensions whenever parsed SVG resolved dimensions change
  useEffect(() => {
    if (parsed.ok) {
      setCustomWidth(Math.max(1, Math.round(parsed.resolvedWidth)))
      setCustomHeight(Math.max(1, Math.round(parsed.resolvedHeight)))
    }
  }, [parsed.ok, parsed.ok ? parsed.resolvedWidth : 0, parsed.ok ? parsed.resolvedHeight : 0])

  // Build isolated Blob URL for sandboxed <img> preview
  const previewBlobUrl = useMemo(() => {
    if (!parsed.ok) return ''
    const blob = new Blob([parsed.sanitizedSvg], { type: 'image/svg+xml;charset=utf-8' })
    return URL.createObjectURL(blob)
  }, [parsed])

  useEffect(() => {
    return () => {
      if (previewBlobUrl) URL.revokeObjectURL(previewBlobUrl)
    }
  }, [previewBlobUrl])

  const loadSvgFile = useCallback(
    async (file: File) => {
      setFileError('')
      setExportError('')
      const lower = file.name.toLowerCase()
      const isSvgMime = file.type === 'image/svg+xml' || file.type === 'text/xml' || file.type === 'application/xml'
      if (!lower.endsWith('.svg') && !isSvgMime) {
        setFileError(ui.invalidFileType)
        return
      }
      try {
        const text = await file.text()
        setSvgCode(text)
        setFileName(file.name.endsWith('.svg') ? file.name : `${file.name}.svg`)
      } catch {
        setFileError(ui.invalidFileType)
      }
    },
    [ui.invalidFileType]
  )

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    dragDepthRef.current += 1
    setIsDragging(true)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1)
    if (dragDepthRef.current === 0) {
      setIsDragging(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    dragDepthRef.current = 0
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) {
      void loadSvgFile(file)
    }
  }

  const handleSelectExample = (id: 'simple-icon' | 'complex-illustration') => {
    const found = SVG_EXAMPLES.find(ex => ex.id === id)
    if (!found) return
    setFileError('')
    setExportError('')
    setSvgCode(found.code)
    setFileName(id === 'simple-icon' ? 'icon.svg' : 'illustration.svg')
    setZoom(id === 'complex-illustration' ? 75 : 100)
  }

  const handleClear = () => {
    setFileError('')
    setExportError('')
    setSvgCode('')
    setFileName('graphic.svg')
  }

  const handleWidthChange = (raw: string) => {
    const val = Math.max(1, Math.min(8192, Math.round(Number(raw) || 1)))
    setCustomWidth(val)
    if (lockRatio && parsed.ok && parsed.resolvedWidth > 0 && parsed.resolvedHeight > 0) {
      const ratio = parsed.resolvedHeight / parsed.resolvedWidth
      setCustomHeight(Math.max(1, Math.round(val * ratio)))
    }
  }

  const handleHeightChange = (raw: string) => {
    const val = Math.max(1, Math.min(8192, Math.round(Number(raw) || 1)))
    setCustomHeight(val)
    if (lockRatio && parsed.ok && parsed.resolvedWidth > 0 && parsed.resolvedHeight > 0) {
      const ratio = parsed.resolvedWidth / parsed.resolvedHeight
      setCustomWidth(Math.max(1, Math.round(val * ratio)))
    }
  }

  const handleResetDimensions = () => {
    if (!parsed.ok) return
    setCustomWidth(Math.max(1, Math.round(parsed.resolvedWidth)))
    setCustomHeight(Math.max(1, Math.round(parsed.resolvedHeight)))
  }

  const exportOutputDims = computeExportDimensions(customWidth, customHeight, exportScale)

  const handleExportPng = async () => {
    if (!parsed.ok || isExporting) return
    setExportError('')
    setIsExporting(true)
    try {
      const { blob, width, height } = await renderSvgToPngBlob(
        parsed.sanitizedSvg,
        customWidth,
        customHeight,
        exportScale
      )
      const baseName = fileName.replace(/\.svg$/i, '') || 'graphic'
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${baseName}-${width}x${height}.png`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      setExportError(ui.exportPngFailed)
    } finally {
      setIsExporting(false)
    }
  }

  const handleDownloadSvg = () => {
    if (!svgCode.trim()) return
    const downloadName = fileName.toLowerCase().endsWith('.svg') ? fileName : `${fileName}.svg`
    downloadFile(svgCode, downloadName, 'image/svg+xml;charset=utf-8')
  }

  const securityTotal = parsed.ok
    ? parsed.security.strippedScripts + parsed.security.strippedEventAttrs + parsed.security.strippedJsUrls
    : 0

  const previewDisplayWidth = parsed.ok ? Math.max(1, Math.round(parsed.resolvedWidth * (zoom / 100))) : 0
  const previewDisplayHeight = parsed.ok ? Math.max(1, Math.round(parsed.resolvedHeight * (zoom / 100))) : 0

  return (
    <ToolPage>
      <div
        className="flex flex-col gap-6 relative"
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {/* Drag-and-drop overlay */}
        {isDragging && (
          <div className="fixed inset-0 z-50 bg-brand-600/15 backdrop-blur-sm flex items-center justify-center p-6 pointer-events-none">
            <div className="bg-white dark:bg-gray-900 border-2 border-dashed border-brand-500 rounded-2xl px-10 py-8 shadow-2xl flex flex-col items-center gap-3">
              <Upload className="w-10 h-10 text-brand-500 animate-bounce" />
              <p className="text-base font-semibold text-gray-900 dark:text-gray-100">{ui.dropActiveHint}</p>
            </div>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept=".svg,image/svg+xml"
          className="hidden"
          onChange={e => {
            const f = e.target.files?.[0]
            if (f) void loadSvgFile(f)
            e.target.value = ''
          }}
        />

        {/* Top Action & Template Bar */}
        <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 dark:text-gray-400 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-brand-500" />
              {ui.examplesTitle}:
            </span>
            {SVG_EXAMPLES.map(ex => (
              <button
                key={ex.id}
                type="button"
                onClick={() => handleSelectExample(ex.id)}
                className="btn-secondary btn-sm"
              >
                {ui.exampleLabels[ex.id]}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="btn-secondary btn-sm"
            >
              <Upload className="w-3.5 h-3.5" />
              {ui.importBtn}
            </button>
            <CopyButton text={svgCode} label={ui.copySvgBtn} />
            <button
              type="button"
              onClick={handleDownloadSvg}
              disabled={!svgCode.trim()}
              className="btn-secondary btn-sm"
            >
              <Download className="w-3.5 h-3.5" />
              {ui.downloadSvgBtn}
            </button>
            <button
              type="button"
              onClick={handleClear}
              disabled={!svgCode}
              className="btn-ghost btn-sm text-gray-500"
            >
              <Eraser className="w-3.5 h-3.5" />
              {ui.clearBtn}
            </button>
          </div>
        </div>

        {fileError && (
          <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{fileError}</span>
          </div>
        )}

        {/* Side-by-side Code & Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {/* Left: SVG Code Editor */}
          <div className="card p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Code2 className="w-4 h-4 text-brand-500" />
                <span className="text-sm font-semibold">{ui.codeTitle}</span>
              </div>
              <span className="text-xs text-gray-400 dark:text-gray-500 truncate max-w-[260px]" title={ui.dropHint}>
                {ui.dropHint}
              </span>
            </div>

            <textarea
              value={svgCode}
              onChange={e => {
                setFileError('')
                setExportError('')
                setSvgCode(e.target.value)
              }}
              placeholder={ui.codePlaceholder}
              spellCheck={false}
              className="editor-area flex-1 min-h-[380px] resize-y text-xs leading-relaxed"
            />

            {/* Validation Error Banner */}
            {parsedError && parsedError.code !== 'EMPTY_INPUT' && (
              <div className="rounded-lg border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="font-semibold">
                    {ui.errorTitle} · {ui.errorCodes[parsedError.code]}
                  </div>
                  <div className="mt-0.5 font-mono break-all opacity-90">{parsedError.message}</div>
                </div>
              </div>
            )}

            {/* Security Sanitization Notice */}
            {parsedSuccess && securityTotal > 0 && (
              <div className="rounded-lg border border-amber-200 dark:border-amber-900/70 bg-amber-50 dark:bg-amber-950/40 p-3 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>
                  {ui.securityNotice
                    .replace('{scripts}', String(parsedSuccess.security.strippedScripts))
                    .replace('{events}', String(parsedSuccess.security.strippedEventAttrs))
                    .replace('{urls}', String(parsedSuccess.security.strippedJsUrls))}
                </span>
              </div>
            )}
          </div>

          {/* Right: Live Preview + Controls */}
          <div className="card p-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4 text-brand-500" />
                  <span className="text-sm font-semibold">{ui.previewTitle}</span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{ui.previewSubtitle}</p>
              </div>

              {/* Background Switcher */}
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-gray-500 dark:text-gray-400 mr-1">{ui.bgLabel}:</span>
                {(['checkerboard', 'white', 'black'] as const).map(mode => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setBgMode(mode)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                      bgMode === mode
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                    }`}
                  >
                    {ui.bgLabels[mode]}
                  </button>
                ))}
              </div>
            </div>

            {/* Zoom Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800/60 border">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-gray-600 dark:text-gray-300">{ui.zoomLabel}:</span>
                <button
                  type="button"
                  onClick={() => setZoom(z => clampZoom(z - 25))}
                  disabled={zoom <= SVG_ZOOM_MIN}
                  className="btn-icon p-1"
                  aria-label="Zoom out"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <input
                  type="range"
                  min={SVG_ZOOM_MIN}
                  max={SVG_ZOOM_MAX}
                  step={5}
                  value={zoom}
                  onChange={e => setZoom(clampZoom(Number(e.target.value)))}
                  className="w-24 sm:w-32 accent-brand-600 cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => setZoom(z => clampZoom(z + 25))}
                  disabled={zoom >= SVG_ZOOM_MAX}
                  className="btn-icon p-1"
                  aria-label="Zoom in"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <span className="text-xs font-mono font-semibold w-11 text-right">{zoom}%</span>
              </div>

              <div className="flex flex-wrap items-center gap-1">
                {SVG_ZOOM_PRESETS.map(preset => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setZoom(preset)}
                    className={`px-2 py-0.5 rounded text-xs font-mono transition-colors ${
                      zoom === preset
                        ? 'bg-brand-600 text-white'
                        : 'bg-white dark:bg-gray-900 border text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                    }`}
                  >
                    {preset}%
                  </button>
                ))}
              </div>
            </div>

            {/* Canvas / Viewport */}
            <div
              className="flex-1 min-h-[300px] max-h-[480px] rounded-xl border overflow-auto flex items-center justify-center p-6"
              style={
                bgMode === 'checkerboard'
                  ? CHECKERBOARD_STYLE
                  : { backgroundColor: bgMode === 'white' ? '#ffffff' : '#0b0f19' }
              }
            >
              {parsed.ok && previewBlobUrl ? (
                <img
                  src={previewBlobUrl}
                  alt="SVG Preview"
                  style={{
                    width: `${previewDisplayWidth}px`,
                    height: `${previewDisplayHeight}px`,
                    maxWidth: 'none',
                  }}
                  className="block flex-shrink-0 select-none"
                />
              ) : (
                <div
                  className={`flex flex-col items-center gap-2 text-center max-w-xs ${
                    bgMode === 'black' ? 'text-gray-400' : 'text-gray-500'
                  }`}
                >
                  <ImageIcon className="w-10 h-10 opacity-40" />
                  <span className="text-xs">{ui.emptyPreview}</span>
                </div>
              )}
            </div>

            {/* Metadata Grid */}
            {parsed.ok && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <div className="rounded-lg border bg-gray-50 dark:bg-gray-800/50 px-3 py-2">
                  <div className="text-gray-400 dark:text-gray-500">{ui.metaViewBox}</div>
                  <div className="font-mono font-semibold mt-0.5 truncate" title={parsed.viewBox?.raw ?? ui.metaNone}>
                    {parsed.viewBox ? parsed.viewBox.raw : ui.metaNone}
                  </div>
                </div>
                <div className="rounded-lg border bg-gray-50 dark:bg-gray-800/50 px-3 py-2">
                  <div className="text-gray-400 dark:text-gray-500">{ui.metaDimensions}</div>
                  <div className="font-mono font-semibold mt-0.5">
                    {Math.round(parsed.resolvedWidth)} × {Math.round(parsed.resolvedHeight)} px
                  </div>
                </div>
                <div className="rounded-lg border bg-gray-50 dark:bg-gray-800/50 px-3 py-2">
                  <div className="text-gray-400 dark:text-gray-500">{ui.metaElements}</div>
                  <div className="font-mono font-semibold mt-0.5">{parsed.elementCount}</div>
                </div>
                <div className="rounded-lg border bg-gray-50 dark:bg-gray-800/50 px-3 py-2">
                  <div className="text-gray-400 dark:text-gray-500">{ui.metaSize}</div>
                  <div className="font-mono font-semibold mt-0.5">{formatFileSize(parsed.byteSize)}</div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Resize & Export Panel */}
        <div className="card p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileCode2 className="w-4 h-4 text-brand-500" />
              <span className="text-sm font-semibold">{ui.exportTitle}</span>
            </div>
            {parsed.ok && (
              <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                {ui.outputSizeLabel}: {exportOutputDims.width} × {exportOutputDims.height} px
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-end gap-4">
            <div className="w-32">
              <label className="label text-xs">{ui.exportWidthLabel}</label>
              <input
                type="number"
                min={1}
                max={8192}
                value={customWidth}
                onChange={e => handleWidthChange(e.target.value)}
                disabled={!parsed.ok}
                className="input-field font-mono"
              />
            </div>

            <div className="w-32">
              <label className="label text-xs">{ui.exportHeightLabel}</label>
              <input
                type="number"
                min={1}
                max={8192}
                value={customHeight}
                onChange={e => handleHeightChange(e.target.value)}
                disabled={!parsed.ok}
                className="input-field font-mono"
              />
            </div>

            <button
              type="button"
              onClick={() => setLockRatio(v => !v)}
              disabled={!parsed.ok}
              className={`btn btn-sm border ${
                lockRatio
                  ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                  : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'
              }`}
            >
              {lockRatio ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
              {ui.lockRatioLabel}
            </button>

            <button
              type="button"
              onClick={handleResetDimensions}
              disabled={!parsed.ok}
              className="btn-secondary btn-sm"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {ui.resetDimsBtn}
            </button>

            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-gray-700 dark:text-gray-300">{ui.scaleLabel}</span>
              <div className="flex items-center gap-1.5">
                {SVG_EXPORT_SCALES.map(scale => (
                  <button
                    key={scale}
                    type="button"
                    onClick={() => setExportScale(scale)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold border transition-colors ${
                      exportScale === scale
                        ? 'border-brand-600 bg-brand-600 text-white'
                        : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                    }`}
                  >
                    {scale}x
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={handleExportPng}
                disabled={!parsed.ok || isExporting}
                className="btn-primary"
              >
                <Download className="w-4 h-4" />
                {isExporting
                  ? ui.exportingBtn
                  : `${ui.exportPngBtn} (${exportOutputDims.width}×${exportOutputDims.height})`}
              </button>
              <button
                type="button"
                onClick={handleDownloadSvg}
                disabled={!svgCode.trim()}
                className="btn-secondary"
              >
                <Download className="w-4 h-4" />
                {ui.downloadSvgBtn}
              </button>
            </div>
          </div>

          {exportError && (
            <div className="error-text">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{exportError}</span>
            </div>
          )}
        </div>
      </div>
    </ToolPage>
  )
}
