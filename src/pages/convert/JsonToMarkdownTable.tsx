import { useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import { marked } from 'marked'
import {
  AlertCircle,
  AlignCenter,
  AlignLeft,
  AlignRight,
  Check,
  Columns3,
  Download,
  Eye,
  FileCode2,
  FileJson2,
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
  JSON_TO_MARKDOWN_SAMPLES,
  jsonToMarkdownTable,
  type JsonToMarkdownTableErrorInfo,
  type MarkdownAlignment,
} from '../../lib/jsonToMarkdownTable'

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

export default function JsonToMarkdownTable() {
  const { language } = useI18n()
  const [input, setInput] = useState(JSON_TO_MARKDOWN_SAMPLES[0].json)
  const [alignment, setAlignment] = useState<MarkdownAlignment>('left')
  const [escapeSpecialChars, setEscapeSpecialChars] = useState(true)
  const [autoColumnWidth, setAutoColumnWidth] = useState(true)
  const [emptyPreset, setEmptyPreset] = useState<string>('')
  const [customEmptyValue, setCustomEmptyValue] = useState<string>('')
  const [excludedColumns, setExcludedColumns] = useState<string[]>([])
  const [isDragging, setIsDragging] = useState(false)
  const [dropError, setDropError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const effectiveEmptyValue = emptyPreset === '__custom__' ? customEmptyValue : emptyPreset

  const ui = useMemo(() => {
    const formatErrorTitle = (err: JsonToMarkdownTableErrorInfo): string => {
      if (language === 'en-US') {
        switch (err.code) {
          case 'SYNTAX_ERROR':
            return 'JSON Syntax Error'
          case 'EMPTY_ARRAY':
            return 'Empty JSON Array'
          case 'ARRAY_ITEM_NOT_OBJECT':
            return 'Invalid Array Element'
          default:
            return 'Unsupported JSON Structure'
        }
      }
      if (language === 'ja-JP') {
        switch (err.code) {
          case 'SYNTAX_ERROR':
            return 'JSON 構文エラー'
          case 'EMPTY_ARRAY':
            return 'JSON 配列が空です'
          case 'ARRAY_ITEM_NOT_OBJECT':
            return '配列要素の形式エラー'
          default:
            return '未対応の JSON 形式'
        }
      }
      switch (err.code) {
        case 'SYNTAX_ERROR':
          return 'JSON 语法错误'
        case 'EMPTY_ARRAY':
          return 'JSON 数组为空'
        case 'ARRAY_ITEM_NOT_OBJECT':
          return '数组元素类型不支持'
        default:
          return '不支持的 JSON 结构'
      }
    }

    const formatErrorDesc = (err: JsonToMarkdownTableErrorInfo): string => {
      if (err.code === 'SYNTAX_ERROR') return err.message
      if (language === 'en-US') {
        if (err.code === 'EMPTY_ARRAY') {
          return 'The JSON array is empty ([]) and has no rows to render.'
        }
        if (err.code === 'ARRAY_ITEM_NOT_OBJECT') {
          return `Item #${(err.itemIndex ?? 0) + 1} is "${err.itemType}", but Markdown table conversion requires an array of JSON objects.`
        }
        return `Root value is "${err.itemType}". Please provide a JSON array of objects ([{...}]) or a single JSON object ({...}).`
      }
      if (language === 'ja-JP') {
        if (err.code === 'EMPTY_ARRAY') {
          return 'JSON 配列が空（[]）のためテーブル行を生成できません。'
        }
        if (err.code === 'ARRAY_ITEM_NOT_OBJECT') {
          return `${(err.itemIndex ?? 0) + 1} 番目の要素が "${err.itemType}" です。オブジェクトの配列を入力してください。`
        }
        return `ルート値が "${err.itemType}" です。オブジェクト配列（[{...}]）または単一オブジェクト（{...}）を入力してください。`
      }
      if (err.code === 'EMPTY_ARRAY') {
        return 'JSON 数组为空（[]），没有可生成表格的数据行。'
      }
      if (err.code === 'ARRAY_ITEM_NOT_OBJECT') {
        return `第 ${(err.itemIndex ?? 0) + 1} 项元素类型为 "${err.itemType}"，数组元素必须为 JSON 对象。`
      }
      return `根节点类型为 "${err.itemType}"，请传入对象数组（[{...}]）或单个 JSON 对象（{...}）。`
    }

    if (language === 'en-US') {
      return {
        formatErrorTitle,
        formatErrorDesc,
        alignmentLabel: 'Alignment',
        alignLeft: 'Left',
        alignCenter: 'Center',
        alignRight: 'Right',
        escapeLabel: 'Escape | & newlines (<br>)',
        autoWidthLabel: 'Auto column width',
        emptyValueLabel: 'Empty/null display',
        emptyBlank: '(Empty)',
        emptyCustom: 'Custom...',
        emptyCustomPlaceholder: 'e.g. - or N/A',
        columnsTitle: 'Columns to Include',
        selectAllColumns: 'Select All',
        columnsCounter: (selected: number, total: number) => `${selected} / ${total} selected`,
        noColumnsSelected: 'No columns are selected. Pick at least one column above to generate the Markdown table.',
        samplesLabel: 'Samples:',
        sampleUsers: 'User List',
        sampleProducts: 'Product Catalog',
        importJson: 'Import .json',
        clear: 'Clear',
        copy: 'Copy Markdown',
        download: 'Download .md',
        inputTitle: 'JSON Input',
        outputTitle: 'Markdown Table Output',
        previewTitle: 'Rendered Table Preview',
        dropHint: 'Drop .json file here',
        inputPlaceholder: 'Paste a JSON array of objects or single object, or drag & drop a .json file here...',
        outputPlaceholder: 'Generated Markdown table will appear here...',
        previewPlaceholder: 'Rendered Markdown table preview will appear here once valid JSON is entered...',
        emptyNotice: 'Input is empty. Paste valid JSON, drop a .json file, or load a sample template above.',
        fileTypeError: 'Please drop or select a .json file (or UTF-8 plain text file).',
        lineCol: (line: number, col: number | null) =>
          col !== null ? `Line ${line}, Column ${col}` : `Line ${line}`,
        linesUnit: 'lines',
        charsUnit: 'chars',
        rowsLabel: 'rows',
        colsLabel: 'cols',
        noColumnsNotice: 'Parsed object has no fields to output.',
        featureHint:
          'Pure client-side JSON → Markdown table converter: flattens nested objects with dot notation (a.b), joins array values with commas, supports left/center/right alignment, escapes pipes (\\|) & newlines (<br>), adapts column widths, and filters columns.',
      }
    }

    if (language === 'ja-JP') {
      return {
        formatErrorTitle,
        formatErrorDesc,
        alignmentLabel: '列揃え',
        alignLeft: '左揃え',
        alignCenter: '中央揃え',
        alignRight: '右揃え',
        escapeLabel: 'パイプ (|) と改行 (<br>) をエスケープ',
        autoWidthLabel: '列幅を自動調整',
        emptyValueLabel: '空・null 表示',
        emptyBlank: '(空欄)',
        emptyCustom: 'カスタム...',
        emptyCustomPlaceholder: '例: - または N/A',
        columnsTitle: '出力する列を選択',
        selectAllColumns: 'すべて選択',
        columnsCounter: (selected: number, total: number) => `${selected} / ${total} 列を選択`,
        noColumnsSelected: '列が選択されていません。上の列バッジから少なくとも 1 列を選択してください。',
        samplesLabel: 'サンプル:',
        sampleUsers: 'ユーザー一覧',
        sampleProducts: '商品リスト',
        importJson: '.json を読込',
        clear: 'クリア',
        copy: 'Markdown をコピー',
        download: '.md をダウンロード',
        inputTitle: 'JSON 入力',
        outputTitle: 'Markdown テーブル出力',
        previewTitle: 'テーブル描画プレビュー',
        dropHint: '.json ファイルをドロップ',
        inputPlaceholder: 'JSON オブジェクト配列（または単一オブジェクト）を貼り付けるか、.json ファイルをドロップ...',
        outputPlaceholder: '生成された Markdown テーブルがここに表示されます...',
        previewPlaceholder: '有効な JSON を入力すると、ここにレンダリング後のテーブルが表示されます...',
        emptyNotice: '入力が空です。有効な JSON を貼り付けるか、.json ファイルをドロップ、または上のサンプルを選択してください。',
        fileTypeError: '.json ファイル（または UTF-8 テキストファイル）を選択してください。',
        lineCol: (line: number, col: number | null) =>
          col !== null ? `${line} 行目、${col} 列目` : `${line} 行目`,
        linesUnit: '行',
        charsUnit: '文字',
        rowsLabel: '行',
        colsLabel: '列',
        noColumnsNotice: '空のオブジェクトのため出力できる列がありません。',
        featureHint:
          'ブラウザ完結の JSON → Markdown テーブル変換ツール。ネストしたオブジェクトをドット記法（a.b）で展開し、配列をカンマ区切りに変換。左/中央/右揃え、| と改行のエスケープ、列幅自動調整、出力列の絞り込みに対応。',
      }
    }

    return {
      formatErrorTitle,
      formatErrorDesc,
      alignmentLabel: '对齐方式',
      alignLeft: '左对齐',
      alignCenter: '居中',
      alignRight: '右对齐',
      escapeLabel: '转义管道符 (|) 与换行 (<br>)',
      autoWidthLabel: '列宽自适应',
      emptyValueLabel: '空值显示',
      emptyBlank: '(留空)',
      emptyCustom: '自定义...',
      emptyCustomPlaceholder: '如 - 或 N/A',
      columnsTitle: '仅保留指定列',
      selectAllColumns: '全选',
      columnsCounter: (selected: number, total: number) => `已选 ${selected} / ${total} 列`,
      noColumnsSelected: '当前未选中任何列，请在上方至少勾选 1 列以生成 Markdown 表格。',
      samplesLabel: '示例模板:',
      sampleUsers: '用户列表',
      sampleProducts: '产品清单',
      importJson: '导入 .json',
      clear: '清空',
      copy: '复制 Markdown',
      download: '下载 .md',
      inputTitle: 'JSON 输入',
      outputTitle: 'Markdown 表格源码',
      previewTitle: '表格渲染实时预览',
      dropHint: '松开以导入 .json 文件',
      inputPlaceholder: '在此粘贴 JSON 对象数组（或单个对象），也支持直接拖入 .json 文件...',
      outputPlaceholder: '生成的标准 Markdown 表格源码将显示在这里...',
      previewPlaceholder: '输入合法 JSON 后，此处将实时渲染出 Markdown 表格效果...',
      emptyNotice: '当前输入为空，请粘贴合法 JSON、拖入 .json 文件或点击上方示例模板一键填入。',
      fileTypeError: '请上传或拖入 .json 格式文件（或 UTF-8 纯文本文件）。',
      lineCol: (line: number, col: number | null) =>
        col !== null ? `第 ${line} 行，第 ${col} 列` : `第 ${line} 行`,
      linesUnit: '行',
      charsUnit: '字符',
      rowsLabel: '行',
      colsLabel: '列',
      noColumnsNotice: '解析后的对象没有任何字段，无法生成列。',
      featureHint:
        '纯前端 JSON 转 Markdown 表格工具：自动展平嵌套对象为点号键（a.b）、数组值转为逗号分隔字符串，支持左/中/右对齐、管道符与换行转义、空值自定义显示、指定列筛选与等宽列对齐。',
    }
  }, [language])

  // First discover all columns from current JSON to derive active selectedColumns
  const discovery = useMemo(
    () =>
      jsonToMarkdownTable(input, {
        alignment,
        escapeSpecialChars,
        emptyValue: effectiveEmptyValue,
        autoColumnWidth,
      }),
    [input, alignment, escapeSpecialChars, effectiveEmptyValue, autoColumnWidth]
  )

  const activeSelectedColumns = useMemo(() => {
    if (excludedColumns.length === 0 || discovery.allColumns.length === 0) {
      return undefined
    }
    const excludedSet = new Set(excludedColumns)
    return discovery.allColumns.filter(col => !excludedSet.has(col))
  }, [discovery.allColumns, excludedColumns])

  const result = useMemo(() => {
    if (activeSelectedColumns === undefined) {
      return discovery
    }
    return jsonToMarkdownTable(input, {
      alignment,
      escapeSpecialChars,
      emptyValue: effectiveEmptyValue,
      autoColumnWidth,
      selectedColumns: activeSelectedColumns,
    })
  }, [
    discovery,
    activeSelectedColumns,
    input,
    alignment,
    escapeSpecialChars,
    effectiveEmptyValue,
    autoColumnWidth,
  ])

  const previewHtml = useMemo(() => {
    if (!result.markdown) return ''
    const rendered = marked.parse(result.markdown, { gfm: true, breaks: false, async: false })
    return sanitizePreviewHtml(typeof rendered === 'string' ? rendered : '')
  }, [result.markdown])

  const isEmptyInput = input.trim().length === 0
  const excludedSet = useMemo(() => new Set(excludedColumns), [excludedColumns])

  const toggleColumn = (col: string) => {
    setExcludedColumns(prev =>
      prev.includes(col) ? prev.filter(item => item !== col) : [...prev, col]
    )
  }

  const handleDownload = () => {
    if (!result.markdown) return
    downloadFile(result.markdown, 'table.md', 'text/markdown;charset=utf-8')
  }

  const loadJsonFile = async (file: File) => {
    const lowerName = file.name.toLowerCase()
    const isJsonOrText =
      lowerName.endsWith('.json') ||
      file.type === 'application/json' ||
      file.type === 'text/plain'

    if (!isJsonOrText) {
      setDropError(ui.fileTypeError)
      return
    }

    try {
      const content = await file.text()
      setDropError(null)
      setExcludedColumns([])
      setInput(content)
    } catch {
      setDropError(ui.fileTypeError)
    }
  }

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (file) await loadJsonFile(file)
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
    if (file) await loadJsonFile(file)
  }

  const alignmentButtons: Array<{ value: MarkdownAlignment; label: string; icon: typeof AlignLeft }> = [
    { value: 'left', label: ui.alignLeft, icon: AlignLeft },
    { value: 'center', label: ui.alignCenter, icon: AlignCenter },
    { value: 'right', label: ui.alignRight, icon: AlignRight },
  ]

  return (
    <ToolPage
      title="JSON 转 Markdown 表格"
      description="将 JSON 数组或对象实时转换为标准 Markdown 表格，支持嵌套展平、列对齐、符号转义与实时渲染预览"
    >
      <div className="card p-6 flex flex-col gap-6">
        {/* Options & Presets Bar */}
        <div className="p-4 bg-gray-50 dark:bg-gray-900/60 rounded-xl border flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            {/* Alignment Selector */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-gray-600 dark:text-gray-400 whitespace-nowrap">
                {ui.alignmentLabel}
              </span>
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden bg-white dark:bg-gray-900">
                {alignmentButtons.map(({ value, label, icon: Icon }) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setAlignment(value)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      alignment === value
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

            {/* Empty Value Display */}
            <div className="flex items-center gap-2 flex-wrap">
              <label
                htmlFor="empty-value-select"
                className="text-xs font-semibold text-gray-600 dark:text-gray-400 whitespace-nowrap"
              >
                {ui.emptyValueLabel}
              </label>
              <select
                id="empty-value-select"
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

            {/* Escape Pipe & Newline */}
            <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 dark:text-gray-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={escapeSpecialChars}
                onChange={e => setEscapeSpecialChars(e.target.checked)}
                className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
              />
              <span>{ui.escapeLabel}</span>
            </label>

            {/* Auto Column Width */}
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

          {/* Column Filter Pills */}
          {discovery.allColumns.length > 0 && (
            <div className="pt-3 border-t border-gray-200/80 dark:border-gray-800 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 dark:text-gray-400">
                  <Columns3 className="w-3.5 h-3.5" />
                  <span>{ui.columnsTitle}</span>
                  <span className="font-normal text-gray-400 dark:text-gray-500">
                    ({ui.columnsCounter(result.headers.length, discovery.allColumns.length)})
                  </span>
                </span>
                {excludedColumns.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setExcludedColumns([])}
                    className="text-xs font-medium text-brand-600 dark:text-brand-400 hover:underline"
                  >
                    {ui.selectAllColumns}
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {discovery.allColumns.map(col => {
                  const selected = !excludedSet.has(col)
                  return (
                    <button
                      key={col}
                      type="button"
                      onClick={() => toggleColumn(col)}
                      aria-pressed={selected}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-mono border transition-colors ${
                        selected
                          ? 'bg-brand-50 dark:bg-brand-950/40 border-brand-300 dark:border-brand-700 text-brand-700 dark:text-brand-300'
                          : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 text-gray-400 dark:text-gray-500 line-through'
                      }`}
                    >
                      {selected && <Check className="w-3 h-3 flex-shrink-0" />}
                      <span>{col}</span>
                    </button>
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
                  setExcludedColumns([])
                  setInput(JSON_TO_MARKDOWN_SAMPLES[0].json)
                }}
                className="btn-secondary btn-sm"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{ui.sampleUsers}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDropError(null)
                  setExcludedColumns([])
                  setInput(JSON_TO_MARKDOWN_SAMPLES[1].json)
                }}
                className="btn-secondary btn-sm"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{ui.sampleProducts}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json,text/plain"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="btn-secondary btn-sm"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{ui.importJson}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDropError(null)
                  setExcludedColumns([])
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

        {/* JSON Error Banner */}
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

        {/* No columns / none selected warning */}
        {!result.error && result.stats && result.stats.totalColumns === 0 && (
          <div className="p-3.5 rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 flex items-center gap-2.5 text-sm">
            <Info className="w-4 h-4 flex-shrink-0" />
            <span>{ui.noColumnsNotice}</span>
          </div>
        )}

        {!result.error &&
          result.stats &&
          result.stats.totalColumns > 0 &&
          result.stats.columns === 0 && (
            <div className="p-3.5 rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 flex items-center gap-2.5 text-sm">
              <Info className="w-4 h-4 flex-shrink-0" />
              <span>{ui.noColumnsSelected}</span>
            </div>
          )}

        {/* Responsive Dual Panels: JSON Input + Markdown Output */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* JSON Input Panel */}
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
            <div className="flex items-center justify-between gap-2">
              <label className="font-semibold text-brand-700 dark:text-brand-300 text-sm flex items-center gap-1.5">
                <FileJson2 className="w-4 h-4" />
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
              className="editor-area min-h-[360px] bg-white dark:bg-gray-950"
            />
            {isDragging && (
              <div className="pointer-events-none absolute inset-0 rounded-xl bg-brand-500/10 backdrop-blur-[1px] flex flex-col items-center justify-center gap-2 text-brand-700 dark:text-brand-300 font-medium text-sm">
                <Upload className="w-6 h-6" />
                <span>{ui.dropHint}</span>
              </div>
            )}
          </div>

          {/* Markdown Source Output Panel */}
          <div className="p-4 bg-emerald-50/40 dark:bg-emerald-950/15 rounded-xl border border-emerald-200/80 dark:border-emerald-900 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label className="font-semibold text-emerald-700 dark:text-emerald-300 text-sm flex items-center gap-1.5">
                <FileCode2 className="w-4 h-4" />
                <span>{ui.outputTitle}</span>
              </label>
              <div className="flex items-center gap-2 flex-wrap">
                {result.stats && result.stats.columns > 0 && (
                  <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                    {result.stats.rows} {ui.rowsLabel} · {result.stats.columns} {ui.colsLabel}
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
              className="editor-area min-h-[360px] bg-white dark:bg-gray-950 whitespace-pre overflow-x-auto"
            />
          </div>
        </div>

        {/* Rendered Markdown Table Preview Card */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 overflow-hidden">
          <div className="px-4 py-2.5 border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/60 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-200">
              <Eye className="w-4 h-4 text-brand-600 dark:text-brand-400" />
              <Table2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>{ui.previewTitle}</span>
            </div>
            {result.stats && result.stats.columns > 0 && (
              <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                {result.stats.rows} {ui.rowsLabel} × {result.stats.columns} {ui.colsLabel}
              </span>
            )}
          </div>
          {previewHtml ? (
            <div className="p-4 overflow-x-auto">
              <div
                className="json2md-preview text-sm text-gray-800 dark:text-gray-200"
                dangerouslySetInnerHTML={{ __html: previewHtml }}
              />
            </div>
          ) : (
            <div className="p-8 text-center text-sm text-gray-400 dark:text-gray-500">
              {ui.previewPlaceholder}
            </div>
          )}
        </div>

        {/* Feature Hint */}
        <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
          {ui.featureHint}
        </p>
      </div>

      <style>{`
        .json2md-preview table { width: 100%; border-collapse: collapse; font-size: 0.875rem; }
        .json2md-preview th, .json2md-preview td { border: 1px solid rgba(156,163,175,0.35); padding: 0.55rem 0.75rem; vertical-align: top; }
        .json2md-preview th { background: rgba(148,163,184,0.14); font-weight: 600; white-space: nowrap; }
        .json2md-preview tbody tr:nth-child(even) { background: rgba(148,163,184,0.05); }
      `}</style>
    </ToolPage>
  )
}
