import { useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import {
  AlertCircle,
  Code2,
  Download,
  FileJson2,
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
  jsonToCsv,
  type CsvDelimiter,
  type CsvNewline,
  type JsonToCsvErrorInfo,
} from '../../lib/jsonToCsv'

const SAMPLE_USERS = `[
  {
    "id": 1001,
    "name": "张伟",
    "active": true,
    "score": 96.5,
    "profile": {
      "department": "研发部",
      "city": "北京"
    },
    "tags": ["前端", "TypeScript"],
    "phone": "13800138000",
    "bio": "负责核心架构, 擅长 \\"React\\" 与性能优化"
  },
  {
    "id": 1002,
    "name": "李娜",
    "active": false,
    "score": 88,
    "profile": {
      "department": "产品部",
      "city": "上海"
    },
    "tags": ["B端", "数据产品"],
    "bio": "第一行：需求分析\\n第二行：数据分析, 原型设计"
  },
  {
    "id": 1003,
    "name": "Kenji Sato",
    "active": true,
    "score": 91.2,
    "profile": {
      "department": "设计部",
      "city": "东京"
    },
    "tags": ["UI"],
    "phone": "090-1234-5678",
    "bio": "Design system lead"
  }
]`

const SAMPLE_ORDERS = `[
  {
    "orderId": "ORD-20261209-01",
    "paid": true,
    "amount": 329.5,
    "customer": {
      "name": "王小明",
      "vip": true
    },
    "items": [
      { "sku": "KB-01", "title": "机械键盘", "qty": 1 },
      { "sku": "MS-02", "title": "无线鼠标, 静音版", "qty": 2 }
    ],
    "coupon": "VIP20",
    "note": "周末配送，请电话联系"
  },
  {
    "orderId": "ORD-20261209-02",
    "paid": false,
    "amount": 158,
    "customer": {
      "name": "Emily Chen",
      "vip": false
    },
    "items": [
      { "sku": "HD-09", "title": "Type-C \\"高速\\" 扩展坞", "qty": 1 }
    ],
    "note": "开具电子发票\\n抬头：示例科技有限公司"
  }
]`

export default function JsonToCsv() {
  const { language } = useI18n()
  const [input, setInput] = useState(SAMPLE_USERS)
  const [delimiter, setDelimiter] = useState<CsvDelimiter>(',')
  const [includeHeader, setIncludeHeader] = useState(true)
  const [includeBom, setIncludeBom] = useState(true)
  const [newline, setNewline] = useState<CsvNewline>('crlf')
  const [outputView, setOutputView] = useState<'csv' | 'table'>('csv')
  const [isDragging, setIsDragging] = useState(false)
  const [dropError, setDropError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const ui = useMemo(() => {
    const formatErrorTitle = (err: JsonToCsvErrorInfo): string => {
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

    const formatErrorDesc = (err: JsonToCsvErrorInfo): string => {
      if (err.code === 'SYNTAX_ERROR') return err.message
      if (language === 'en-US') {
        if (err.code === 'EMPTY_ARRAY') {
          return 'The JSON array is empty ([]) and has no rows to export.'
        }
        if (err.code === 'ARRAY_ITEM_NOT_OBJECT') {
          return `Item #${(err.itemIndex ?? 0) + 1} is "${err.itemType}", but CSV conversion requires an array of JSON objects.`
        }
        return `Root value is "${err.itemType}". Please provide a JSON array of objects (e.g. [{...}]) or a single JSON object ({...}).`
      }
      if (language === 'ja-JP') {
        if (err.code === 'EMPTY_ARRAY') {
          return 'JSON 配列が空（[]）のため変換できるデータ行がありません。'
        }
        if (err.code === 'ARRAY_ITEM_NOT_OBJECT') {
          return `${(err.itemIndex ?? 0) + 1} 番目の要素が "${err.itemType}" です。CSV 変換にはオブジェクトの配列が必要です。`
        }
        return `ルート値が "${err.itemType}" です。オブジェクト配列（[{...}]）または単一オブジェクト（{...}）を入力してください。`
      }
      if (err.code === 'EMPTY_ARRAY') {
        return 'JSON 数组为空（[]），没有可转换的数据行。'
      }
      if (err.code === 'ARRAY_ITEM_NOT_OBJECT') {
        return `第 ${(err.itemIndex ?? 0) + 1} 项元素类型为 "${err.itemType}"，CSV 转换要求数组元素必须为 JSON 对象。`
      }
      return `根节点类型为 "${err.itemType}"，请传入对象数组（[{...}]）或单个 JSON 对象（{...}）。`
    }

    if (language === 'en-US') {
      return {
        formatErrorTitle,
        formatErrorDesc,
        delimiterLabel: 'Delimiter',
        delimComma: 'Comma (,)',
        delimSemicolon: 'Semicolon (;)',
        delimTab: 'Tab (\\t)',
        newlineLabel: 'Line Ending',
        newlineCrlf: 'CRLF (\\r\\n)',
        newlineLf: 'LF (\\n)',
        includeHeader: 'Include Header Row',
        includeBom: 'Add UTF-8 BOM (Excel compatible)',
        samplesLabel: 'Samples:',
        sampleUsers: 'User List',
        sampleOrders: 'Order Details',
        importJson: 'Import .json',
        clear: 'Clear',
        copy: 'Copy CSV',
        download: 'Download .csv',
        inputTitle: 'JSON Input',
        outputTitle: 'CSV Output',
        viewCsv: 'CSV',
        viewTable: 'Table',
        dropHint: 'Drop .json file here',
        inputPlaceholder:
          'Paste a JSON object array (or single object), or drag & drop a .json file here...',
        outputPlaceholder: 'RFC 4180 CSV output will appear here...',
        emptyNotice:
          'Input is empty. Paste valid JSON, drop a .json file, or choose a sample above.',
        fileTypeError: 'Please drop or select a .json file (or UTF-8 plain text file).',
        lineCol: (line: number, col: number | null) =>
          col !== null ? `Line ${line}, Column ${col}` : `Line ${line}`,
        linesUnit: 'lines',
        charsUnit: 'chars',
        rowsLabel: 'rows',
        colsLabel: 'cols',
        bomBadge: 'UTF-8 BOM on download',
        noColumnsNotice: 'Parsed object has no fields to output.',
        featureHint:
          'Pure client-side RFC 4180 JSON → CSV converter: flattens nested objects (a.b) and arrays (a[0]), pads missing fields, quotes commas/quotes/newlines properly, and supports UTF-8 BOM so Excel opens Chinese/Japanese text without mojibake.',
      }
    }

    if (language === 'ja-JP') {
      return {
        formatErrorTitle,
        formatErrorDesc,
        delimiterLabel: '区切り文字',
        delimComma: 'カンマ (,)',
        delimSemicolon: 'セミコロン (;)',
        delimTab: 'タブ (\\t)',
        newlineLabel: '改行コード',
        newlineCrlf: 'CRLF (\\r\\n)',
        newlineLf: 'LF (\\n)',
        includeHeader: 'ヘッダー行を出力',
        includeBom: 'UTF-8 BOM を付与（Excel 文字化け防止）',
        samplesLabel: 'サンプル:',
        sampleUsers: 'ユーザー一覧',
        sampleOrders: '注文明細',
        importJson: '.json を読込',
        clear: 'クリア',
        copy: 'CSV をコピー',
        download: '.csv をダウンロード',
        inputTitle: 'JSON 入力',
        outputTitle: 'CSV 出力',
        viewCsv: 'CSV',
        viewTable: 'テーブル',
        dropHint: '.json ファイルをドロップ',
        inputPlaceholder:
          'JSON オブジェクト配列（または単一オブジェクト）を貼り付けるか、.json ファイルをドロップ...',
        outputPlaceholder: 'RFC 4180 準拠の CSV がここに表示されます...',
        emptyNotice:
          '入力が空です。有効な JSON を貼り付けるか、.json ファイルをドロップ、または上のサンプルを選択してください。',
        fileTypeError: '.json ファイル（または UTF-8 テキストファイル）を選択してください。',
        lineCol: (line: number, col: number | null) =>
          col !== null ? `${line} 行目、${col} 列目` : `${line} 行目`,
        linesUnit: '行',
        charsUnit: '文字',
        rowsLabel: '行',
        colsLabel: '列',
        bomBadge: '保存時 UTF-8 BOM 付与',
        noColumnsNotice: '空のオブジェクトのため出力できる列がありません。',
        featureHint:
          'ブラウザ完結の RFC 4180 準拠 JSON → CSV 変換ツール。ネストされたオブジェクト（a.b）や配列（a[0]）のフラット化、欠損キーの空欄補完、カンマ・引用符・改行のエスケープ、Excel 文字化け対策の UTF-8 BOM に対応。',
      }
    }

    return {
      formatErrorTitle,
      formatErrorDesc,
      delimiterLabel: '分隔符',
      delimComma: '逗号 (,)',
      delimSemicolon: '分号 (;)',
      delimTab: '制表符 (\\t)',
      newlineLabel: '换行符',
      newlineCrlf: 'CRLF (\\r\\n)',
      newlineLf: 'LF (\\n)',
      includeHeader: '输出表头',
      includeBom: '添加 UTF-8 BOM（Excel 打开中文不乱码）',
      samplesLabel: '示例模板:',
      sampleUsers: '用户列表',
      sampleOrders: '订单明细',
      importJson: '导入 .json',
      clear: '清空',
      copy: '复制 CSV',
      download: '下载 .csv',
      inputTitle: 'JSON 输入',
      outputTitle: 'CSV 输出',
      viewCsv: 'CSV 源码',
      viewTable: '表格预览',
      dropHint: '松开以导入 .json 文件',
      inputPlaceholder:
        '在此粘贴 JSON 对象数组（或单个对象），也支持直接拖入 .json 文件...',
      outputPlaceholder: '符合 RFC 4180 标准的 CSV 将显示在这里...',
      emptyNotice:
        '当前输入为空，请粘贴合法 JSON、拖入 .json 文件或点击上方示例一键填入。',
      fileTypeError: '请上传或拖入 .json 格式文件。',
      lineCol: (line: number, col: number | null) =>
        col !== null ? `第 ${line} 行，第 ${col} 列` : `第 ${line} 行`,
      linesUnit: '行',
      charsUnit: '字符',
      rowsLabel: '行',
      colsLabel: '列',
      bomBadge: '下载含 UTF-8 BOM',
      noColumnsNotice: '解析后的对象没有任何字段，无法生成列。',
      featureHint:
        '纯前端 RFC 4180 JSON → CSV 转换器：自动拍平嵌套对象（a.b）与数组（a[0]）、缺失字段补空、精准转义逗号/引号/换行，支持 UTF-8 BOM 导出，Excel 直接打开中文不乱码。',
    }
  }, [language])

  const result = useMemo(
    () =>
      jsonToCsv(input, {
        delimiter,
        includeHeader,
        includeBom,
        newline,
      }),
    [input, delimiter, includeHeader, includeBom, newline]
  )

  const isEmptyInput = input.trim().length === 0

  const handleDownload = () => {
    if (!result.downloadContent) return
    downloadFile(result.downloadContent, 'converted.csv', 'text/csv;charset=utf-8')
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

  return (
    <ToolPage
      title="JSON 转 CSV"
      description="将 JSON 对象数组或单个对象转换为符合 RFC 4180 的 CSV，支持嵌套拍平、UTF-8 BOM 与 Excel 直接打开"
    >
      <div className="card p-6 flex flex-col gap-6">
        {/* Options & Presets Bar */}
        <div className="p-4 bg-gray-50 dark:bg-gray-900/60 rounded-xl border flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            {/* Delimiter */}
            <div className="flex items-center gap-2.5">
              <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 whitespace-nowrap">
                {ui.delimiterLabel}
              </label>
              <select
                value={delimiter}
                onChange={e => setDelimiter(e.target.value as CsvDelimiter)}
                className="select-field"
              >
                <option value=",">{ui.delimComma}</option>
                <option value=";">{ui.delimSemicolon}</option>
                <option value={'\t'}>{ui.delimTab}</option>
              </select>
            </div>

            {/* Newline */}
            <div className="flex items-center gap-2.5">
              <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 whitespace-nowrap">
                {ui.newlineLabel}
              </label>
              <select
                value={newline}
                onChange={e => setNewline(e.target.value as CsvNewline)}
                className="select-field"
              >
                <option value="crlf">{ui.newlineCrlf}</option>
                <option value="lf">{ui.newlineLf}</option>
              </select>
            </div>

            {/* Include Header */}
            <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 dark:text-gray-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeHeader}
                onChange={e => setIncludeHeader(e.target.checked)}
                className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
              />
              <span>{ui.includeHeader}</span>
            </label>

            {/* UTF-8 BOM */}
            <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 dark:text-gray-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeBom}
                onChange={e => setIncludeBom(e.target.checked)}
                className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
              />
              <span>{ui.includeBom}</span>
            </label>
          </div>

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
                  setInput(SAMPLE_USERS)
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
                  setInput(SAMPLE_ORDERS)
                }}
                className="btn-secondary btn-sm"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{ui.sampleOrders}</span>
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
              <CopyButton text={result.csv} label={ui.copy} />
              <button
                type="button"
                onClick={handleDownload}
                disabled={!result.downloadContent}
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
          <div className="p-4 rounded-xl border border-red-200 dark:border-red-900 bg-red-50/70 dark:bg-red-950/30 text-red-700 dark:text-red-300 flex items-start gap-3">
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

        {/* No columns warning (e.g. [{}]) */}
        {!result.error && result.stats && result.stats.columns === 0 && (
          <div className="p-3.5 rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 flex items-center gap-2.5 text-sm">
            <Info className="w-4 h-4 flex-shrink-0" />
            <span>{ui.noColumnsNotice}</span>
          </div>
        )}

        {/* Responsive Dual Panels */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* JSON Input Panel (supports drag & drop .json) */}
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
                  {input.split(/\r?\n/).length} {ui.linesUnit} · {input.length}{' '}
                  {ui.charsUnit}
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
              className="editor-area min-h-[420px] bg-white dark:bg-gray-950"
            />
            {isDragging && (
              <div className="pointer-events-none absolute inset-0 rounded-xl bg-brand-500/10 backdrop-blur-[1px] flex flex-col items-center justify-center gap-2 text-brand-700 dark:text-brand-300 font-medium text-sm">
                <Upload className="w-6 h-6" />
                <span>{ui.dropHint}</span>
              </div>
            )}
          </div>

          {/* CSV Output Panel */}
          <div className="p-4 bg-emerald-50/40 dark:bg-emerald-950/15 rounded-xl border border-emerald-200/80 dark:border-emerald-900 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <label className="font-semibold text-emerald-700 dark:text-emerald-300 text-sm flex items-center gap-1.5">
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>{ui.outputTitle}</span>
                </label>
                <div className="inline-flex rounded-md border border-emerald-200 dark:border-emerald-800 overflow-hidden bg-white dark:bg-gray-900">
                  <button
                    type="button"
                    onClick={() => setOutputView('csv')}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium transition-colors ${
                      outputView === 'csv'
                        ? 'bg-emerald-600 text-white'
                        : 'text-gray-600 dark:text-gray-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                    }`}
                  >
                    <Code2 className="w-3 h-3" />
                    <span>{ui.viewCsv}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setOutputView('table')}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium transition-colors ${
                      outputView === 'table'
                        ? 'bg-emerald-600 text-white'
                        : 'text-gray-600 dark:text-gray-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                    }`}
                  >
                    <Table2 className="w-3 h-3" />
                    <span>{ui.viewTable}</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {result.stats && (
                  <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                    {result.stats.rows} {ui.rowsLabel} · {result.stats.columns}{' '}
                    {ui.colsLabel}
                  </span>
                )}
                {includeBom && result.csv && (
                  <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 text-[11px] font-medium">
                    {ui.bomBadge}
                  </span>
                )}
                <CopyButton text={result.csv} />
              </div>
            </div>

            {outputView === 'csv' ? (
              <textarea
                value={result.csv}
                readOnly
                placeholder={ui.outputPlaceholder}
                spellCheck={false}
                className="editor-area min-h-[420px] bg-white dark:bg-gray-950"
              />
            ) : (
              <div className="min-h-[420px] max-h-[420px] overflow-auto rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950">
                {result.headers.length > 0 ? (
                  <table className="w-full text-left border-collapse text-xs font-mono">
                    {includeHeader && (
                      <thead className="sticky top-0 bg-gray-100 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800">
                        <tr>
                          <th className="px-2.5 py-2 text-gray-400 font-medium border-r border-gray-200 dark:border-gray-800 w-10 text-right">
                            #
                          </th>
                          {result.headers.map(h => (
                            <th
                              key={h}
                              className="px-3 py-2 font-semibold text-gray-800 dark:text-gray-200 border-r border-gray-200 dark:border-gray-800 whitespace-nowrap"
                            >
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                    )}
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                      {result.rows.map((row, rowIdx) => (
                        <tr
                          key={rowIdx}
                          className="hover:bg-gray-50/80 dark:hover:bg-gray-900/60"
                        >
                          <td className="px-2.5 py-1.5 text-gray-400 border-r border-gray-200 dark:border-gray-800 text-right select-none">
                            {rowIdx + 1}
                          </td>
                          {row.map((cell, colIdx) => (
                            <td
                              key={colIdx}
                              className="px-3 py-1.5 text-gray-700 dark:text-gray-300 border-r border-gray-200 dark:border-gray-800 whitespace-pre-wrap break-words max-w-[260px]"
                            >
                              {cell === '' ? (
                                <span className="text-gray-300 dark:text-gray-700 italic">
                                  empty
                                </span>
                              ) : (
                                cell
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="h-full min-h-[420px] flex items-center justify-center p-6 text-sm text-gray-400 dark:text-gray-500">
                    {ui.outputPlaceholder}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Feature Hint */}
        <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
          {ui.featureHint}
        </p>
      </div>
    </ToolPage>
  )
}
