import { useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import {
  AlertCircle,
  Download,
  FileJson2,
  FileSpreadsheet,
  Info,
  Minimize2,
  Sparkles,
  Trash2,
  Upload,
  WrapText,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import { downloadFile } from '../../lib/utils'
import {
  CSV_SAMPLES,
  csvToJson,
  type CsvDelimiter,
  type CsvToJsonErrorInfo,
} from '../../lib/csvToJson'

export default function CsvToJson() {
  const { language } = useI18n()
  const [input, setInput] = useState(CSV_SAMPLES[0].csv)
  const [delimiter, setDelimiter] = useState<CsvDelimiter>(CSV_SAMPLES[0].delimiter)
  const [hasHeader, setHasHeader] = useState(true)
  const [detectTypes, setDetectTypes] = useState(true)
  const [pretty, setPretty] = useState(true)
  const [isDragging, setIsDragging] = useState(false)
  const [dropError, setDropError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const ui = useMemo(() => {
    const formatErrorTitle = (err: CsvToJsonErrorInfo): string => {
      if (language === 'en-US') {
        switch (err.code) {
          case 'UNCLOSED_QUOTE':
            return 'Unclosed Quote'
          case 'INVALID_QUOTE':
            return 'Invalid Quote Usage'
          default:
            return 'Column Count Mismatch'
        }
      }
      if (language === 'ja-JP') {
        switch (err.code) {
          case 'UNCLOSED_QUOTE':
            return '閉じられていない引用符'
          case 'INVALID_QUOTE':
            return '不正な引用符'
          default:
            return '列数の不一致'
        }
      }
      switch (err.code) {
        case 'UNCLOSED_QUOTE':
          return '未闭合的双引号'
        case 'INVALID_QUOTE':
          return '非法的引号位置'
        default:
          return '列数不一致'
      }
    }

    const formatErrorDesc = (err: CsvToJsonErrorInfo): string => {
      if (language === 'en-US') {
        if (err.code === 'UNCLOSED_QUOTE') {
          return `A double-quoted field starting at line ${err.line}, column ${err.column ?? 1} was not closed before the end of the input.`
        }
        if (err.code === 'COLUMN_MISMATCH') {
          return `Line ${err.line} has ${err.actualColumns} column(s), expected ${err.expectedColumns} column(s).`
        }
        return err.message
      }
      if (language === 'ja-JP') {
        if (err.code === 'UNCLOSED_QUOTE') {
          return `${err.line} 行目、${err.column ?? 1} 列目から始まる二重引用符が閉じられないまま入力が終了しました。`
        }
        if (err.code === 'COLUMN_MISMATCH') {
          return `${err.line} 行目の列数は ${err.actualColumns} 列ですが、ヘッダー/先頭行は ${err.expectedColumns} 列です。`
        }
        return err.message
      }
      if (err.code === 'UNCLOSED_QUOTE') {
        return `第 ${err.line} 行、第 ${err.column ?? 1} 列开始的引号直到文件结束仍未闭合。`
      }
      if (err.code === 'COLUMN_MISMATCH') {
        return `第 ${err.line} 行共有 ${err.actualColumns} 列，与预期 ${err.expectedColumns} 列不一致。`
      }
      return `第 ${err.line} 行、第 ${err.column ?? 1} 列出现非法引号（未转义的 " 或引号后存在多余字符）。`
    }

    if (language === 'en-US') {
      return {
        formatErrorTitle,
        formatErrorDesc,
        delimiterLabel: 'Delimiter',
        delimComma: 'Comma (,)',
        delimSemicolon: 'Semicolon (;)',
        delimTab: 'Tab (\\t)',
        hasHeader: 'First row as header',
        detectTypes: 'Auto-detect numbers & booleans',
        samplesLabel: 'Samples:',
        sampleUsers: 'User List (Comma)',
        sampleProducts: 'Product Catalog (Semicolon)',
        importCsv: 'Import .csv',
        clear: 'Clear',
        copy: 'Copy JSON',
        download: 'Download .json',
        formatPretty: 'Pretty',
        formatMinified: 'Minified',
        inputTitle: 'CSV Input',
        outputTitle: 'JSON Output',
        dropHint: 'Drop .csv file here',
        inputPlaceholder:
          'Paste RFC 4180 CSV content here, or drag & drop a .csv file...',
        outputPlaceholder: 'Converted JSON output will appear here...',
        emptyNotice:
          'Input is empty. Paste CSV text, drop a .csv file, or choose a sample above.',
        fileTypeError: 'Please drop or select a .csv (or UTF-8 plain text) file.',
        headerOnlyNotice:
          'Only the header row is present (0 data rows), producing an empty JSON array [].',
        lineCol: (line: number, col: number | null) =>
          col !== null ? `Line ${line}, Column ${col}` : `Line ${line}`,
        linesUnit: 'lines',
        charsUnit: 'chars',
        rowsLabel: 'rows',
        colsLabel: 'cols',
        featureHint:
          'Pure client-side RFC 4180 CSV → JSON converter: supports escaped double quotes (""), multi-line quoted cells, custom delimiters (, / ; / Tab), optional header row (auto col1..colN), number/boolean inference, blank-line skipping, and exact line error reporting.',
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
        hasHeader: '1行目をヘッダーにする',
        detectTypes: '数値・真偽値を自動判別',
        samplesLabel: 'サンプル:',
        sampleUsers: 'ユーザー一覧（カンマ）',
        sampleProducts: '商品リスト（セミコロン）',
        importCsv: '.csv を読込',
        clear: 'クリア',
        copy: 'JSON をコピー',
        download: '.json をダウンロード',
        formatPretty: '整形',
        formatMinified: '圧縮',
        inputTitle: 'CSV 入力',
        outputTitle: 'JSON 出力',
        dropHint: '.csv ファイルをドロップ',
        inputPlaceholder:
          'RFC 4180 準拠の CSV を貼り付けるか、.csv ファイルをドロップ...',
        outputPlaceholder: '変換された JSON がここに表示されます...',
        emptyNotice:
          '入力が空です。CSV テキストを貼り付けるか、.csv ファイルをドロップ、または上のサンプルを選択してください。',
        fileTypeError: '.csv（または UTF-8 テキスト）ファイルを選択してください。',
        headerOnlyNotice:
          'ヘッダー行のみ（データ行 0 件）のため、空配列 [] が出力されます。',
        lineCol: (line: number, col: number | null) =>
          col !== null ? `${line} 行目、${col} 列目` : `${line} 行目`,
        linesUnit: '行',
        charsUnit: '文字',
        rowsLabel: '行',
        colsLabel: '列',
        featureHint:
          'ブラウザ完結の RFC 4180 CSV → JSON 変換ツール。二重引用符エスケープ（""）、引用符内改行、区切り文字切替（, / ; / タブ）、自動列名（col1..colN）、数値・真偽値の型推論、空行スキップ、エラー行番号表示に対応。',
      }
    }

    return {
      formatErrorTitle,
      formatErrorDesc,
      delimiterLabel: '分隔符',
      delimComma: '逗号 (,)',
      delimSemicolon: '分号 (;)',
      delimTab: '制表符 (\\t)',
      hasHeader: '首行作为表头',
      detectTypes: '自动识别数字与布尔值',
      samplesLabel: '示例模板:',
      sampleUsers: '用户列表（逗号）',
      sampleProducts: '商品目录（分号）',
      importCsv: '导入 .csv',
      clear: '清空',
      copy: '复制 JSON',
      download: '下载 .json',
      formatPretty: '格式化',
      formatMinified: '压缩',
      inputTitle: 'CSV 输入',
      outputTitle: 'JSON 输出',
      dropHint: '松开以导入 .csv 文件',
      inputPlaceholder:
        '在此粘贴 RFC 4180 CSV 内容，也支持直接拖入 .csv 文件...',
      outputPlaceholder: '转换后的 JSON 将显示在这里...',
      emptyNotice:
        '当前输入为空，请粘贴 CSV 数据、拖入 .csv 文件或点击上方示例一键填入。',
      fileTypeError: '请上传或拖入 .csv 格式文件（或纯文本文件）。',
      headerOnlyNotice: '当前仅包含表头行（0 条数据行），输出为空数组 []。',
      lineCol: (line: number, col: number | null) =>
        col !== null ? `第 ${line} 行，第 ${col} 列` : `第 ${line} 行`,
      linesUnit: '行',
      charsUnit: '字符',
      rowsLabel: '行',
      colsLabel: '列',
      featureHint:
        '纯前端 RFC 4180 CSV → JSON 转换器：支持双引号转义（""）、引号内换行与分隔符、自定义分隔符（, / ; / Tab）、首行表头或自动列名（col1..colN）、数字与布尔自动识别、空行跳过及精准错误行号定位。',
    }
  }, [language])

  const result = useMemo(
    () =>
      csvToJson(input, {
        delimiter,
        hasHeader,
        detectTypes,
        pretty,
      }),
    [input, delimiter, hasHeader, detectTypes, pretty]
  )

  const isEmptyInput = input.trim().length === 0

  const handleDownload = () => {
    if (!result.json) return
    downloadFile(result.json, 'converted.json', 'application/json;charset=utf-8')
  }

  const loadCsvFile = async (file: File) => {
    const lowerName = file.name.toLowerCase()
    const isCsvOrText =
      lowerName.endsWith('.csv') ||
      lowerName.endsWith('.tsv') ||
      lowerName.endsWith('.txt') ||
      file.type === 'text/csv' ||
      file.type === 'application/vnd.ms-excel' ||
      file.type === 'text/plain'

    if (!isCsvOrText) {
      setDropError(ui.fileTypeError)
      return
    }

    try {
      const content = await file.text()
      setDropError(null)
      if (lowerName.endsWith('.tsv')) {
        setDelimiter('\t')
      }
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

  const applySample = (index: number) => {
    const sample = CSV_SAMPLES[index]
    setDropError(null)
    setDelimiter(sample.delimiter)
    setHasHeader(true)
    setInput(sample.csv)
  }

  return (
    <ToolPage
      title="CSV 转 JSON"
      description="将符合 RFC 4180 标准的 CSV 解析转换为 JSON 对象数组，支持引号转义、自定义分隔符与类型识别"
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

            {/* First row as header */}
            <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 dark:text-gray-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={hasHeader}
                onChange={e => setHasHeader(e.target.checked)}
                className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
              />
              <span>{ui.hasHeader}</span>
            </label>

            {/* Auto-detect types */}
            <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 dark:text-gray-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={detectTypes}
                onChange={e => setDetectTypes(e.target.checked)}
                className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
              />
              <span>{ui.detectTypes}</span>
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
                onClick={() => applySample(0)}
                className="btn-secondary btn-sm"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{ui.sampleUsers}</span>
              </button>
              <button
                type="button"
                onClick={() => applySample(1)}
                className="btn-secondary btn-sm"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{ui.sampleProducts}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.tsv,text/csv,text/plain"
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
              <CopyButton text={result.json} label={ui.copy} />
              <button
                type="button"
                onClick={handleDownload}
                disabled={!result.json}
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
          <div className="p-4 rounded-xl border border-red-200 dark:border-red-900 bg-red-50/70 dark:bg-red-950/30 text-red-700 dark:text-red-300 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div className="min-w-0 text-sm">
              <div className="font-semibold flex flex-wrap items-center gap-2">
                <span>{ui.formatErrorTitle(result.error)}</span>
                <span className="px-2 py-0.5 rounded bg-red-100 dark:bg-red-900/60 font-mono text-xs">
                  {ui.lineCol(result.error.line, result.error.column)}
                </span>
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

        {/* Header-only notice */}
        {!result.error && result.stats && result.stats.rows === 0 && (
          <div className="p-3.5 rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 flex items-center gap-2.5 text-sm">
            <Info className="w-4 h-4 flex-shrink-0" />
            <span>{ui.headerOnlyNotice}</span>
          </div>
        )}

        {/* Responsive Dual Panels */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* CSV Input Panel */}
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
                <FileSpreadsheet className="w-4 h-4" />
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

          {/* JSON Output Panel */}
          <div className="p-4 bg-emerald-50/40 dark:bg-emerald-950/15 rounded-xl border border-emerald-200/80 dark:border-emerald-900 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <label className="font-semibold text-emerald-700 dark:text-emerald-300 text-sm flex items-center gap-1.5">
                  <FileJson2 className="w-4 h-4" />
                  <span>{ui.outputTitle}</span>
                </label>
                <div className="inline-flex rounded-md border border-emerald-200 dark:border-emerald-800 overflow-hidden bg-white dark:bg-gray-900">
                  <button
                    type="button"
                    onClick={() => setPretty(true)}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium transition-colors ${
                      pretty
                        ? 'bg-emerald-600 text-white'
                        : 'text-gray-600 dark:text-gray-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                    }`}
                  >
                    <WrapText className="w-3 h-3" />
                    <span>{ui.formatPretty}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPretty(false)}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium transition-colors ${
                      !pretty
                        ? 'bg-emerald-600 text-white'
                        : 'text-gray-600 dark:text-gray-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                    }`}
                  >
                    <Minimize2 className="w-3 h-3" />
                    <span>{ui.formatMinified}</span>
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
                <CopyButton text={result.json} />
              </div>
            </div>

            <textarea
              value={result.json}
              readOnly
              placeholder={ui.outputPlaceholder}
              spellCheck={false}
              className="editor-area min-h-[420px] bg-white dark:bg-gray-950"
            />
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
