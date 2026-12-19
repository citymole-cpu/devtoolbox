import { useMemo, useState } from 'react'
import { AlertCircle, CheckCircle2, Database, RotateCcw, Sparkles, Table, Trash2 } from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  CSV_TO_SQL_EXAMPLES,
  DEFAULT_CSV_TO_SQL_OPTIONS,
  DIALECT_QUOTE_STYLE,
  generateCsvToSqlInsert,
  type CsvDelimiterOption,
  type CsvToSqlErrorCode,
  type CsvToSqlOptions,
  type CsvToSqlResult,
  type IdentifierQuoteStyle,
  type InsertMode,
  type ResolvedCsvDelimiter,
  type SqlDialectPreset,
} from '../../lib/csvToSqlInsert'

function getUiCopy(language: Language) {
  if (language === 'en-US') {
    return {
      examplesLabel: 'Presets',
      exampleNames: {
        'users-basic': 'MySQL · Multi-row + Quotes/Newlines',
        'products-pg': 'PostgreSQL · Semicolon + Single Row',
        'orders-batch': 'SQL Server · TSV + No Header + Batch 2',
      } as Record<string, string>,
      reset: 'Reset',
      clear: 'Clear',
      optionsTitle: 'SQL & CSV Options',
      dialectLabel: 'Dialect Preset',
      dialects: {
        mysql: 'MySQL (`col`)',
        postgresql: 'PostgreSQL ("col")',
        sqlserver: 'SQL Server ([col])',
      } as Record<SqlDialectPreset, string>,
      tableNameLabel: 'Table Name',
      tableNamePlaceholder: 'e.g. users or public.users',
      delimiterLabel: 'Delimiter',
      delimiters: {
        auto: 'Auto-detect',
        ',': 'Comma (,)',
        '\t': 'Tab (\\t)',
        ';': 'Semicolon (;)',
      } as Record<CsvDelimiterOption, string>,
      detectedLabel: 'Detected',
      quoteStyleLabel: 'Identifier Quoting',
      quoteStyles: {
        backtick: 'Backtick (`col`)',
        double: 'Double Quote ("col")',
        bracket: 'Bracket ([col])',
        none: 'None (col)',
      } as Record<IdentifierQuoteStyle, string>,
      insertModeLabel: 'Insert Mode',
      insertModes: {
        multi: 'Multi-row VALUES (batched)',
        single: 'One INSERT per row',
      } as Record<InsertMode, string>,
      batchSizeLabel: 'Rows per batch',
      hasHeaderLabel: 'First row as column headers',
      emptyAsNullLabel: 'Convert empty values to NULL',
      inferNumbersLabel: 'Unquote pure numbers',
      inputTitle: 'CSV Input',
      inputPlaceholder: 'Paste CSV data here (supports quoted commas, escaped quotes "", and multiline fields)...',
      outputTitle: 'Generated SQL INSERT',
      copySql: 'Copy SQL',
      statRows: 'Data Rows',
      statCols: 'Columns',
      statStmts: 'Statements',
      statNumbers: 'Numbers',
      statStrings: 'Strings',
      statNulls: 'NULLs',
      readyHint: 'Ready to execute in your SQL client.',
      tipsTitle: 'Parsing & Escaping Rules',
      tipsBody:
        'RFC 4180 compliant parser handles commas and newlines inside double-quoted fields as well as escaped double quotes (""). Pure numbers (excluding leading-zero codes like 00123) are emitted unquoted when type inference is enabled; empty cells become NULL when enabled; all other values are wrapped in single quotes with internal single quotes doubled (\'\').',
      formatError: (res: CsvToSqlResult): string => {
        const code = res.errorCode as CsvToSqlErrorCode
        switch (code) {
          case 'EMPTY_INPUT':
            return 'Please paste CSV content to generate SQL INSERT statements.'
          case 'EMPTY_TABLE_NAME':
            return 'Please enter a table name.'
          case 'UNCLOSED_QUOTE':
            return `Unclosed double quote detected starting at line ${res.errorLine ?? '?'}.`
          case 'INCONSISTENT_COLUMNS':
            return `Inconsistent column count at line ${res.errorLine ?? '?'} (record #${res.errorRow ?? '?'}): expected ${res.expectedColumns ?? '?'} columns, got ${res.actualColumns ?? '?'}.`
          case 'NO_DATA_ROWS':
            return 'Only the header row was found. Add at least one data row or disable "First row as column headers".'
          case 'INVALID_BATCH_SIZE':
            return 'Rows per batch must be an integer greater than or equal to 1.'
          default:
            return 'Unable to generate SQL from the provided CSV.'
        }
      },
    }
  }

  if (language === 'ja-JP') {
    return {
      examplesLabel: 'サンプル',
      exampleNames: {
        'users-basic': 'MySQL・複数行＋引用符/改行',
        'products-pg': 'PostgreSQL・セミコロン＋1行1文',
        'orders-batch': 'SQL Server・TSV＋ヘッダーなし＋2行分割',
      } as Record<string, string>,
      reset: 'リセット',
      clear: 'クリア',
      optionsTitle: 'SQL・CSV オプション',
      dialectLabel: 'SQL 方言プリセット',
      dialects: {
        mysql: 'MySQL (`col`)',
        postgresql: 'PostgreSQL ("col")',
        sqlserver: 'SQL Server ([col])',
      } as Record<SqlDialectPreset, string>,
      tableNameLabel: 'テーブル名',
      tableNamePlaceholder: '例: users / public.users',
      delimiterLabel: '区切り文字',
      delimiters: {
        auto: '自動判定',
        ',': 'カンマ (,)',
        '\t': 'タブ (\\t)',
        ';': 'セミコロン (;)',
      } as Record<CsvDelimiterOption, string>,
      detectedLabel: '自動判定',
      quoteStyleLabel: '識別子の引用符',
      quoteStyles: {
        backtick: 'バッククォート (`col`)',
        double: 'ダブルクォート ("col")',
        bracket: '角括弧 ([col])',
        none: 'なし (col)',
      } as Record<IdentifierQuoteStyle, string>,
      insertModeLabel: 'INSERT 形式',
      insertModes: {
        multi: '複数行 VALUES をまとめる',
        single: '1行ごとに INSERT',
      } as Record<InsertMode, string>,
      batchSizeLabel: '1バッチあたりの行数',
      hasHeaderLabel: '1行目をカラム名（ヘッダー）として扱う',
      emptyAsNullLabel: '空の値を NULL に変換',
      inferNumbersLabel: '純粋な数値は引用符なしで出力',
      inputTitle: 'CSV 入力',
      inputPlaceholder: 'CSV データを貼り付けてください（引用符内のカンマ・改行・"" エスケープに対応）...',
      outputTitle: '生成された SQL INSERT',
      copySql: 'SQL をコピー',
      statRows: 'データ行数',
      statCols: '列数',
      statStmts: 'SQL 文数',
      statNumbers: '数値',
      statStrings: '文字列',
      statNulls: 'NULL',
      readyHint: 'SQL クライアントにそのまま貼り付けて実行できます。',
      tipsTitle: '解析・エスケープ仕様',
      tipsBody:
        'RFC 4180 準拠のパーサーで、ダブルクォート内のカンマ・改行や "" エスケープを正確に解析します。純粋な数値（00123 のような先頭ゼロコードを除く）は引用符なしで出力し、空セルは設定に応じて NULL に変換、その他の文字列はシングルクォートで囲み内部の \' を \'\' に二重化します。',
      formatError: (res: CsvToSqlResult): string => {
        const code = res.errorCode as CsvToSqlErrorCode
        switch (code) {
          case 'EMPTY_INPUT':
            return 'SQL INSERT を生成するには CSV データを入力してください。'
          case 'EMPTY_TABLE_NAME':
            return 'テーブル名を入力してください。'
          case 'UNCLOSED_QUOTE':
            return `${res.errorLine ?? '?'} 行目から始まるダブルクォートが閉じられていません。`
          case 'INCONSISTENT_COLUMNS':
            return `${res.errorLine ?? '?'} 行目（第 ${res.errorRow ?? '?'} レコード）の列数が一致しません（期待: ${res.expectedColumns ?? '?'} 列、実際: ${res.actualColumns ?? '?'} 列）。`
          case 'NO_DATA_ROWS':
            return 'ヘッダー行のみでデータ行がありません。データ行を追加するか、「1行目をカラム名として扱う」をオフにしてください。'
          case 'INVALID_BATCH_SIZE':
            return '1バッチあたりの行数は 1 以上の整数で指定してください。'
          default:
            return '入力された CSV から SQL を生成できませんでした。'
        }
      },
    }
  }

  return {
    examplesLabel: '快捷示例',
    exampleNames: {
      'users-basic': 'MySQL · 多行合并 + 引号/换行',
      'products-pg': 'PostgreSQL · 分号分隔 + 逐行 INSERT',
      'orders-batch': 'SQL Server · TSV + 无表头 + 每批2行',
    } as Record<string, string>,
    reset: '重置',
    clear: '清空',
    optionsTitle: 'SQL 与 CSV 选项',
    dialectLabel: 'SQL 方言预设',
    dialects: {
      mysql: 'MySQL (`col`)',
      postgresql: 'PostgreSQL ("col")',
      sqlserver: 'SQL Server ([col])',
    } as Record<SqlDialectPreset, string>,
    tableNameLabel: '表名',
    tableNamePlaceholder: '例如 users 或 public.users',
    delimiterLabel: '分隔符',
    delimiters: {
      auto: '自动探测',
      ',': '逗号 (,)',
      '\t': '制表符 (\\t)',
      ';': '分号 (;)',
    } as Record<CsvDelimiterOption, string>,
    detectedLabel: '已探测',
    quoteStyleLabel: '列名/表名引号',
    quoteStyles: {
      backtick: '反引号 (`col`)',
      double: '双引号 ("col")',
      bracket: '方括号 ([col])',
      none: '不加引号 (col)',
    } as Record<IdentifierQuoteStyle, string>,
    insertModeLabel: '生成模式',
    insertModes: {
      multi: '多行 VALUES 合并一条',
      single: '每行一条 INSERT',
    } as Record<InsertMode, string>,
    batchSizeLabel: '每批行数',
    hasHeaderLabel: '首行作为表头（列名）',
    emptyAsNullLabel: '空值转为 NULL',
    inferNumbersLabel: '纯数字不加引号',
    inputTitle: 'CSV 输入',
    inputPlaceholder: '粘贴 CSV 内容（支持引号内逗号、换行与双引号 "" 转义）...',
    outputTitle: '生成的 SQL INSERT',
    copySql: '复制 SQL',
    statRows: '数据行数',
    statCols: '列数',
    statStmts: '语句数',
    statNumbers: '数值',
    statStrings: '字符串',
    statNulls: 'NULL',
    readyHint: '可直接粘贴到数据库客户端执行。',
    tipsTitle: '解析与转义说明',
    tipsBody:
      '内置 RFC 4180 解析器，正确处理引号内的逗号、换行及双引号转义（""）。开启类型推断时，纯数字（排除 00123 这类前导零编号）不加引号；空值按开关转为 NULL 或空字符串；其余字符串自动用单引号包裹并将内部单引号双写转义（\'\'）。',
    formatError: (res: CsvToSqlResult): string => {
      const code = res.errorCode as CsvToSqlErrorCode
      switch (code) {
        case 'EMPTY_INPUT':
          return '请输入 CSV 内容以生成 SQL INSERT 语句。'
        case 'EMPTY_TABLE_NAME':
          return '请输入目标表名。'
        case 'UNCLOSED_QUOTE':
          return `第 ${res.errorLine ?? '?'} 行存在未闭合的双引号，请检查引号配对。`
        case 'INCONSISTENT_COLUMNS':
          return `第 ${res.errorLine ?? '?'} 行（第 ${res.errorRow ?? '?'} 条记录）列数不一致：应为 ${res.expectedColumns ?? '?'} 列，实际为 ${res.actualColumns ?? '?'} 列。`
        case 'NO_DATA_ROWS':
          return '当前仅有表头行，缺少数据行。请补充数据行或关闭“首行作为表头”。'
        case 'INVALID_BATCH_SIZE':
          return '每批行数必须为大于等于 1 的整数。'
        default:
          return '无法解析当前 CSV 输入。'
      }
    },
  }
}

export default function CsvToSqlInsertGenerator() {
  const { language } = useI18n()
  const ui = useMemo(() => getUiCopy(language), [language])

  const defaultExample = CSV_TO_SQL_EXAMPLES[0]
  const [rawCsv, setRawCsv] = useState(defaultExample.csv)
  const [options, setOptions] = useState<CsvToSqlOptions>({
    ...DEFAULT_CSV_TO_SQL_OPTIONS,
    ...defaultExample.options,
  })
  const [batchSizeText, setBatchSizeText] = useState(
    String(defaultExample.options.batchSize ?? DEFAULT_CSV_TO_SQL_OPTIONS.batchSize),
  )

  const parsedBatchSize = useMemo(() => {
    if (batchSizeText.trim() === '') return Number.NaN
    const n = Number(batchSizeText)
    return Number.isInteger(n) ? n : Number.NaN
  }, [batchSizeText])

  const effectiveOptions: CsvToSqlOptions = useMemo(
    () => ({
      ...options,
      batchSize: parsedBatchSize,
    }),
    [options, parsedBatchSize],
  )

  const result = useMemo(
    () => generateCsvToSqlInsert(rawCsv, effectiveOptions),
    [rawCsv, effectiveOptions],
  )

  const applyExample = (exampleId: string) => {
    const example = CSV_TO_SQL_EXAMPLES.find((e) => e.id === exampleId)
    if (!example) return
    const next: CsvToSqlOptions = { ...DEFAULT_CSV_TO_SQL_OPTIONS, ...example.options }
    setRawCsv(example.csv)
    setOptions(next)
    setBatchSizeText(String(next.batchSize))
  }

  const handleReset = () => {
    const next: CsvToSqlOptions = { ...DEFAULT_CSV_TO_SQL_OPTIONS, ...defaultExample.options }
    setRawCsv(defaultExample.csv)
    setOptions(next)
    setBatchSizeText(String(next.batchSize))
  }

  const handleClear = () => {
    setRawCsv('')
  }

  const updateOption = <K extends keyof CsvToSqlOptions>(key: K, value: CsvToSqlOptions[K]) => {
    setOptions((prev) => ({ ...prev, [key]: value }))
  }

  const applyDialectPreset = (dialect: SqlDialectPreset) => {
    setOptions((prev) => ({ ...prev, quoteStyle: DIALECT_QUOTE_STYLE[dialect] }))
  }

  const detectedDelimiterLabel = (d: ResolvedCsvDelimiter) => ui.delimiters[d]

  return (
    <ToolPage>
      <div className="flex flex-col gap-6">
        {/* Preset bar */}
        <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 dark:text-gray-300 mr-1">
              <Sparkles className="w-4 h-4 text-brand-500" />
              {ui.examplesLabel}:
            </span>
            {CSV_TO_SQL_EXAMPLES.map((example) => (
              <button
                key={example.id}
                type="button"
                onClick={() => applyExample(example.id)}
                className="btn-secondary btn-sm"
              >
                {ui.exampleNames[example.id] ?? example.id}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="btn-ghost btn-sm inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{ui.reset}</span>
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="btn-ghost btn-sm inline-flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{ui.clear}</span>
            </button>
          </div>
        </div>

        {/* Options card */}
        <div className="card p-4 sm:p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-100 flex items-center gap-2">
              <Database className="w-4 h-4 text-brand-500" />
              {ui.optionsTitle}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-gray-500 dark:text-gray-400">{ui.dialectLabel}:</span>
              {(['mysql', 'postgresql', 'sqlserver'] as SqlDialectPreset[]).map((dialect) => {
                const active = options.quoteStyle === DIALECT_QUOTE_STYLE[dialect]
                return (
                  <button
                    key={dialect}
                    type="button"
                    onClick={() => applyDialectPreset(dialect)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors border ${
                      active
                        ? 'bg-brand-500 text-white border-brand-500'
                        : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-brand-400'
                    }`}
                  >
                    {ui.dialects[dialect]}
                  </button>
                )
              })}
              {result.ok && options.delimiter === 'auto' && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800">
                  {ui.detectedLabel}: {detectedDelimiterLabel(result.stats.detectedDelimiter)}
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Table name */}
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                {ui.tableNameLabel}
              </span>
              <input
                type="text"
                value={options.tableName}
                onChange={(e) => updateOption('tableName', e.target.value)}
                placeholder={ui.tableNamePlaceholder}
                className="input-base font-mono text-sm"
              />
            </label>

            {/* Delimiter */}
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                {ui.delimiterLabel}
              </span>
              <select
                value={options.delimiter}
                onChange={(e) => updateOption('delimiter', e.target.value as CsvDelimiterOption)}
                className="input-base text-sm"
              >
                {(['auto', ',', '\t', ';'] as CsvDelimiterOption[]).map((delim) => (
                  <option key={delim} value={delim}>
                    {ui.delimiters[delim]}
                  </option>
                ))}
              </select>
            </label>

            {/* Identifier quote style */}
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                {ui.quoteStyleLabel}
              </span>
              <select
                value={options.quoteStyle}
                onChange={(e) => updateOption('quoteStyle', e.target.value as IdentifierQuoteStyle)}
                className="input-base text-sm"
              >
                {(['backtick', 'double', 'bracket', 'none'] as IdentifierQuoteStyle[]).map(
                  (style) => (
                    <option key={style} value={style}>
                      {ui.quoteStyles[style]}
                    </option>
                  ),
                )}
              </select>
            </label>

            {/* Insert mode */}
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                {ui.insertModeLabel}
              </span>
              <select
                value={options.insertMode}
                onChange={(e) => updateOption('insertMode', e.target.value as InsertMode)}
                className="input-base text-sm"
              >
                {(['multi', 'single'] as InsertMode[]).map((mode) => (
                  <option key={mode} value={mode}>
                    {ui.insertModes[mode]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-1 border-t border-gray-100 dark:border-gray-800">
            <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={options.hasHeader}
                onChange={(e) => updateOption('hasHeader', e.target.checked)}
                className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
              />
              <span>{ui.hasHeaderLabel}</span>
            </label>

            <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={options.emptyAsNull}
                onChange={(e) => updateOption('emptyAsNull', e.target.checked)}
                className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
              />
              <span>{ui.emptyAsNullLabel}</span>
            </label>

            <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={options.inferNumbers}
                onChange={(e) => updateOption('inferNumbers', e.target.checked)}
                className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
              />
              <span>{ui.inferNumbersLabel}</span>
            </label>

            {options.insertMode === 'multi' && (
              <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200">
                <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                  {ui.batchSizeLabel}:
                </span>
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={batchSizeText}
                  onChange={(e) => setBatchSizeText(e.target.value)}
                  className="input-base w-24 py-1 text-sm font-mono"
                />
              </label>
            )}
          </div>
        </div>

        {/* Stats bar */}
        {result.ok && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="card p-3 flex flex-col gap-0.5">
              <span className="text-xs text-gray-500 dark:text-gray-400">{ui.statRows}</span>
              <span className="text-lg font-semibold font-mono text-gray-900 dark:text-gray-100">
                {result.stats.rowCount}
              </span>
            </div>
            <div className="card p-3 flex flex-col gap-0.5">
              <span className="text-xs text-gray-500 dark:text-gray-400">{ui.statCols}</span>
              <span className="text-lg font-semibold font-mono text-gray-900 dark:text-gray-100">
                {result.stats.columnCount}
              </span>
            </div>
            <div className="card p-3 flex flex-col gap-0.5">
              <span className="text-xs text-gray-500 dark:text-gray-400">{ui.statStmts}</span>
              <span className="text-lg font-semibold font-mono text-brand-600 dark:text-brand-400">
                {result.stats.statementCount}
              </span>
            </div>
            <div className="card p-3 flex flex-col gap-0.5">
              <span className="text-xs text-gray-500 dark:text-gray-400">{ui.statNumbers}</span>
              <span className="text-lg font-semibold font-mono text-gray-900 dark:text-gray-100">
                {result.stats.numberCount}
              </span>
            </div>
            <div className="card p-3 flex flex-col gap-0.5">
              <span className="text-xs text-gray-500 dark:text-gray-400">{ui.statStrings}</span>
              <span className="text-lg font-semibold font-mono text-gray-900 dark:text-gray-100">
                {result.stats.stringCount}
              </span>
            </div>
            <div className="card p-3 flex flex-col gap-0.5">
              <span className="text-xs text-gray-500 dark:text-gray-400">{ui.statNulls}</span>
              <span className="text-lg font-semibold font-mono text-gray-900 dark:text-gray-100">
                {result.stats.nullCount}
              </span>
            </div>
          </div>
        )}

        {/* Input / Output two-column workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Input Card */}
          <div className="card p-4 sm:p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-100 flex items-center gap-2">
                <Table className="w-4 h-4 text-brand-500" />
                {ui.inputTitle}
              </h2>
              <span className="text-xs text-gray-400 font-mono">
                {rawCsv.length} chars
              </span>
            </div>
            <textarea
              value={rawCsv}
              onChange={(e) => setRawCsv(e.target.value)}
              placeholder={ui.inputPlaceholder}
              spellCheck={false}
              rows={14}
              className="input-base font-mono text-xs sm:text-sm leading-relaxed resize-y min-h-[280px]"
            />
          </div>

          {/* Output Card */}
          <div className="card p-4 sm:p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-100 flex items-center gap-2">
                <Database className="w-4 h-4 text-brand-500" />
                {ui.outputTitle}
              </h2>
              <CopyButton text={result.ok ? result.sql : ''} label={ui.copySql} />
            </div>

            {!result.ok ? (
              <div className="rounded-lg border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/30 p-4 flex items-start gap-3 text-sm text-red-700 dark:text-red-300">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <div className="flex flex-col gap-1">
                  <span className="font-mono text-xs font-semibold opacity-80">
                    {result.errorCode}
                  </span>
                  <span>{ui.formatError(result)}</span>
                </div>
              </div>
            ) : (
              <>
                <textarea
                  readOnly
                  value={result.sql}
                  spellCheck={false}
                  rows={14}
                  className="input-base font-mono text-xs sm:text-sm leading-relaxed resize-y min-h-[280px] bg-gray-50 dark:bg-gray-900/60"
                />
                <div className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{ui.readyHint}</span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Tips Card */}
        <div className="card p-4 sm:p-5 flex flex-col gap-2">
          <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-100">
            {ui.tipsTitle}
          </h3>
          <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
            {ui.tipsBody}
          </p>
        </div>
      </div>
    </ToolPage>
  )
}
