import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
} from 'react'
import {
  ArrowLeftRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileText,
  GitCompareArrows,
  Info,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { ToolGuide } from '../../components/ToolGuide'
import { useI18n } from '../../components/I18nProvider'
import { copyToClipboard, downloadFile } from '../../lib/utils'
import {
  DEFAULT_DIFF_OPTIONS,
  DiffMode,
  DiffOptions,
  DiffRow,
  DiffSegment,
  buildDiffSummaryText,
  computeDiff,
  getDiffSamples,
} from '../../lib/diffChecker'

function renderSegments(segments: DiffSegment[] | null, fallbackText: string | null) {
  if (!segments) {
    return fallbackText && fallbackText.length > 0 ? fallbackText : '\u00A0'
  }
  if (segments.length === 0) {
    return '\u00A0'
  }
  return segments.map((seg, idx) => {
    if (seg.type === 'removed') {
      return (
        <mark
          key={idx}
          className="bg-red-200/90 dark:bg-red-800/70 text-red-950 dark:text-red-100 rounded px-0.5"
        >
          {seg.text}
        </mark>
      )
    }
    if (seg.type === 'added') {
      return (
        <mark
          key={idx}
          className="bg-green-200/90 dark:bg-green-800/70 text-green-950 dark:text-green-100 rounded px-0.5"
        >
          {seg.text}
        </mark>
      )
    }
    return <span key={idx}>{seg.text}</span>
  })
}

export default function DiffChecker() {
  const { language } = useI18n()
  const [leftText, setLeftText] = useState('')
  const [rightText, setRightText] = useState('')
  const [options, setOptions] = useState<DiffOptions>(DEFAULT_DIFF_OPTIONS)
  const [activeHunkIndex, setActiveHunkIndex] = useState<number>(0)
  const [copiedSummary, setCopiedSummary] = useState(false)
  const [dragSide, setDragSide] = useState<'left' | 'right' | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)

  const leftFileInputRef = useRef<HTMLInputElement | null>(null)
  const rightFileInputRef = useRef<HTMLInputElement | null>(null)
  const rowRefs = useRef<Map<number, HTMLDivElement>>(new Map())

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        modeLabel: 'Compare Mode',
        modeLine: 'Line by Line',
        modeWord: 'Word by Word',
        ignoreTrailing: 'Ignore Trailing Whitespace',
        ignoreCase: 'Ignore Case',
        ignoreEmpty: 'Ignore Empty Lines',
        samplesLabel: 'Samples:',
        sampleCode: 'Sample 1: Code Change',
        sampleCopy: 'Sample 2: Copy Edit',
        swap: 'Swap Sides',
        clear: 'Clear',
        copySummary: 'Copy Diff Summary',
        copiedSummary: 'Summary Copied',
        exportTxt: 'Export Report .txt',
        leftLabel: 'Original Text',
        rightLabel: 'Modified Text',
        leftPlaceholder: 'Paste original text here, or drag & drop a .txt file...',
        rightPlaceholder: 'Paste modified text here, or drag & drop a .txt file...',
        uploadTxt: 'Import .txt',
        dropHint: 'Drop .txt file to load',
        fileTypeError: 'Please upload or drop a plain text (.txt) file.',
        linesUnit: 'lines',
        charsUnit: 'chars',
        addedLabel: 'Added',
        removedLabel: 'Removed',
        modifiedLabel: 'Modified',
        unchangedLabel: 'Unchanged',
        similarityLabel: 'Similarity',
        prevDiff: 'Previous Diff',
        nextDiff: 'Next Diff',
        noDiffs: '0 / 0',
        resultTitle: 'Side-by-Side Comparison',
        emptyTitle: 'Ready to Compare',
        emptyNotice:
          'Enter or paste text into both panels above, drag & drop .txt files, or load one of the 2 quick samples to inspect line-by-line or word-by-word differences.',
        identicalTitle: 'No Differences Found',
        identicalNotice:
          'Both texts are identical under the current comparison options.',
        reportTitle: 'DevToolBox Text Diff Report',
        optionsLabel: 'Options',
        optionsNone: 'None',
      }
    }

    if (language === 'ja-JP') {
      return {
        modeLabel: '比較モード',
        modeLine: '行単位比較',
        modeWord: '単語単位比較',
        ignoreTrailing: '行末の空白を無視',
        ignoreCase: '大文字・小文字を無視',
        ignoreEmpty: '空行を無視',
        samplesLabel: 'サンプル：',
        sampleCode: '例 1：コード変更',
        sampleCopy: '例 2：文章修正',
        swap: '左右を入れ替え',
        clear: 'クリア',
        copySummary: '差分サマリーをコピー',
        copiedSummary: 'コピー済み',
        exportTxt: 'レポート .txt 出力',
        leftLabel: '元のテキスト',
        rightLabel: '変更後のテキスト',
        leftPlaceholder: '元のテキストを貼り付け、または .txt ファイルをドロップ...',
        rightPlaceholder: '変更後のテキストを貼り付け、または .txt ファイルをドロップ...',
        uploadTxt: '.txt 読込',
        dropHint: '.txt ファイルをドロップして読み込み',
        fileTypeError: 'プレーンテキスト（.txt）ファイルを選択またはドロップしてください。',
        linesUnit: '行',
        charsUnit: '文字',
        addedLabel: '追加',
        removedLabel: '削除',
        modifiedLabel: '変更',
        unchangedLabel: '一致',
        similarityLabel: '類似度',
        prevDiff: '前の差分',
        nextDiff: '次の差分',
        noDiffs: '0 / 0',
        resultTitle: '並べて比較結果',
        emptyTitle: 'テキストを入力してください',
        emptyNotice:
          '左右の入力欄にテキストを貼り付けるか、.txt ファイルをドロップ、または上の 2 つのサンプルから差分比較を開始できます。',
        identicalTitle: '差分はありません',
        identicalNotice: '現在の比較オプションでは、左右のテキストは完全に一致しています。',
        reportTitle: 'DevToolBox テキスト差分レポート',
        optionsLabel: 'オプション',
        optionsNone: 'なし',
      }
    }

    return {
      modeLabel: '对比模式',
      modeLine: '按行对比',
      modeWord: '按词对比',
      ignoreTrailing: '忽略行尾空白',
      ignoreCase: '忽略大小写',
      ignoreEmpty: '忽略空行',
      samplesLabel: '示例：',
      sampleCode: '示例 1：代码修改',
      sampleCopy: '示例 2：文案修改',
      swap: '交换左右',
      clear: '清空',
      copySummary: '复制差异摘要',
      copiedSummary: '已复制摘要',
      exportTxt: '导出差异报告 .txt',
      leftLabel: '原始文本',
      rightLabel: '修改后文本',
      leftPlaceholder: '在此粘贴原始文本，或拖入 .txt 文件...',
      rightPlaceholder: '在此粘贴修改后文本，或拖入 .txt 文件...',
      uploadTxt: '导入 .txt',
      dropHint: '松开鼠标导入 .txt 文件',
      fileTypeError: '仅支持导入或拖入纯文本（.txt）文件。',
      linesUnit: '行',
      charsUnit: '字符',
      addedLabel: '新增',
      removedLabel: '删除',
      modifiedLabel: '修改',
      unchangedLabel: '未变',
      similarityLabel: '相似度',
      prevDiff: '上一处差异',
      nextDiff: '下一处差异',
      noDiffs: '0 / 0',
      resultTitle: '并排差异对比',
      emptyTitle: '等待输入文本',
      emptyNotice:
        '请在上方左右栏粘贴需要对比的文本、拖入 .txt 文件，或点击上方 2 个示例按钮快速体验行级与词级对比。',
      identicalTitle: '两段文本完全相同',
      identicalNotice: '在当前对比选项下，左右两段文本内容完全一致，未检测到差异。',
      reportTitle: 'DevToolBox 文本差异对比报告',
      optionsLabel: '对比选项',
      optionsNone: '无',
    }
  }, [language])

  const diffResult = useMemo(
    () => computeDiff(leftText, rightText, options),
    [leftText, rightText, options]
  )

  useEffect(() => {
    if (diffResult.hunkStartRowIds.length === 0) {
      setActiveHunkIndex(0)
    } else if (activeHunkIndex >= diffResult.hunkStartRowIds.length) {
      setActiveHunkIndex(0)
    }
  }, [diffResult.hunkStartRowIds.length, activeHunkIndex])

  const jumpToHunk = useCallback(
    (targetIndex: number) => {
      const total = diffResult.hunkStartRowIds.length
      if (total === 0) return
      const normalized = ((targetIndex % total) + total) % total
      setActiveHunkIndex(normalized)
      const rowId = diffResult.hunkStartRowIds[normalized]
      const el = rowRefs.current.get(rowId)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
    },
    [diffResult.hunkStartRowIds]
  )

  const handleModeChange = (mode: DiffMode) => {
    setOptions((prev) => ({ ...prev, mode }))
  }

  const handleLoadSample = (kind: 'code' | 'copy') => {
    const samples = getDiffSamples(language)
    const sample = samples[kind]
    setLeftText(sample.left)
    setRightText(sample.right)
    setActiveHunkIndex(0)
    setFileError(null)
  }

  const handleSwap = () => {
    setLeftText(rightText)
    setRightText(leftText)
    setActiveHunkIndex(0)
  }

  const handleClear = () => {
    setLeftText('')
    setRightText('')
    setActiveHunkIndex(0)
    setFileError(null)
  }

  const summaryText = useMemo(
    () =>
      buildDiffSummaryText(diffResult, options, {
        title: ui.reportTitle,
        modeLabel: ui.modeLabel,
        modeValue: options.mode === 'line' ? ui.modeLine : ui.modeWord,
        optionsLabel: ui.optionsLabel,
        optionsNone: ui.optionsNone,
        optionTrimTrailing: ui.ignoreTrailing,
        optionIgnoreCase: ui.ignoreCase,
        optionIgnoreEmpty: ui.ignoreEmpty,
        similarityLabel: ui.similarityLabel,
        addedLabel: ui.addedLabel,
        removedLabel: ui.removedLabel,
        modifiedLabel: ui.modifiedLabel,
        unchangedLabel: ui.unchangedLabel,
        identicalNotice: ui.identicalNotice,
        emptyNotice: ui.emptyNotice,
      }),
    [diffResult, options, ui]
  )

  const handleCopySummary = async () => {
    if (diffResult.isEmpty) return
    const ok = await copyToClipboard(summaryText)
    if (ok) {
      setCopiedSummary(true)
      setTimeout(() => setCopiedSummary(false), 2000)
    }
  }

  const handleExportReport = () => {
    if (diffResult.isEmpty) return
    downloadFile(summaryText, 'diff-report.txt', 'text/plain;charset=utf-8')
  }

  const loadTxtFile = useCallback(
    async (file: File, side: 'left' | 'right') => {
      const isTextFile =
        file.name.toLowerCase().endsWith('.txt') ||
        file.type === 'text/plain' ||
        file.type.startsWith('text/')
      if (!isTextFile) {
        setFileError(ui.fileTypeError)
        return
      }
      const content = await file.text()
      setFileError(null)
      if (side === 'left') {
        setLeftText(content)
      } else {
        setRightText(content)
      }
    },
    [ui.fileTypeError]
  )

  const handleDrop = async (e: DragEvent<HTMLDivElement>, side: 'left' | 'right') => {
    e.preventDefault()
    e.stopPropagation()
    setDragSide(null)
    const file = e.dataTransfer.files?.[0]
    if (file) {
      await loadTxtFile(file, side)
    }
  }

  const handleDragOver = (e: DragEvent<HTMLDivElement>, side: 'left' | 'right') => {
    e.preventDefault()
    e.stopPropagation()
    if (dragSide !== side) {
      setDragSide(side)
    }
  }

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setDragSide(null)
  }

  const countLines = (text: string) => (text === '' ? 0 : text.replace(/\r\n?/g, '\n').split('\n').length)

  const setRowRef = useCallback((rowId: number, el: HTMLDivElement | null) => {
    if (el) {
      rowRefs.current.set(rowId, el)
    } else {
      rowRefs.current.delete(rowId)
    }
  }, [])

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Toolbar & Options */}
        <div className="card p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Compare Mode */}
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {ui.modeLabel}
              </span>
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 p-0.5 bg-gray-50 dark:bg-gray-800/70">
                <button
                  type="button"
                  onClick={() => handleModeChange('line')}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                    options.mode === 'line'
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  {ui.modeLine}
                </button>
                <button
                  type="button"
                  onClick={() => handleModeChange('word')}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                    options.mode === 'word'
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  {ui.modeWord}
                </button>
              </div>

              {/* Filter Options */}
              <div className="flex flex-wrap items-center gap-4 text-xs text-gray-700 dark:text-gray-300">
                <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={options.ignoreTrailingWhitespace}
                    onChange={(e) =>
                      setOptions((prev) => ({
                        ...prev,
                        ignoreTrailingWhitespace: e.target.checked,
                      }))
                    }
                    className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
                  />
                  <span>{ui.ignoreTrailing}</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={options.ignoreCase}
                    onChange={(e) =>
                      setOptions((prev) => ({
                        ...prev,
                        ignoreCase: e.target.checked,
                      }))
                    }
                    className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
                  />
                  <span>{ui.ignoreCase}</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={options.ignoreEmptyLines}
                    onChange={(e) =>
                      setOptions((prev) => ({
                        ...prev,
                        ignoreEmptyLines: e.target.checked,
                      }))
                    }
                    className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
                  />
                  <span>{ui.ignoreEmpty}</span>
                </label>
              </div>
            </div>

            {/* Samples */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-gray-500 dark:text-gray-400 inline-flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-brand-500" />
                {ui.samplesLabel}
              </span>
              <button
                type="button"
                onClick={() => handleLoadSample('code')}
                className="btn-secondary btn-sm"
              >
                {ui.sampleCode}
              </button>
              <button
                type="button"
                onClick={() => handleLoadSample('copy')}
                className="btn-secondary btn-sm"
              >
                {ui.sampleCopy}
              </button>
            </div>
          </div>

          <div className="border-t border-gray-100 dark:border-gray-800 pt-3 flex flex-wrap items-center justify-between gap-3">
            {/* Stats */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="badge bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300">
                +{diffResult.stats.addedLines} {ui.addedLabel}
              </span>
              <span className="badge bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300">
                -{diffResult.stats.removedLines} {ui.removedLabel}
              </span>
              <span className="badge bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                ~{diffResult.stats.modifiedLines} {ui.modifiedLabel}
              </span>
              <span className="badge bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                ={diffResult.stats.unchangedLines} {ui.unchangedLabel}
              </span>
              <span className="badge bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
                {ui.similarityLabel}: {diffResult.isEmpty ? '—' : `${diffResult.stats.similarity}%`}
              </span>
            </div>

            {/* Utility Actions & Diff Navigation */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70">
                <button
                  type="button"
                  onClick={() => jumpToHunk(activeHunkIndex - 1)}
                  disabled={diffResult.stats.diffHunks === 0}
                  className="btn-ghost btn-sm rounded-r-none border-r border-gray-200 dark:border-gray-700"
                  title={ui.prevDiff}
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                  <span>{ui.prevDiff}</span>
                </button>
                <span className="px-2.5 text-xs font-mono text-gray-600 dark:text-gray-300">
                  {diffResult.stats.diffHunks > 0
                    ? `${activeHunkIndex + 1} / ${diffResult.stats.diffHunks}`
                    : ui.noDiffs}
                </span>
                <button
                  type="button"
                  onClick={() => jumpToHunk(activeHunkIndex + 1)}
                  disabled={diffResult.stats.diffHunks === 0}
                  className="btn-ghost btn-sm rounded-l-none border-l border-gray-200 dark:border-gray-700"
                  title={ui.nextDiff}
                >
                  <span>{ui.nextDiff}</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleSwap}
                disabled={diffResult.isEmpty}
                className="btn-secondary btn-sm"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>{ui.swap}</span>
              </button>
              <button
                type="button"
                onClick={handleClear}
                disabled={diffResult.isEmpty}
                className="btn-secondary btn-sm"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{ui.clear}</span>
              </button>
              <button
                type="button"
                onClick={handleCopySummary}
                disabled={diffResult.isEmpty}
                className="btn-secondary btn-sm"
              >
                {copiedSummary ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-green-500" />
                    <span className="text-green-600 dark:text-green-400">{ui.copiedSummary}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>{ui.copySummary}</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleExportReport}
                disabled={diffResult.isEmpty}
                className="btn-primary btn-sm"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{ui.exportTxt}</span>
              </button>
            </div>
          </div>
        </div>

        {fileError && (
          <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 py-2.5 text-sm text-red-700 dark:text-red-300 flex items-center gap-2">
            <Info className="w-4 h-4 flex-shrink-0" />
            <span>{fileError}</span>
          </div>
        )}

        {/* Dual Input Panels */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Left Input */}
          <div
            onDragOver={(e) => handleDragOver(e, 'left')}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, 'left')}
            className={`card p-4 flex flex-col gap-2.5 relative transition-colors ${
              dragSide === 'left'
                ? 'border-brand-500 ring-2 ring-brand-500/30 bg-brand-50/40 dark:bg-brand-950/20'
                : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-red-500" />
                <span className="text-sm font-semibold">{ui.leftLabel}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {countLines(leftText)} {ui.linesUnit} · {leftText.length} {ui.charsUnit}
                </span>
                <input
                  ref={leftFileInputRef}
                  type="file"
                  accept=".txt,text/plain"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) void loadTxtFile(file, 'left')
                    e.target.value = ''
                  }}
                />
                <button
                  type="button"
                  onClick={() => leftFileInputRef.current?.click()}
                  className="btn-ghost btn-sm"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{ui.uploadTxt}</span>
                </button>
              </div>
            </div>
            <textarea
              value={leftText}
              onChange={(e) => setLeftText(e.target.value)}
              placeholder={ui.leftPlaceholder}
              spellCheck={false}
              className="editor-area min-h-[220px] resize-y"
            />
            {dragSide === 'left' && (
              <div className="pointer-events-none absolute inset-0 rounded-xl bg-brand-500/10 flex items-center justify-center">
                <span className="px-3 py-1.5 rounded-lg bg-brand-600 text-white text-xs font-medium shadow">
                  {ui.dropHint}
                </span>
              </div>
            )}
          </div>

          {/* Right Input */}
          <div
            onDragOver={(e) => handleDragOver(e, 'right')}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, 'right')}
            className={`card p-4 flex flex-col gap-2.5 relative transition-colors ${
              dragSide === 'right'
                ? 'border-brand-500 ring-2 ring-brand-500/30 bg-brand-50/40 dark:bg-brand-950/20'
                : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-green-500" />
                <span className="text-sm font-semibold">{ui.rightLabel}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {countLines(rightText)} {ui.linesUnit} · {rightText.length} {ui.charsUnit}
                </span>
                <input
                  ref={rightFileInputRef}
                  type="file"
                  accept=".txt,text/plain"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) void loadTxtFile(file, 'right')
                    e.target.value = ''
                  }}
                />
                <button
                  type="button"
                  onClick={() => rightFileInputRef.current?.click()}
                  className="btn-ghost btn-sm"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{ui.uploadTxt}</span>
                </button>
              </div>
            </div>
            <textarea
              value={rightText}
              onChange={(e) => setRightText(e.target.value)}
              placeholder={ui.rightPlaceholder}
              spellCheck={false}
              className="editor-area min-h-[220px] resize-y"
            />
            {dragSide === 'right' && (
              <div className="pointer-events-none absolute inset-0 rounded-xl bg-brand-500/10 flex items-center justify-center">
                <span className="px-3 py-1.5 rounded-lg bg-brand-600 text-white text-xs font-medium shadow">
                  {ui.dropHint}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Comparison Output */}
        <div className="card overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-800 bg-gray-50/80 dark:bg-gray-900/80 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <GitCompareArrows className="w-4 h-4 text-brand-500" />
              <h2 className="text-sm font-semibold">{ui.resultTitle}</h2>
            </div>
            {!diffResult.isEmpty && (
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {options.mode === 'line' ? ui.modeLine : ui.modeWord}
              </span>
            )}
          </div>

          {diffResult.isEmpty ? (
            <div className="p-8 text-center flex flex-col items-center gap-2 text-gray-500 dark:text-gray-400">
              <GitCompareArrows className="w-8 h-8 text-gray-300 dark:text-gray-600" />
              <div className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {ui.emptyTitle}
              </div>
              <p className="text-xs max-w-xl leading-relaxed">{ui.emptyNotice}</p>
            </div>
          ) : (
            <>
              {diffResult.isIdentical && (
                <div className="px-4 py-3 bg-green-50 dark:bg-green-950/30 border-b border-green-200 dark:border-green-900/60 flex items-center gap-2.5 text-sm text-green-800 dark:text-green-200">
                  <CheckCircle2 className="w-4 h-4 text-green-600 dark:text-green-400 flex-shrink-0" />
                  <div>
                    <span className="font-semibold">{ui.identicalTitle}: </span>
                    <span className="text-xs sm:text-sm">{ui.identicalNotice}</span>
                  </div>
                </div>
              )}

              {diffResult.rows.length > 0 && (
                <div className="overflow-x-auto max-h-[560px] overflow-y-auto">
                  <div className="min-w-[680px] font-mono text-xs sm:text-[13px] leading-6 divide-y divide-gray-100 dark:divide-gray-800/80">
                    {/* Column Headers */}
                    <div className="grid grid-cols-2 bg-gray-100/80 dark:bg-gray-800/60 text-gray-500 dark:text-gray-400 text-xs font-sans font-medium sticky top-0 z-10 border-b border-gray-200 dark:border-gray-800">
                      <div className="px-3 py-1.5 border-r border-gray-200 dark:border-gray-800">
                        {ui.leftLabel}
                      </div>
                      <div className="px-3 py-1.5">{ui.rightLabel}</div>
                    </div>

                    {diffResult.rows.map((row: DiffRow) => {
                      const isActiveHunk =
                        row.hunkIndex !== null && row.hunkIndex === activeHunkIndex

                      const leftCellClass =
                        row.type === 'removed'
                          ? 'bg-red-50 dark:bg-red-950/40 border-l-4 border-l-red-500 text-red-900 dark:text-red-200'
                          : row.type === 'modified'
                            ? 'bg-red-50/75 dark:bg-red-950/30 border-l-4 border-l-amber-500 text-gray-900 dark:text-gray-100'
                            : row.type === 'added'
                              ? 'bg-gray-50/80 dark:bg-gray-900/50 border-l-4 border-l-transparent text-gray-400 dark:text-gray-600'
                              : 'border-l-4 border-l-transparent text-gray-800 dark:text-gray-200'

                      const rightCellClass =
                        row.type === 'added'
                          ? 'bg-green-50 dark:bg-green-950/40 border-l-4 border-l-green-500 text-green-900 dark:text-green-200'
                          : row.type === 'modified'
                            ? 'bg-green-50/75 dark:bg-green-950/30 border-l-4 border-l-amber-500 text-gray-900 dark:text-gray-100'
                            : row.type === 'removed'
                              ? 'bg-gray-50/80 dark:bg-gray-900/50 border-l-4 border-l-transparent text-gray-400 dark:text-gray-600'
                              : 'border-l-4 border-l-transparent text-gray-800 dark:text-gray-200'

                      const leftMarker =
                        row.type === 'removed' ? '-' : row.type === 'modified' ? '~' : ' '
                      const rightMarker =
                        row.type === 'added' ? '+' : row.type === 'modified' ? '~' : ' '

                      return (
                        <div
                          key={row.id}
                          ref={(el) => setRowRef(row.id, el)}
                          className={`grid grid-cols-2 ${
                            isActiveHunk ? 'ring-1 ring-inset ring-brand-500/60' : ''
                          }`}
                        >
                          {/* Left Side */}
                          <div
                            className={`flex items-stretch border-r border-gray-200 dark:border-gray-800 ${leftCellClass}`}
                          >
                            <span className="w-11 flex-shrink-0 px-2 py-0.5 text-right select-none text-gray-400 dark:text-gray-500 border-r border-gray-200/70 dark:border-gray-800/70">
                              {row.leftLineNumber ?? ''}
                            </span>
                            <span
                              className={`w-6 flex-shrink-0 text-center py-0.5 select-none font-semibold ${
                                row.type === 'removed'
                                  ? 'text-red-600 dark:text-red-400'
                                  : row.type === 'modified'
                                    ? 'text-amber-600 dark:text-amber-400'
                                    : 'text-gray-400'
                              }`}
                            >
                              {leftMarker}
                            </span>
                            <div className="flex-1 px-2 py-0.5 whitespace-pre-wrap break-all">
                              {row.type === 'added'
                                ? '\u00A0'
                                : renderSegments(row.leftSegments, row.leftText)}
                            </div>
                          </div>

                          {/* Right Side */}
                          <div className={`flex items-stretch ${rightCellClass}`}>
                            <span className="w-11 flex-shrink-0 px-2 py-0.5 text-right select-none text-gray-400 dark:text-gray-500 border-r border-gray-200/70 dark:border-gray-800/70">
                              {row.rightLineNumber ?? ''}
                            </span>
                            <span
                              className={`w-6 flex-shrink-0 text-center py-0.5 select-none font-semibold ${
                                row.type === 'added'
                                  ? 'text-green-600 dark:text-green-400'
                                  : row.type === 'modified'
                                    ? 'text-amber-600 dark:text-amber-400'
                                    : 'text-gray-400'
                              }`}
                            >
                              {rightMarker}
                            </span>
                            <div className="flex-1 px-2 py-0.5 whitespace-pre-wrap break-all">
                              {row.type === 'removed'
                                ? '\u00A0'
                                : renderSegments(row.rightSegments, row.rightText)}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
      <ToolGuide toolId="diff-checker" />
    </ToolPage>
  )
}
