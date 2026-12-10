import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Code2,
  Download,
  Eraser,
  Eye,
  FileCheck2,
  Gauge,
  Minimize2,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Upload,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import { downloadFile, formatFileSize } from '../../lib/utils'
import {
  SVG_OPTIMIZER_EXAMPLES,
  SVG_PRECISION_OPTIONS,
  optimizeSvg,
  type SvgOptimizeError,
  type SvgOptimizeLevel,
  type SvgOptimizeOptions,
  type SvgOptimizeSuccess,
  type SvgPrecision,
  type SvgValidationErrorCode,
} from '../../lib/svgOptimizer'

interface UiCopy {
  examplesTitle: string
  exampleLabels: Record<'simple-icon' | 'complex-illustration', string>
  importBtn: string
  clearBtn: string
  copyResultBtn: string
  downloadBtn: string
  dropHint: string
  dropActiveHint: string
  invalidFileType: string
  levelLabel: string
  levelSafe: string
  levelSafeDesc: string
  levelAggressive: string
  levelAggressiveDesc: string
  precisionLabel: string
  precisionUnit: string
  optionsTitle: string
  optComments: string
  optWhitespace: string
  optEmptyAttrs: string
  optDefaultAttrs: string
  optRoundNumbers: string
  optMetadata: string
  optUnusedDefs: string
  optCompressPaths: string
  statOriginal: string
  statOptimized: string
  statSaved: string
  statRatio: string
  statElements: string
  breakdownTitle: string
  bdComments: string
  bdWhitespace: string
  bdEmptyAttrs: string
  bdDefaultAttrs: string
  bdRounded: string
  bdMetadata: string
  bdUnusedDefs: string
  bdPaths: string
  securityNotice: string
  inputTitle: string
  inputPlaceholder: string
  outputTitle: string
  outputEmpty: string
  previewTitle: string
  previewHint: string
  bgLabels: Record<'checkerboard' | 'white' | 'black', string>
  errorTitle: string
  errorCodes: Record<SvgValidationErrorCode, string>
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    examplesTitle: '示例模板',
    exampleLabels: {
      'simple-icon': '简单图标',
      'complex-illustration': '复杂插画（含注释与冗余）',
    },
    importBtn: '导入 .svg 文件',
    clearBtn: '清空',
    copyResultBtn: '复制优化结果',
    downloadBtn: '下载优化 SVG',
    dropHint: '支持直接粘贴代码、点击导入或拖拽 .svg 文件至此',
    dropActiveHint: '松开鼠标以导入 SVG 文件',
    invalidFileType: '请选择有效的 .svg 或 XML 文本文件。',
    levelLabel: '优化级别',
    levelSafe: '安全模式',
    levelSafeDesc: '保留结构与 defs，安全清理注释/空白/默认与空属性',
    levelAggressive: '激进模式',
    levelAggressiveDesc: '额外移除 metadata、未引用 defs 并压缩 path 数据空格',
    precisionLabel: '数值精度',
    precisionUnit: '位小数',
    optionsTitle: '优化选项',
    optComments: '删除注释',
    optWhitespace: '合并空白与换行',
    optEmptyAttrs: '删除空属性',
    optDefaultAttrs: '删除默认属性',
    optRoundNumbers: '精简数值精度',
    optMetadata: '删除 metadata',
    optUnusedDefs: '删除未引用 defs',
    optCompressPaths: '压缩 path 数据空格',
    statOriginal: '优化前体积',
    statOptimized: '优化后体积',
    statSaved: '节省体积',
    statRatio: '压缩率',
    statElements: '元素节点',
    breakdownTitle: '优化明细',
    bdComments: '移除注释',
    bdWhitespace: '清理空白',
    bdEmptyAttrs: '移除空属性',
    bdDefaultAttrs: '移除默认属性',
    bdRounded: '精简数值',
    bdMetadata: '移除 metadata',
    bdUnusedDefs: '移除未引用 defs',
    bdPaths: '压缩 path',
    securityNotice: '已自动安全剥离 {scripts} 个 <script>、{events} 个 on* 事件属性、{urls} 处危险链接',
    inputTitle: '原始 SVG 代码',
    inputPlaceholder: '粘贴或拖入 <svg>...</svg> 源码，右侧将实时生成瘦身后的 SVG...',
    outputTitle: '优化后 SVG 代码',
    outputEmpty: '在左侧输入有效 SVG 后将在此显示优化结果',
    previewTitle: '优化后安全预览',
    previewHint: '用于核对压缩后视觉效果（已剥离脚本与危险事件）',
    bgLabels: {
      checkerboard: '棋盘格',
      white: '白底',
      black: '黑底',
    },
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
    copyResultBtn: 'Copy Optimized',
    downloadBtn: 'Download SVG',
    dropHint: 'Paste SVG code, click Import, or drag & drop a .svg file here',
    dropActiveHint: 'Drop the .svg file to optimize it',
    invalidFileType: 'Please select a valid .svg or XML text file.',
    levelLabel: 'Optimization Level',
    levelSafe: 'Safe',
    levelSafeDesc: 'Strips comments, whitespace, empty & default attrs without dropping defs',
    levelAggressive: 'Aggressive',
    levelAggressiveDesc: 'Also removes <metadata>, unreferenced <defs>, and compresses path data',
    precisionLabel: 'Precision',
    precisionUnit: 'decimals',
    optionsTitle: 'Optimization Rules',
    optComments: 'Remove comments',
    optWhitespace: 'Collapse whitespace',
    optEmptyAttrs: 'Remove empty attrs',
    optDefaultAttrs: 'Remove default attrs',
    optRoundNumbers: 'Round numbers',
    optMetadata: 'Remove <metadata>',
    optUnusedDefs: 'Prune unused <defs>',
    optCompressPaths: 'Compress path data',
    statOriginal: 'Original Size',
    statOptimized: 'Optimized Size',
    statSaved: 'Bytes Saved',
    statRatio: 'Compression',
    statElements: 'Elements',
    breakdownTitle: 'Optimization Breakdown',
    bdComments: 'Comments',
    bdWhitespace: 'Whitespace',
    bdEmptyAttrs: 'Empty attrs',
    bdDefaultAttrs: 'Default attrs',
    bdRounded: 'Rounded nums',
    bdMetadata: 'Metadata',
    bdUnusedDefs: 'Unused defs',
    bdPaths: 'Paths',
    securityNotice: 'Sanitized {scripts} <script> tag(s), {events} on* handler(s), {urls} unsafe URL(s)',
    inputTitle: 'Original SVG',
    inputPlaceholder: 'Paste or drop <svg>...</svg> markup here for instant optimization...',
    outputTitle: 'Optimized SVG',
    outputEmpty: 'Enter valid SVG on the left to view the optimized output here',
    previewTitle: 'Optimized SVG Preview',
    previewHint: 'Visual verification after optimization (scripts & unsafe handlers stripped)',
    bgLabels: {
      checkerboard: 'Checkerboard',
      white: 'White',
      black: 'Black',
    },
    errorTitle: 'SVG Parse Error',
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
      'complex-illustration': 'リッチイラスト（冗長属性あり）',
    },
    importBtn: '.svg を読み込む',
    clearBtn: 'クリア',
    copyResultBtn: '最適化結果をコピー',
    downloadBtn: '最適化 SVG 保存',
    dropHint: 'コードを貼り付けるか、クリックまたはドラッグ＆ドロップで .svg を読み込みます',
    dropActiveHint: 'ドロップして SVG ファイルを最適化する',
    invalidFileType: '有効な .svg または XML ファイルを選択してください。',
    levelLabel: '最適化レベル',
    levelSafe: 'セーフ',
    levelSafeDesc: 'コメント・空白・空属性・デフォルト属性を安全に削除',
    levelAggressive: 'アグレッシブ',
    levelAggressiveDesc: 'metadata や未使用 defs の削除、path データの空白圧縮も実行',
    precisionLabel: '数値精度',
    precisionUnit: '桁',
    optionsTitle: '最適化オプション',
    optComments: 'コメント削除',
    optWhitespace: '空白・改行の圧縮',
    optEmptyAttrs: '空属性を削除',
    optDefaultAttrs: 'デフォルト属性を削除',
    optRoundNumbers: '数値の丸め',
    optMetadata: 'metadata を削除',
    optUnusedDefs: '未使用 defs を削除',
    optCompressPaths: 'path データを圧縮',
    statOriginal: '最適化前',
    statOptimized: '最適化後',
    statSaved: '削減サイズ',
    statRatio: '圧縮率',
    statElements: '要素数',
    breakdownTitle: '最適化の内訳',
    bdComments: 'コメント削除',
    bdWhitespace: '空白整理',
    bdEmptyAttrs: '空属性',
    bdDefaultAttrs: '既定属性',
    bdRounded: '数値丸め',
    bdMetadata: 'metadata',
    bdUnusedDefs: '未使用 defs',
    bdPaths: 'path 圧縮',
    securityNotice: '<script> {scripts}件、on* 属性 {events}件、危険な URL {urls}件を自動除去しました',
    inputTitle: '元の SVG コード',
    inputPlaceholder: '<svg>...</svg> コードを貼り付けるかファイルをドロップしてください...',
    outputTitle: '最適化後の SVG コード',
    outputEmpty: '左側に有効な SVG を入力すると、ここに最適化結果が表示されます',
    previewTitle: '最適化後プレビュー',
    previewHint: '圧縮後の見た目を安全に確認できます（script / 危険属性は除去済み）',
    bgLabels: {
      checkerboard: '市松模様',
      white: '白',
      black: '黒',
    },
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

export default function SvgOptimizer() {
  const { language } = useI18n()
  const ui = UI_COPY[language] ?? UI_COPY['zh-CN']

  const [svgInput, setSvgInput] = useState<string>(SVG_OPTIMIZER_EXAMPLES[1].code)
  const [fileName, setFileName] = useState<string>('illustration.svg')
  const [level, setLevel] = useState<SvgOptimizeLevel>('safe')
  const [precision, setPrecision] = useState<SvgPrecision>(2)

  const [removeComments, setRemoveComments] = useState(true)
  const [collapseWhitespace, setCollapseWhitespace] = useState(true)
  const [removeEmptyAttrs, setRemoveEmptyAttrs] = useState(true)
  const [removeDefaultAttrs, setRemoveDefaultAttrs] = useState(true)
  const [roundNumbers, setRoundNumbers] = useState(true)
  const [removeMetadata, setRemoveMetadata] = useState(false)
  const [removeUnusedDefs, setRemoveUnusedDefs] = useState(false)
  const [compressPaths, setCompressPaths] = useState(false)

  const [bgMode, setBgMode] = useState<'checkerboard' | 'white' | 'black'>('checkerboard')
  const [isDragging, setIsDragging] = useState(false)
  const [fileError, setFileError] = useState('')

  const fileInputRef = useRef<HTMLInputElement>(null)
  const dragDepthRef = useRef(0)

  const handleSelectLevel = (nextLevel: SvgOptimizeLevel) => {
    setLevel(nextLevel)
    const isAgg = nextLevel === 'aggressive'
    setRemoveMetadata(isAgg)
    setRemoveUnusedDefs(isAgg)
    setCompressPaths(isAgg)
  }

  const options: SvgOptimizeOptions = useMemo(
    () => ({
      level,
      precision,
      removeComments,
      collapseWhitespace,
      removeEmptyAttrs,
      removeDefaultAttrs,
      roundNumbers,
      removeMetadata,
      removeUnusedDefs,
      compressPaths,
    }),
    [
      level,
      precision,
      removeComments,
      collapseWhitespace,
      removeEmptyAttrs,
      removeDefaultAttrs,
      roundNumbers,
      removeMetadata,
      removeUnusedDefs,
      compressPaths,
    ]
  )

  const result = useMemo(() => optimizeSvg(svgInput, options), [svgInput, options])
  const success: SvgOptimizeSuccess | null = result.ok ? (result as SvgOptimizeSuccess) : null
  const parseError: SvgOptimizeError | null = result.ok ? null : (result as SvgOptimizeError)

  const previewUrl = useMemo(() => {
    if (!success) return ''
    const blob = new Blob([success.optimizedSvg], { type: 'image/svg+xml;charset=utf-8' })
    return URL.createObjectURL(blob)
  }, [success])

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const loadSvgFile = useCallback(
    async (file: File) => {
      setFileError('')
      const lower = file.name.toLowerCase()
      const isSvgMime =
        file.type === 'image/svg+xml' || file.type === 'text/xml' || file.type === 'application/xml'
      if (!lower.endsWith('.svg') && !isSvgMime) {
        setFileError(ui.invalidFileType)
        return
      }
      try {
        const text = await file.text()
        setSvgInput(text)
        setFileName(lower.endsWith('.svg') ? file.name : `${file.name}.svg`)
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
    if (dragDepthRef.current === 0) setIsDragging(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    dragDepthRef.current = 0
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) void loadSvgFile(file)
  }

  const handleSelectExample = (id: 'simple-icon' | 'complex-illustration') => {
    const found = SVG_OPTIMIZER_EXAMPLES.find(ex => ex.id === id)
    if (!found) return
    setFileError('')
    setSvgInput(found.code)
    setFileName(id === 'simple-icon' ? 'icon.svg' : 'illustration.svg')
  }

  const handleClear = () => {
    setFileError('')
    setSvgInput('')
    setFileName('optimized.svg')
  }

  const handleDownload = () => {
    if (!success) return
    const base = fileName.replace(/\.svg$/i, '') || 'optimized'
    downloadFile(success.optimizedSvg, `${base}.min.svg`, 'image/svg+xml;charset=utf-8')
  }

  const securityTotal = success
    ? success.stats.strippedScripts + success.stats.strippedEventAttrs + success.stats.strippedJsUrls
    : 0

  return (
    <ToolPage>
      <div
        className="flex flex-col gap-6 relative"
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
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
            {SVG_OPTIMIZER_EXAMPLES.map(ex => (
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
            <CopyButton text={success?.optimizedSvg ?? ''} label={ui.copyResultBtn} />
            <button
              type="button"
              onClick={handleDownload}
              disabled={!success}
              className="btn-primary btn-sm"
            >
              <Download className="w-3.5 h-3.5" />
              {ui.downloadBtn}
            </button>
            <button
              type="button"
              onClick={handleClear}
              disabled={!svgInput}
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

        {/* Optimization Settings Panel */}
        <div className="card p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Level Selector */}
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 dark:text-gray-300">
                <SlidersHorizontal className="w-3.5 h-3.5 text-brand-500" />
                {ui.levelLabel}:
              </span>
              <div className="inline-flex rounded-lg border p-0.5 bg-gray-50 dark:bg-gray-800/70">
                <button
                  type="button"
                  onClick={() => handleSelectLevel('safe')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    level === 'safe'
                      ? 'bg-white dark:bg-gray-900 text-brand-600 dark:text-brand-400 shadow-sm'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                  }`}
                >
                  {ui.levelSafe}
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectLevel('aggressive')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    level === 'aggressive'
                      ? 'bg-white dark:bg-gray-900 text-amber-600 dark:text-amber-400 shadow-sm'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                  }`}
                >
                  {ui.levelAggressive}
                </button>
              </div>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {level === 'safe' ? ui.levelSafeDesc : ui.levelAggressiveDesc}
              </span>
            </div>

            {/* Precision Selector */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">{ui.precisionLabel}:</span>
              <div className="inline-flex items-center gap-1">
                {SVG_PRECISION_OPTIONS.map(p => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPrecision(p)}
                    className={`px-2.5 py-1 rounded-md text-xs font-mono border transition-colors ${
                      precision === p
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 font-semibold'
                        : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
              <span className="text-xs text-gray-400 dark:text-gray-500">{ui.precisionUnit}</span>
            </div>
          </div>

          {/* Individual Toggles */}
          <div className="pt-3 border-t border-gray-100 dark:border-gray-800 flex flex-wrap gap-x-5 gap-y-2.5 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={removeComments}
                onChange={e => setRemoveComments(e.target.checked)}
                className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
              />
              <span>{ui.optComments}</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={collapseWhitespace}
                onChange={e => setCollapseWhitespace(e.target.checked)}
                className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
              />
              <span>{ui.optWhitespace}</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={removeEmptyAttrs}
                onChange={e => setRemoveEmptyAttrs(e.target.checked)}
                className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
              />
              <span>{ui.optEmptyAttrs}</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={removeDefaultAttrs}
                onChange={e => setRemoveDefaultAttrs(e.target.checked)}
                className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
              />
              <span>{ui.optDefaultAttrs}</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={roundNumbers}
                onChange={e => setRoundNumbers(e.target.checked)}
                className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
              />
              <span>{ui.optRoundNumbers}</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer select-none text-amber-700 dark:text-amber-300">
              <input
                type="checkbox"
                checked={removeMetadata}
                onChange={e => setRemoveMetadata(e.target.checked)}
                className="rounded border-gray-300 text-amber-600 focus:ring-amber-500"
              />
              <span>{ui.optMetadata}</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer select-none text-amber-700 dark:text-amber-300">
              <input
                type="checkbox"
                checked={removeUnusedDefs}
                onChange={e => setRemoveUnusedDefs(e.target.checked)}
                className="rounded border-gray-300 text-amber-600 focus:ring-amber-500"
              />
              <span>{ui.optUnusedDefs}</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer select-none text-amber-700 dark:text-amber-300">
              <input
                type="checkbox"
                checked={compressPaths}
                onChange={e => setCompressPaths(e.target.checked)}
                className="rounded border-gray-300 text-amber-600 focus:ring-amber-500"
              />
              <span>{ui.optCompressPaths}</span>
            </label>
          </div>
        </div>

        {/* Compression Metrics & Breakdown */}
        {success && (
          <div className="card p-5 flex flex-col gap-4">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="rounded-xl border bg-gray-50 dark:bg-gray-800/50 px-3.5 py-2.5">
                <div className="text-xs text-gray-500 dark:text-gray-400">{ui.statOriginal}</div>
                <div className="text-base font-mono font-bold mt-0.5">
                  {formatFileSize(success.originalBytes)}
                </div>
                <div className="text-[11px] text-gray-400 font-mono">{success.originalBytes} B</div>
              </div>
              <div className="rounded-xl border bg-gray-50 dark:bg-gray-800/50 px-3.5 py-2.5">
                <div className="text-xs text-gray-500 dark:text-gray-400">{ui.statOptimized}</div>
                <div className="text-base font-mono font-bold text-brand-600 dark:text-brand-400 mt-0.5">
                  {formatFileSize(success.optimizedBytes)}
                </div>
                <div className="text-[11px] text-gray-400 font-mono">{success.optimizedBytes} B</div>
              </div>
              <div className="rounded-xl border bg-gray-50 dark:bg-gray-800/50 px-3.5 py-2.5">
                <div className="text-xs text-gray-500 dark:text-gray-400">{ui.statSaved}</div>
                <div className="text-base font-mono font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {success.savedBytes >= 0 ? `-${formatFileSize(success.savedBytes)}` : `+${formatFileSize(-success.savedBytes)}`}
                </div>
                <div className="text-[11px] text-gray-400 font-mono">{success.savedBytes} B</div>
              </div>
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-3.5 py-2.5">
                <div className="text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                  <Gauge className="w-3.5 h-3.5" />
                  {ui.statRatio}
                </div>
                <div className="text-base font-mono font-bold text-emerald-700 dark:text-emerald-300 mt-0.5">
                  {success.compressionRatio}%
                </div>
              </div>
              <div className="rounded-xl border bg-gray-50 dark:bg-gray-800/50 px-3.5 py-2.5">
                <div className="text-xs text-gray-500 dark:text-gray-400">{ui.statElements}</div>
                <div className="text-base font-mono font-bold mt-0.5">{success.elementCount}</div>
              </div>
            </div>

            {/* Optimization Breakdown Pills */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 font-semibold text-gray-500 dark:text-gray-400 mr-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                {ui.breakdownTitle}:
              </span>
              <span className="px-2.5 py-1 rounded-full bg-gray-100 dark:bg-gray-800 font-mono">
                {ui.bdComments}: <strong>{success.stats.removedComments}</strong>
              </span>
              <span className="px-2.5 py-1 rounded-full bg-gray-100 dark:bg-gray-800 font-mono">
                {ui.bdWhitespace}: <strong>{success.stats.collapsedWhitespace}</strong>
              </span>
              <span className="px-2.5 py-1 rounded-full bg-gray-100 dark:bg-gray-800 font-mono">
                {ui.bdEmptyAttrs}: <strong>{success.stats.removedEmptyAttrs}</strong>
              </span>
              <span className="px-2.5 py-1 rounded-full bg-gray-100 dark:bg-gray-800 font-mono">
                {ui.bdDefaultAttrs}: <strong>{success.stats.removedDefaultAttrs}</strong>
              </span>
              <span className="px-2.5 py-1 rounded-full bg-gray-100 dark:bg-gray-800 font-mono">
                {ui.bdRounded}: <strong>{success.stats.roundedNumbers}</strong>
              </span>
              <span className="px-2.5 py-1 rounded-full bg-gray-100 dark:bg-gray-800 font-mono">
                {ui.bdMetadata}: <strong>{success.stats.removedMetadata}</strong>
              </span>
              <span className="px-2.5 py-1 rounded-full bg-gray-100 dark:bg-gray-800 font-mono">
                {ui.bdUnusedDefs}: <strong>{success.stats.removedUnusedDefs}</strong>
              </span>
              <span className="px-2.5 py-1 rounded-full bg-gray-100 dark:bg-gray-800 font-mono">
                {ui.bdPaths}: <strong>{success.stats.compressedPaths}</strong>
              </span>
            </div>

            {securityTotal > 0 && (
              <div className="rounded-lg border border-amber-200 dark:border-amber-900/70 bg-amber-50 dark:bg-amber-950/40 p-3 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>
                  {ui.securityNotice
                    .replace('{scripts}', String(success.stats.strippedScripts))
                    .replace('{events}', String(success.stats.strippedEventAttrs))
                    .replace('{urls}', String(success.stats.strippedJsUrls))}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Side-by-side Original & Optimized SVG Code */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {/* Left: Input SVG */}
          <div className="card p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Code2 className="w-4 h-4 text-brand-500" />
                <span className="text-sm font-semibold">{ui.inputTitle}</span>
              </div>
              <span className="text-xs text-gray-400 dark:text-gray-500 truncate max-w-[260px]" title={ui.dropHint}>
                {ui.dropHint}
              </span>
            </div>

            <textarea
              value={svgInput}
              onChange={e => {
                setFileError('')
                setSvgInput(e.target.value)
              }}
              placeholder={ui.inputPlaceholder}
              spellCheck={false}
              className="editor-area flex-1 min-h-[360px] resize-y text-xs leading-relaxed"
            />

            {parseError && parseError.code !== 'EMPTY_INPUT' && (
              <div className="rounded-lg border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="font-semibold">
                    {ui.errorTitle} · {ui.errorCodes[parseError.code]}
                  </div>
                  <div className="mt-0.5 font-mono break-all opacity-90">{parseError.message}</div>
                </div>
              </div>
            )}
          </div>

          {/* Right: Optimized SVG */}
          <div className="card p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Minimize2 className="w-4 h-4 text-emerald-500" />
                <span className="text-sm font-semibold">{ui.outputTitle}</span>
              </div>
              {success && (
                <span className="inline-flex items-center gap-1 text-xs font-mono text-emerald-600 dark:text-emerald-400">
                  <FileCheck2 className="w-3.5 h-3.5" />
                  {success.optimizedBytes} B (-{success.compressionRatio}%)
                </span>
              )}
            </div>

            <textarea
              value={success ? success.optimizedSvg : ''}
              readOnly
              placeholder={ui.outputEmpty}
              spellCheck={false}
              className="editor-area flex-1 min-h-[360px] resize-y text-xs leading-relaxed bg-gray-50/70 dark:bg-gray-900/70"
            />
          </div>
        </div>

        {/* Visual Verification Preview */}
        {success && previewUrl && (
          <div className="card p-5 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4 text-brand-500" />
                  <span className="text-sm font-semibold">{ui.previewTitle}</span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{ui.previewHint}</p>
              </div>
              <div className="flex items-center gap-1.5">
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

            <div
              className="min-h-[180px] max-h-[320px] rounded-xl border overflow-auto flex items-center justify-center p-6"
              style={
                bgMode === 'checkerboard'
                  ? CHECKERBOARD_STYLE
                  : { backgroundColor: bgMode === 'white' ? '#ffffff' : '#0b0f19' }
              }
            >
              <img
                src={previewUrl}
                alt="Optimized SVG Preview"
                className="max-h-[260px] max-w-full object-contain select-none"
              />
            </div>
          </div>
        )}
      </div>
    </ToolPage>
  )
}
