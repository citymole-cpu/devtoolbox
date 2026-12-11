import { useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import { marked } from 'marked'
import {
  AlertCircle,
  AlignCenter,
  AlignLeft,
  AlignRight,
  Columns3,
  Download,
  Eye,
  FileCode2,
  FileSpreadsheet,
  Info,
  Sparkles,
  Table2,
  Trash2,
  Upload,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import { downloadFile } from '../../lib/utils'
import {
  CSV_TO_MARKDOWN_SAMPLES,
  csvToMarkdownTable,
  type CsvDelimiterOption,
  type CsvToMarkdownTableErrorInfo,
  type MarkdownAlignment,
} from '../../lib/csvToMarkdownTable'

const EMPTY_VALUE_PRESETS = [
  { value: '', labelKey: 'emptyBlank' as const },
  { value: '-', label: '-' },
  { value: 'N/A', label: 'N/A' },
  { value: 'null', label: 'null' },
  { value: '—', label: '—' },
]

function sanitizePreviewHtml(rawHtml: string): string {
  return rawHtml
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, '$1="#"')
}

export default function CsvToMarkdownTable() {
  const { language } = useI18n()
  const [input, setInput] = useState(CSV_TO_MARKDOWN_SAMPLES[0].csv)
  const [hasHeader, setHasHeader] = useState(true)
  const [skipEmptyLines, setSkipEmptyLines] = useState(true)
  const [escapeSpecialChars, setEscapeSpecialChars] = useState(true)
  const [autoColumnWidth, setAutoColumnWidth] = useState(true)
  const [delimiter, setDelimiter] = useState<CsvDelimiterOption>('auto')
  const [defaultAlignment, setDefaultAlignment] = useState<MarkdownAlignment>('left')
  const [columnAlignments, setColumnAlignments] = useState<Record<number, MarkdownAlignment>>({})
  const [emptyPreset, setEmptyPreset] = useState<string>('')
  const [customEmptyValue, setCustomEmptyValue] = useState<string>('')
  const [isDragging, setIsDragging] = useState(false)
  const [dropError, setDropError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const effectiveEmptyValue = emptyPreset === '__custom__' ? customEmptyValue : emptyPreset

  const ui = useMemo(() => {
    const formatErrorTitle = (err: CsvToMarkdownTableErrorInfo): string => {
      if (language === 'en-US') {
        switch (err.code) {
          case 'UNCLOSED_QUOTE':
            return 'Unclosed Quote'
          case 'INVALID_QUOTE':
            return 'Invalid Quote Usage'
          case 'NO_DATA':
            return 'No Data Rows'
          default:
            return 'CSV Parse Error'
        }
      }
      if (language === 'ja-JP') {
        switch (err.code) {
          case 'UNCLOSED_QUOTE':
            return '閉じられていない引用符'
          case 'INVALID_QUOTE':
            return '不正な引用符'
          case 'NO_DATA':
            return 'データ行がありません'
          default:
            return 'CSV 解析エラー'
        }
      }
      switch (err.code) {
        case 'UNCLOSED_QUOTE':
          return '引号未闭合'
        case 'INVALID_QUOTE':
          return '非法的引号格式'
        case 'NO_DATA':
          return '无可转换数据行'
        default:
          return 'CSV 解析错误'
      }
    }

    const formatErrorDesc = (err: CsvToMarkdownTableErrorInfo): string => {
      if (language === 'en-US') {
        if (err.code === 'UNCLOSED_QUOTE') {
          return 'A quoted CSV field was not closed before the end of input. Check matching double quotes ("").'
        }
        if (err.code === 'INVALID_QUOTE') {
          return 'Unexpected trailing characters after a closing double quote, or unescaped quote inside a quoted field.'
        }
        if (err.code === 'NO_DATA') {
          return 'All lines in the CSV are empty or contain only whitespace.'
        }
        return err.message
      }
      if (language === 'ja-JP') {
        if (err.code === 'UNCLOSED_QUOTE') {
          return '引用符で囲まれたフィールドが閉じられていません。ダブルクォート（""）の対応を確認してください。'
        }
        if (err.code === 'INVALID_QUOTE') {
          return '閉じ引用符の後ろに不正な文字があるか、引用符のエスケープ（""）が正しくありません。'
        }
        if (err.code === 'NO_DATA') {
          return 'CSV に有効なデータ行がありません（すべて空行です）。'
        }
        return err.message
      }
      if (err.code === 'UNCLOSED_QUOTE') {
        return '检测到双引号字段未闭合，请检查引号是否成对或内部双引号是否已转义为 ""。'
      }
      if (err.code === 'INVALID_QUOTE') {
        return '闭合引号后存在非法字符，或字段内双引号未按 RFC 4180 转义为 ""。'
      }
      if (err.code === 'NO_DATA') {
        return '当前 CSV 内容全为空行或空白字符，无法生成表格。'
      }
      return err.message
    }

    if (language === 'en-US') {
      return {
        formatErrorTitle,
        formatErrorDesc,
        generatedHeaderPrefix: 'Column',
        delimiterLabel: 'Delimiter',
        delimAuto: 'Auto',
        delimComma: 'Comma (,)',
        delimSemicolon: 'Semicolon (;)',
        delimTab: 'Tab (\\t)',
        delimPipe: 'Pipe (|)',
        hasHeaderLabel: 'First row as header',
        skipEmptyLabel: 'Skip empty lines',
        escapeLabel: 'Escape | & newlines (<br>)',
        autoWidthLabel: 'Auto column width',
        emptyValueLabel: 'Empty cell fill',
        emptyBlank: '(Empty)',
        emptyCustom: 'Custom...',
        emptyCustomPlaceholder: 'e.g. - or N/A',
        globalAlignmentLabel: 'All columns',
        perColumnAlignmentTitle: 'Per-Column Alignment',
        alignLeft: 'Left',
        alignCenter: 'Center',
        alignRight: 'Right',
        resetColumnAlignments: 'Reset all',
        samplesLabel: 'Samples:',
        sampleSales: 'Sales Data',
        sampleSchedule: 'Class Schedule',
        importCsv: 'Import .csv',
        clear: 'Clear',
        copy: 'Copy Markdown',
        download: 'Download .md',
        inputTitle: 'CSV Input',
        outputTitle: 'Markdown Table Source',
        previewTitle: 'Rendered Table Preview',
        dropHint: 'Drop .csv file here',
        inputPlaceholder:
          'Paste CSV content exported from Excel / Numbers / database, or drag & drop a .csv file here...',
        outputPlaceholder: 'Generated Markdown table will appear here...',
        previewPlaceholder: 'Rendered Markdown table preview will appear here once valid CSV is entered...',
        emptyNotice: 'Input is empty. Paste CSV text, drop a .csv file, or load a sample template above.',
        fileTypeError: 'Please drop or select a .csv / .tsv / UTF-8 plain text file.',
        lineCol: (line: number, col: number | null) =>
          col !== null ? `Line ${line}, Column ${col}` : `Line ${line}`,
        linesUnit: 'lines',
        charsUnit: 'chars',
        rowsLabel: 'rows',
        colsLabel: 'cols',
        skippedLabel: (n: number) => `${n} blank skipped`,
        delimiterTag: (d: string) => (d === '\t' ? 'Tab' : d),
        featureHint:
          'Pure client-side CSV → Markdown table converter powered by PapaParse: handles quoted fields, embedded commas/newlines, escaped quotes (""), escapes pipes (\\|) & line breaks (<br>), supports header toggle, per-column alignment, empty-cell fill, and blank-line removal.',
      }
    }

    if (language === 'ja-JP') {
      return {
        formatErrorTitle,
        formatErrorDesc,
        generatedHeaderPrefix: '列',
        delimiterLabel: '区切り文字',
        delimAuto: '自動判定',
        delimComma: 'カンマ (,)',
        delimSemicolon: 'セミコロン (;)',
        delimTab: 'タブ (\\t)',
        delimPipe: 'パイプ (|)',
        hasHeaderLabel: '1行目をヘッダーにする',
        skipEmptyLabel: '空行をスキップ',
        escapeLabel: 'パイプ (|) と改行 (<br>) をエスケープ',
        autoWidthLabel: '列幅を自動調整',
        emptyValueLabel: '空セル補完',
        emptyBlank: '(空欄)',
        emptyCustom: 'カスタム...',
        emptyCustomPlaceholder: '例: - または N/A',
        globalAlignmentLabel: '一括揃え',
        perColumnAlignmentTitle: '列ごとの揃え設定',
        alignLeft: '左揃え',
        alignCenter: '中央',
        alignRight: '右揃え',
        resetColumnAlignments: '一括リセット',
        samplesLabel: 'サンプル:',
        sampleSales: '売上データ',
        sampleSchedule: '時間割',
        importCsv: '.csv を読込',
        clear: 'クリア',
        copy: 'Markdown をコピー',
        download: '.md をダウンロード',
        inputTitle: 'CSV 入力',
        outputTitle: 'Markdown テーブルソース',
        previewTitle: 'テーブル描画プレビュー',
        dropHint: '.csv ファイルをドロップ',
        inputPlaceholder:
          'Excel・Numbers・DB から出力した CSV を貼り付けるか、.csv ファイルをドロップ...',
        outputPlaceholder: '生成された Markdown テーブルがここに表示されます...',
        previewPlaceholder: '有効な CSV を入力すると、ここにレンダリング後のテーブルが表示されます...',
        emptyNotice: '入力が空です。CSV テキストを貼り付けるか、.csv ファイルをドロップ、または上のサンプルを選択してください。',
        fileTypeError: '.csv / .tsv / UTF-8 テキストファイルを選択してください。',
        lineCol: (line: number, col: number | null) =>
          col !== null ? `${line} 行目、${col} 列目` : `${line} 行目`,
        linesUnit: '行',
        charsUnit: '文字',
        rowsLabel: '行',
        colsLabel: '列',
        skippedLabel: (n: number) => `空行 ${n} 件除外`,
        delimiterTag: (d: string) => (d === '\t' ? 'Tab' : d),
        featureHint:
          'ブラウザ完結の CSV → Markdown テーブル変換ツール。引用符内のカンマ・改行・二重引用符（""）を正しく解析し、| と改行のエスケープ、1行目ヘッダー切替、列ごとの左/中央/右揃え、空セル補完、空行スキップに対応しています。',
      }
    }

    return {
      formatErrorTitle,
      formatErrorDesc,
      generatedHeaderPrefix: '列',
      delimiterLabel: '分隔符',
      delimAuto: '自动识别',
      delimComma: '逗号 (,)',
      delimSemicolon: '分号 (;)',
      delimTab: '制表符 (\\t)',
      delimPipe: '竖线 (|)',
      hasHeaderLabel: '首行作为表头',
      skipEmptyLabel: '去除空行',
      escapeLabel: '转义管道符 (|) 与换行 (<br>)',
      autoWidthLabel: '列宽自适应',
      emptyValueLabel: '空值填充',
      emptyBlank: '(留空)',
      emptyCustom: '自定义...',
      emptyCustomPlaceholder: '如 - 或 N/A',
      globalAlignmentLabel: '全局对齐',
      perColumnAlignmentTitle: '逐列对齐设置',
      alignLeft: '左对齐',
      alignCenter: '居中',
      alignRight: '右对齐',
      resetColumnAlignments: '全部重置',
      samplesLabel: '示例模板:',
      sampleSales: '销售数据',
      sampleSchedule: '课程表',
      importCsv: '导入 .csv',
      clear: '清空',
      copy: '复制 Markdown',
      download: '下载 .md',
      inputTitle: 'CSV 输入',
      outputTitle: 'Markdown 表格源码',
      previewTitle: '表格渲染实时预览',
      dropHint: '松开以导入 .csv 文件',
      inputPlaceholder: '在此粘贴 Excel / Numbers / 数据库导出的 CSV 内容，也支持直接拖入 .csv 文件...',
      outputPlaceholder: '生成的标准 Markdown 表格源码将显示在这里...',
      previewPlaceholder: '输入合法 CSV 后，此处将实时渲染出 Markdown 表格效果...',
      emptyNotice: '当前输入为空，请粘贴 CSV 文本、拖入 .csv 文件或点击上方示例模板一键填入。',
      fileTypeError: '请上传或拖入 .csv / .tsv / UTF-8 纯文本文件。',
      lineCol: (line: number, col: number | null) =>
        col !== null ? `第 ${line} 行，第 ${col} 列` : `第 ${line} 行`,
      linesUnit: '行',
      charsUnit: '字符',
      rowsLabel: '行',
      colsLabel: '列',
      skippedLabel: (n: number) => `已跳过 ${n} 空行`,
      delimiterTag: (d: string) => (d === '\t' ? 'Tab' : d),
      featureHint:
        '纯前端 CSV 转 Markdown 表格工具：基于 PapaParse 精准解析引号字段、内嵌逗号/换行与转义双引号（""），自动转义单元格内的管道符（\\|）与换行（<br>），支持首行表头开关、逐列左/中/右对齐、空值填充与自动去除空行。',
    }
  }, [language])

  const result = useMemo(
    () =>
      csvToMarkdownTable(input, {
        hasHeader,
        skipEmptyLines,
        escapeSpecialChars,
        autoColumnWidth,
        delimiter,
        alignment: defaultAlignment,
        columnAlignments,
        emptyValue: effectiveEmptyValue,
        generatedHeaderPrefix: ui.generatedHeaderPrefix,
      }),
    [
      input,
      hasHeader,
      skipEmptyLines,
      escapeSpecialChars,
      autoColumnWidth,
      delimiter,
      defaultAlignment,
      columnAlignments,
      effectiveEmptyValue,
      ui.generatedHeaderPrefix,
    ]
  )

  const previewHtml = useMemo(() => {
    if (!result.markdown) return ''
    const rendered = marked.parse(result.markdown, { gfm: true, breaks: false, async: false })
    return sanitizePreviewHtml(typeof rendered === 'string' ? rendered : '')
  }, [result.markdown])

  const isEmptyInput = input.trim().length === 0
  const hasPerColumnOverrides = Object.keys(columnAlignments).length > 0

  const handleGlobalAlignment = (align: MarkdownAlignment) => {
    setDefaultAlignment(align)
    setColumnAlignments({})
  }

  const handleColumnAlignment = (colIdx: number, align: MarkdownAlignment) => {
    setColumnAlignments(prev => ({
      ...prev,
      [colIdx]: align,
    }))
  }

  const handleDownload = () => {
    if (!result.markdown) return
    downloadFile(result.markdown, 'table.md', 'text/markdown;charset=utf-8')
  }

  const loadCsvFile = async (file: File) => {
    const lowerName = file.name.toLowerCase()
    const isCsvOrText =
      lowerName.endsWith('.csv') ||
      lowerName.endsWith('.tsv') ||
      lowerName.endsWith('.txt') ||
      file.type === 'text/csv' ||
      file.type === 'text/tab-separated-values' ||
      file.type === 'text/plain' ||
      file.type === 'application/vnd.ms-excel'

    if (!isCsvOrText) {
      setDropError(ui.fileTypeError)
      return
    }

    try {
      const content = await file.text()
      setDropError(null)
      setColumnAlignments({})
      setInput(content)
    } catch {
      setDropError(ui.fileTypeError)
    }
  }

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (file) await loadCsvFile(file)
  }

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    if (!isDragging) setIsDragging(true)
  }

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) await loadCsvFile(file)
  }

  const alignmentButtons: Array<{ value: MarkdownAlignment; label: string; icon: typeof AlignLeft }> = [
    { value: 'left', label: ui.alignLeft, icon: AlignLeft },
    { value: 'center', label: ui.alignCenter, icon: AlignCenter },
    { value: 'right', label: ui.alignRight, icon: AlignRight },
  ]

  return (
    <ToolPage
      title="CSV 转 Markdown 表格"
      description="纯前端将 CSV 解析转换为标准 Markdown 表格，支持引号字段、管道符转义、首行表头开关、逐列对齐、空值填充、空行过滤与实时预览"
    >
      <div className="card p-6 flex flex-col gap-6">
        {/* Options & Presets Bar */}
        <div className="p-4 bg-gray-50 dark:bg-gray-900/60 rounded-xl border flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            {/* Global Alignment Selector */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-gray-600 dark:text-gray-400 whitespace-nowrap">
                {ui.globalAlignmentLabel}
              </span>
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden bg-white dark:bg-gray-900">
                {alignmentButtons.map(({ value, label, icon: Icon }) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => handleGlobalAlignment(value)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      !hasPerColumnOverrides && defaultAlignment === value
                        ? 'bg-brand-600 text-white'
                        : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Delimiter Selector */}
            <div className="flex items-center gap-2">
              <label
                htmlFor="csv-delimiter-select"
                className="text-xs font-semibold text-gray-600 dark:text-gray-400 whitespace-nowrap"
              >
                {ui.delimiterLabel}
              </label>
              <select
                id="csv-delimiter-select"
                value={delimiter}
                onChange={e => setDelimiter(e.target.value as CsvDelimiterOption)}
                className="select-field py-1.5 text-xs"
              >
                <option value="auto">{ui.delimAuto}</option>
                <option value=",">{ui.delimComma}</option>
                <option value=";">{ui.delimSemicolon}</option>
                <option value={'\t'}>{ui.delimTab}</option>
                <option value="|">{ui.delimPipe}</option>
              </select>
            </div>

            {/* Empty Value Fill */}
            <div className="flex items-center gap-2 flex-wrap">
              <label
                htmlFor="csv-empty-value-select"
                className="text-xs font-semibold text-gray-600 dark:text-gray-400 whitespace-nowrap"
              >
                {ui.emptyValueLabel}
              </label>
              <select
                id="csv-empty-value-select"
                value={emptyPreset}
                onChange={e => setEmptyPreset(e.target.value)}
                className="select-field py-1.5 text-xs"
              >
                {EMPTY_VALUE_PRESETS.map(p => (
                  <option key={p.value} value={p.value}>
                    {'labelKey' in p && p.labelKey ? ui[p.labelKey] : p.label}
                  </option>
                ))}
                <option value="__custom__">{ui.emptyCustom}</option>
              </select>
              {emptyPreset === '__custom__' && (
                <input
                  type="text"
                  value={customEmptyValue}
                  onChange={e => setCustomEmptyValue(e.target.value)}
                  placeholder={ui.emptyCustomPlaceholder}
                  className="w-28 px-2.5 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500/40"
                />
              )}
            </div>
          </div>

          {/* Toggle Checkboxes */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 dark:text-gray-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={hasHeader}
                onChange={e => setHasHeader(e.target.checked)}
                className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
              />
              <span>{ui.hasHeaderLabel}</span>
            </label>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 dark:text-gray-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={skipEmptyLines}
                onChange={e => setSkipEmptyLines(e.target.checked)}
                className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
              />
              <span>{ui.skipEmptyLabel}</span>
            </label>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 dark:text-gray-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={escapeSpecialChars}
                onChange={e => setEscapeSpecialChars(e.target.checked)}
                className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
              />
              <span>{ui.escapeLabel}</span>
            </label>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 dark:text-gray-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoColumnWidth}
                onChange={e => setAutoColumnWidth(e.target.checked)}
                className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
              />
              <span>{ui.autoWidthLabel}</span>
            </label>
          </div>

          {/* Per-Column Alignment Strip */}
          {result.headers.length > 0 && (
            <div className="pt-3 border-t border-gray-200/80 dark:border-gray-800 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 dark:text-gray-400">
                  <Columns3 className="w-3.5 h-3.5" />
                  <span>{ui.perColumnAlignmentTitle}</span>
                  <span className="font-normal text-gray-400 dark:text-gray-500">
                    ({result.headers.length} {ui.colsLabel})
                  </span>
                </span>
                {hasPerColumnOverrides && (
                  <button
                    type="button"
                    onClick={() => setColumnAlignments({})}
                    className="text-xs font-medium text-brand-600 dark:text-brand-400 hover:underline"
                  >
                    {ui.resetColumnAlignments}
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {result.headers.map((header, colIdx) => {
                  const activeAlign = result.alignments[colIdx] ?? defaultAlignment
                  const displayName = header.trim() ? header : `#${colIdx + 1}`
                  return (
                    <div
                      key={`${colIdx}-${displayName}`}
                      className="inline-flex items-center gap-1.5 pl-2.5 pr-1 py-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs"
                    >
                      <span
                        className="font-mono text-gray-700 dark:text-gray-200 max-w-[120px] truncate"
                        title={displayName}
                      >
                        {displayName}
                      </span>
                      <div className="inline-flex rounded border border-gray-200 dark:border-gray-700 overflow-hidden">
                        {alignmentButtons.map(({ value, label, icon: Icon }) => (
                          <button
                            key={value}
                            type="button"
                            title={`${displayName}: ${label}`}
                            aria-label={`${displayName}: ${label}`}
                            aria-pressed={activeAlign === value}
                            onClick={() => handleColumnAlignment(colIdx, value)}
                            className={`p-1 transition-colors ${
                              activeAlign === value
                                ? 'bg-brand-600 text-white'
                                : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                            }`}
                          >
                            <Icon className="w-3 h-3" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Sample Presets & Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-gray-200/80 dark:border-gray-800">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {ui.samplesLabel}
              </span>
              <button
                type="button"
                onClick={() => {
                  setDropError(null)
                  setColumnAlignments({})
                  setHasHeader(true)
                  setInput(CSV_TO_MARKDOWN_SAMPLES[0].csv)
                }}
                className="btn-secondary btn-sm"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{ui.sampleSales}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDropError(null)
                  setColumnAlignments({})
                  setHasHeader(true)
                  setInput(CSV_TO_MARKDOWN_SAMPLES[1].csv)
                }}
                className="btn-secondary btn-sm"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{ui.sampleSchedule}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="btn-secondary btn-sm"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{ui.importCsv}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDropError(null)
                  setColumnAlignments({})
                  setInput('')
                }}
                disabled={!input}
                className="btn-secondary btn-sm"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{ui.clear}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <CopyButton text={result.markdown} label={ui.copy} />
              <button
                type="button"
                onClick={handleDownload}
                disabled={!result.markdown}
                className="btn-primary btn-sm"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{ui.download}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Empty Input Notice */}
        {isEmptyInput && (
          <div className="p-3.5 rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 flex items-center gap-2.5 text-sm">
            <Info className="w-4 h-4 flex-shrink-0" />
            <span>{ui.emptyNotice}</span>
          </div>
        )}

        {/* File Drop Error */}
        {dropError && (
          <div className="p-3.5 rounded-xl border border-red-200 dark:border-red-900 bg-red-50/70 dark:bg-red-950/30 text-red-700 dark:text-red-300 flex items-center gap-2.5 text-sm">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{dropError}</span>
          </div>
        )}

        {/* CSV Parse Error Banner */}
        {result.error && (
          <div
            role="alert"
            className="p-4 rounded-xl border border-red-200 dark:border-red-900 bg-red-50/70 dark:bg-red-950/30 text-red-700 dark:text-red-300 flex items-start gap-3"
          >
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div className="min-w-0 text-sm">
              <div className="font-semibold flex flex-wrap items-center gap-2">
                <span>{ui.formatErrorTitle(result.error)}</span>
                {result.error.line !== null && (
                  <span className="px-2 py-0.5 rounded bg-red-100 dark:bg-red-900/60 font-mono text-xs">
                    {ui.lineCol(result.error.line, result.error.column)}
                  </span>
                )}
              </div>
              <p className="mt-1 font-mono text-xs break-all opacity-90">
                {ui.formatErrorDesc(result.error)}
              </p>
              {result.error.snippet && (
                <pre className="mt-2 p-2.5 rounded-lg bg-red-100/70 dark:bg-red-950/60 font-mono text-xs overflow-x-auto leading-relaxed">
                  {result.error.snippet}
                </pre>
              )}
            </div>
          </div>
        )}

        {/* Responsive Dual Columns: Left CSV Input, Right Markdown Source + Rendered Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
          {/* Left: CSV Input Panel */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`relative p-4 rounded-xl border flex flex-col gap-2.5 transition-colors ${
              isDragging
                ? 'bg-brand-100/60 dark:bg-brand-900/30 border-brand-500 ring-2 ring-brand-500/30'
                : 'bg-brand-50/40 dark:bg-brand-950/15 border-brand-200/80 dark:border-brand-900'
            }`}
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label className="font-semibold text-brand-700 dark:text-brand-300 text-sm flex items-center gap-1.5">
                <FileSpreadsheet className="w-4 h-4" />
                <span>{ui.inputTitle}</span>
              </label>
              {input && (
                <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                  {input.split(/\r?\n/).length} {ui.linesUnit} · {input.length} {ui.charsUnit}
                </span>
              )}
            </div>
            <textarea
              value={input}
              onChange={e => {
                setDropError(null)
                setInput(e.target.value)
              }}
              placeholder={ui.inputPlaceholder}
              spellCheck={false}
              className="editor-area flex-1 min-h-[460px] bg-white dark:bg-gray-950"
            />
            {isDragging && (
              <div className="pointer-events-none absolute inset-0 rounded-xl bg-brand-500/10 backdrop-blur-[1px] flex flex-col items-center justify-center gap-2 text-brand-700 dark:text-brand-300 font-medium text-sm">
                <Upload className="w-6 h-6" />
                <span>{ui.dropHint}</span>
              </div>
            )}
          </div>

          {/* Right: Markdown Source + Rendered Preview */}
          <div className="flex flex-col gap-5 min-w-0">
            {/* Markdown Source Output Panel */}
            <div className="p-4 bg-emerald-50/40 dark:bg-emerald-950/15 rounded-xl border border-emerald-200/80 dark:border-emerald-900 flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <label className="font-semibold text-emerald-700 dark:text-emerald-300 text-sm flex items-center gap-1.5">
                  <FileCode2 className="w-4 h-4" />
                  <span>{ui.outputTitle}</span>
                </label>
                <div className="flex items-center gap-2 flex-wrap">
                  {result.stats && (
                    <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                      {result.stats.rows} {ui.rowsLabel} · {result.stats.columns} {ui.colsLabel}
                      {result.stats.skippedEmptyLines > 0 && ` · ${ui.skippedLabel(result.stats.skippedEmptyLines)}`}
                      {delimiter === 'auto' && ` · "${ui.delimiterTag(result.stats.delimiter)}"`}
                    </span>
                  )}
                  <CopyButton text={result.markdown} />
                </div>
              </div>
              <textarea
                value={result.markdown}
                readOnly
                placeholder={ui.outputPlaceholder}
                spellCheck={false}
                className="editor-area min-h-[240px] bg-white dark:bg-gray-950 whitespace-pre overflow-x-auto"
              />
            </div>

            {/* Rendered Markdown Table Preview Card */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 overflow-hidden flex-1 flex flex-col">
              <div className="px-4 py-2.5 border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/60 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-200">
                  <Eye className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                  <Table2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>{ui.previewTitle}</span>
                </div>
                {result.stats && (
                  <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                    {result.stats.rows} {ui.rowsLabel} × {result.stats.columns} {ui.colsLabel}
                  </span>
                )}
              </div>
              {previewHtml ? (
                <div className="p-4 overflow-x-auto">
                  <div
                    className="csv2md-preview text-sm text-gray-800 dark:text-gray-200"
                    dangerouslySetInnerHTML={{ __html: previewHtml }}
                  />
                </div>
              ) : (
                <div className="p-8 text-center text-sm text-gray-400 dark:text-gray-500">
                  {ui.previewPlaceholder}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Feature Hint */}
        <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
          {ui.featureHint}
        </p>
      </div>

      <style>{`
        .csv2md-preview table { width: 100%; border-collapse: collapse; font-size: 0.875rem; }
        .csv2md-preview th, .csv2md-preview td { border: 1px solid rgba(156,163,175,0.35); padding: 0.55rem 0.75rem; vertical-align: top; }
        .csv2md-preview th { background: rgba(148,163,184,0.14); font-weight: 600; white-space: nowrap; }
        .csv2md-preview tbody tr:nth-child(even) { background: rgba(148,163,184,0.05); }
      `}</style>
    </ToolPage>
  )
}
