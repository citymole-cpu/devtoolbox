import { useMemo, useState } from 'react'
import { AlertCircle, CheckCircle2, Database, RotateCcw, Sparkles, Trash2 } from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  DEFAULT_SQL_IN_OPTIONS,
  generateSqlInClause,
  SQL_IN_EXAMPLES,
  type ClauseMode,
  type DelimiterOption,
  type ResolvedDelimiter,
  type SortOrder,
  type SqlInErrorCode,
  type SqlInOptions,
  type ValueMode,
} from '../../lib/sqlInClauseGenerator'

function getUiCopy(language: Language) {
  if (language === 'en-US') {
    return {
      inputTitle: 'Input Values',
      inputPlaceholder: 'Paste values (one per line, or comma / tab / semicolon / space separated)...',
      examplesLabel: 'Presets',
      exampleNames: {
        'user-names': 'Strings + Escaping',
        'order-ids': 'Numeric IDs + Sort',
        'oracle-batch': 'Oracle Batch Split (3/group)',
      } as Record<string, string>,
      reset: 'Reset',
      clear: 'Clear',
      optionsTitle: 'Formatting Options',
      delimiterLabel: 'Delimiter',
      delimiters: {
        auto: 'Auto-detect',
        newline: 'Newline',
        comma: 'Comma (,)',
        tab: 'Tab (\\t)',
        semicolon: 'Semicolon (;)',
        space: 'Whitespace',
      } as Record<DelimiterOption, string>,
      detectedLabel: 'Detected',
      valueModeLabel: 'Value Mode',
      valueModes: {
        string: "String ('a', 'b')",
        number: 'Number (1, 2, 3)',
      } as Record<ValueMode, string>,
      clauseModeLabel: 'Output Format',
      clauseModes: {
        in_only: 'IN (...) Only',
        where_in: 'WHERE col IN (...)',
      } as Record<ClauseMode, string>,
      columnNameLabel: 'Column Name',
      columnNamePlaceholder: 'e.g. user_id',
      negateLabel: 'Use NOT IN',
      deduplicateLabel: 'Deduplicate',
      removeEmptyLabel: 'Remove empty items',
      trimItemsLabel: 'Trim whitespace',
      sortLabel: 'Sort Order',
      sortOrders: {
        none: 'Keep order',
        asc: 'Ascending',
        desc: 'Descending',
      } as Record<SortOrder, string>,
      itemsPerLineLabel: 'Items per line (0 = single line)',
      batchSizeLabel: 'Batch size (0 = no split, 1000 for Oracle)',
      singleLine: 'Single',
      noSplit: 'No split',
      outputTitle: 'Generated SQL',
      copySql: 'Copy SQL',
      statOutput: 'Output Items',
      statRaw: 'Parsed',
      statDuplicates: 'Duplicates Removed',
      statEmpty: 'Empty Removed',
      statChunks: 'IN Groups',
      invalidValuesLabel: 'Invalid numeric values',
      moreCount: (n: number) => `+${n} more`,
      readyHint: 'Ready to paste directly into SQL queries.',
      tipsTitle: 'Tips & SQL Compatibility',
      tipsBody:
        "String mode automatically escapes internal single quotes by doubling them (O'Reilly -> 'O''Reilly'). Number mode strictly validates every value as a legal SQL number. When the list exceeds the batch size (default 1000 for Oracle's IN-list limit), items are split into multiple OR IN (...) groups (or AND NOT IN (...) when negated).",
      errors: {
        EMPTY_INPUT: 'Please enter at least one value to generate an SQL IN clause.',
        INVALID_NUMBER: 'Number mode requires every item to be a valid number.',
        EMPTY_COLUMN_NAME: 'Please enter a column name when generating a WHERE col IN (...) clause.',
        INVALID_BATCH_SIZE: 'Batch size must be an integer greater than or equal to 0.',
        INVALID_ITEMS_PER_LINE: 'Items per line must be an integer greater than or equal to 0.',
      } as Record<SqlInErrorCode, string>,
    }
  }

  if (language === 'ja-JP') {
    return {
      inputTitle: '入力値リスト',
      inputPlaceholder: '値を貼り付けてください（1行1件、またはカンマ・タブ・セミコロン・空白区切り）...',
      examplesLabel: 'サンプル',
      exampleNames: {
        'user-names': '文字列＋引用符エスケープ',
        'order-ids': '数値 ID＋昇順ソート',
        'oracle-batch': 'Oracle 分割（3件ごと）',
      } as Record<string, string>,
      reset: 'リセット',
      clear: 'クリア',
      optionsTitle: '出力オプション',
      delimiterLabel: '区切り文字',
      delimiters: {
        auto: '自動判定',
        newline: '改行',
        comma: 'カンマ (,)',
        tab: 'タブ (\\t)',
        semicolon: 'セミコロン (;)',
        space: '空白',
      } as Record<DelimiterOption, string>,
      detectedLabel: '自動判定',
      valueModeLabel: '値の形式',
      valueModes: {
        string: "文字列 ('a', 'b')",
        number: '数値 (1, 2, 3)',
      } as Record<ValueMode, string>,
      clauseModeLabel: '出力形式',
      clauseModes: {
        in_only: 'IN (...) のみ',
        where_in: 'WHERE col IN (...)',
      } as Record<ClauseMode, string>,
      columnNameLabel: 'カラム名',
      columnNamePlaceholder: '例: user_id',
      negateLabel: 'NOT IN を使用',
      deduplicateLabel: '重複を削除',
      removeEmptyLabel: '空行・空要素を削除',
      trimItemsLabel: '前後の空白を除去',
      sortLabel: '並び替え',
      sortOrders: {
        none: '元の順序',
        asc: '昇順',
        desc: '降順',
      } as Record<SortOrder, string>,
      itemsPerLineLabel: '1行あたりの要素数（0 = 1行出力）',
      batchSizeLabel: '分割サイズ（0 = 分割なし、Oracle 上限 1000）',
      singleLine: '1行',
      noSplit: '分割なし',
      outputTitle: '生成された SQL',
      copySql: 'SQL をコピー',
      statOutput: '出力件数',
      statRaw: '解析件数',
      statDuplicates: '重複除外',
      statEmpty: '空要素除外',
      statChunks: 'IN グループ数',
      invalidValuesLabel: '数値として不正な値',
      moreCount: (n: number) => `ほか ${n} 件`,
      readyHint: 'SQL クエリにそのまま貼り付けて利用できます。',
      tipsTitle: '仕様とデータベース互換性',
      tipsBody:
        "文字列モードでは内部のシングルクォートを二重化（O'Reilly → 'O''Reilly'）して安全にエスケープします。数値モードではすべての要素が有効な数値であることを検証します。件数が分割サイズ（既定 1000、Oracle の IN 上限に対応）を超えると、自動的に複数の OR IN (...)（NOT IN 時は AND NOT IN (...)）へ分割されます。",
      errors: {
        EMPTY_INPUT: 'SQL IN 句を生成するには、1件以上の値を入力してください。',
        INVALID_NUMBER: '数値モードではすべての項目が有効な数値である必要があります。',
        EMPTY_COLUMN_NAME: 'WHERE col IN (...) 形式ではカラム名を入力してください。',
        INVALID_BATCH_SIZE: '分割サイズは 0 以上の整数で指定してください。',
        INVALID_ITEMS_PER_LINE: '1行あたりの要素数は 0 以上の整数で指定してください。',
      } as Record<SqlInErrorCode, string>,
    }
  }

  return {
    inputTitle: '输入值列表',
    inputPlaceholder: '粘贴待转换的值（每行一个，或逗号 / 制表符 / 分号 / 空格分隔）...',
    examplesLabel: '快捷示例',
    exampleNames: {
      'user-names': '示例 1：字符串与引号转义',
      'order-ids': '示例 2：数字 ID 去重排序',
      'oracle-batch': '示例 3：超长分批 OR IN',
    } as Record<string, string>,
    reset: '重置',
    clear: '清空',
    optionsTitle: '生成选项',
    delimiterLabel: '分隔方式',
    delimiters: {
      auto: '自动识别',
      newline: '按行分隔',
      comma: '逗号 (,)',
      tab: '制表符 (\\t)',
      semicolon: '分号 (;)',
      space: '空格/空白',
    } as Record<DelimiterOption, string>,
    detectedLabel: '识别为',
    valueModeLabel: '值类型模式',
    valueModes: {
      string: "字符串 ('a', 'b')",
      number: '数字 (1, 2, 3)',
    } as Record<ValueMode, string>,
    clauseModeLabel: '输出格式',
    clauseModes: {
      in_only: '仅 IN (...)',
      where_in: '完整 WHERE col IN (...)',
    } as Record<ClauseMode, string>,
    columnNameLabel: '列名',
    columnNamePlaceholder: '例如：user_id',
    negateLabel: '使用 NOT IN',
    deduplicateLabel: '去重',
    removeEmptyLabel: '去空行/空项',
    trimItemsLabel: '去除首尾空白',
    sortLabel: '排序方式',
    sortOrders: {
      none: '保持原序',
      asc: '升序',
      desc: '降序',
    } as Record<SortOrder, string>,
    itemsPerLineLabel: '每行输出个数（0 = 单行）',
    batchSizeLabel: '分批上限（0 = 不拆分，1000 适配 Oracle）',
    singleLine: '单行',
    noSplit: '不拆分',
    outputTitle: '生成的 SQL',
    copySql: '复制 SQL',
    statOutput: '输出项数',
    statRaw: '解析项数',
    statDuplicates: '去重移除',
    statEmpty: '空项移除',
    statChunks: 'IN 分组数',
    invalidValuesLabel: '非法数字项',
    moreCount: (n: number) => `等共 ${n} 项`,
    readyHint: '可直接复制粘贴到 SQL 查询语句中使用。',
    tipsTitle: '功能说明与数据库适配',
    tipsBody:
      "字符串模式会自动为每项加单引号并将内部单引号双写转义（如 O'Reilly → 'O''Reilly'）；数字模式不加引号并严格校验每项均为合法数字；当列表超过分批上限（默认 1000，适配 Oracle IN 列表上限）时，会自动拆分为多个 OR IN (...) 分组（勾选 NOT IN 时使用 AND NOT IN (...)）。",
    errors: {
      EMPTY_INPUT: '请输入至少一个值以生成 SQL IN 子句。',
      INVALID_NUMBER: '数字模式下要求每一项都是合法数字，请检查以下内容。',
      EMPTY_COLUMN_NAME: '生成 WHERE col IN (...) 时请填写列名。',
      INVALID_BATCH_SIZE: '分批上限必须为大于等于 0 的整数。',
      INVALID_ITEMS_PER_LINE: '每行输出个数必须为大于等于 0 的整数。',
    } as Record<SqlInErrorCode, string>,
  }
}

export default function SqlInClauseGenerator() {
  const { language } = useI18n()
  const ui = useMemo(() => getUiCopy(language), [language])

  const defaultExample = SQL_IN_EXAMPLES[0]
  const [rawInput, setRawInput] = useState<string>(defaultExample.input)
  const [options, setOptions] = useState<SqlInOptions>({
    ...DEFAULT_SQL_IN_OPTIONS,
    ...defaultExample.options,
  })
  const [itemsPerLineText, setItemsPerLineText] = useState<string>(
    String(defaultExample.options.itemsPerLine ?? DEFAULT_SQL_IN_OPTIONS.itemsPerLine)
  )
  const [batchSizeText, setBatchSizeText] = useState<string>(
    String(defaultExample.options.batchSize ?? DEFAULT_SQL_IN_OPTIONS.batchSize)
  )

  const parsedItemsPerLine = useMemo(() => {
    if (itemsPerLineText.trim() === '') return 0
    const n = Number(itemsPerLineText)
    return Number.isInteger(n) ? n : Number.NaN
  }, [itemsPerLineText])

  const parsedBatchSize = useMemo(() => {
    if (batchSizeText.trim() === '') return 0
    const n = Number(batchSizeText)
    return Number.isInteger(n) ? n : Number.NaN
  }, [batchSizeText])

  const effectiveOptions: SqlInOptions = useMemo(
    () => ({
      ...options,
      itemsPerLine: parsedItemsPerLine,
      batchSize: parsedBatchSize,
    }),
    [options, parsedItemsPerLine, parsedBatchSize]
  )

  const result = useMemo(
    () => generateSqlInClause(rawInput, effectiveOptions),
    [rawInput, effectiveOptions]
  )

  const applyExample = (exampleId: string) => {
    const example = SQL_IN_EXAMPLES.find((e) => e.id === exampleId)
    if (!example) return
    const next: SqlInOptions = { ...DEFAULT_SQL_IN_OPTIONS, ...example.options }
    setRawInput(example.input)
    setOptions(next)
    setItemsPerLineText(String(next.itemsPerLine))
    setBatchSizeText(String(next.batchSize))
  }

  const handleReset = () => {
    const next: SqlInOptions = { ...DEFAULT_SQL_IN_OPTIONS, ...defaultExample.options }
    setRawInput(defaultExample.input)
    setOptions(next)
    setItemsPerLineText(String(next.itemsPerLine))
    setBatchSizeText(String(next.batchSize))
  }

  const handleClear = () => {
    setRawInput('')
  }

  const updateOption = <K extends keyof SqlInOptions>(key: K, value: SqlInOptions[K]) => {
    setOptions((prev) => ({ ...prev, [key]: value }))
  }

  const detectedLabelText = (d: ResolvedDelimiter) => ui.delimiters[d]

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
            {SQL_IN_EXAMPLES.map((example) => (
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
            <button type="button" onClick={handleReset} className="btn-ghost btn-sm inline-flex items-center gap-1.5">
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{ui.reset}</span>
            </button>
            <button type="button" onClick={handleClear} className="btn-ghost btn-sm inline-flex items-center gap-1.5">
              <Trash2 className="w-3.5 h-3.5" />
              <span>{ui.clear}</span>
            </button>
          </div>
        </div>

        {/* Options card */}
        <div className="card p-4 sm:p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-100 flex items-center gap-2">
              <Database className="w-4 h-4 text-brand-500" />
              {ui.optionsTitle}
            </h2>
            {result.ok && options.delimiter === 'auto' && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800">
                {ui.detectedLabel}: {detectedLabelText(result.stats.detectedDelimiter)}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Delimiter */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
                {ui.delimiterLabel}
              </label>
              <select
                value={options.delimiter}
                onChange={(e) => updateOption('delimiter', e.target.value as DelimiterOption)}
                className="input text-sm"
              >
                {(['auto', 'newline', 'comma', 'tab', 'semicolon', 'space'] as DelimiterOption[]).map((opt) => (
                  <option key={opt} value={opt}>
                    {ui.delimiters[opt]}
                  </option>
                ))}
              </select>
            </div>

            {/* Value Mode */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
                {ui.valueModeLabel}
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {(['string', 'number'] as ValueMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => updateOption('valueMode', mode)}
                    className={`px-2.5 py-2 rounded-lg text-xs font-medium border transition-colors ${
                      options.valueMode === mode
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                    }`}
                  >
                    {ui.valueModes[mode]}
                  </button>
                ))}
              </div>
            </div>

            {/* Clause Mode */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
                {ui.clauseModeLabel}
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {(['in_only', 'where_in'] as ClauseMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => updateOption('clauseMode', mode)}
                    className={`px-2.5 py-2 rounded-lg text-xs font-medium border transition-colors ${
                      options.clauseMode === mode
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                    }`}
                  >
                    {ui.clauseModes[mode]}
                  </button>
                ))}
              </div>
            </div>

            {/* Column Name */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
                {ui.columnNameLabel}
              </label>
              <input
                type="text"
                value={options.columnName}
                onChange={(e) => updateOption('columnName', e.target.value)}
                placeholder={ui.columnNamePlaceholder}
                className="input text-sm font-mono"
              />
            </div>

            {/* Sort Order */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
                {ui.sortLabel}
              </label>
              <select
                value={options.sortOrder}
                onChange={(e) => updateOption('sortOrder', e.target.value as SortOrder)}
                className="input text-sm"
              >
                {(['none', 'asc', 'desc'] as SortOrder[]).map((opt) => (
                  <option key={opt} value={opt}>
                    {ui.sortOrders[opt]}
                  </option>
                ))}
              </select>
            </div>

            {/* Items per line */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
                {ui.itemsPerLineLabel}
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={itemsPerLineText}
                  onChange={(e) => setItemsPerLineText(e.target.value)}
                  className="input text-sm font-mono w-24"
                />
                <div className="flex items-center gap-1 flex-wrap">
                  {[0, 1, 5, 10].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setItemsPerLineText(String(v))}
                      className="px-2 py-1 text-xs rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-300"
                    >
                      {v === 0 ? ui.singleLine : v}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Batch size */}
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
                {ui.batchSizeLabel}
              </label>
              <div className="flex items-center gap-1.5 flex-wrap">
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={batchSizeText}
                  onChange={(e) => setBatchSizeText(e.target.value)}
                  className="input text-sm font-mono w-28"
                />
                {[1000, 500, 100, 0].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setBatchSizeText(String(v))}
                    className="px-2 py-1 text-xs rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-300"
                  >
                    {v === 0 ? ui.noSplit : v}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Toggles row */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 border-t border-gray-100 dark:border-gray-800">
            <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={options.deduplicate}
                onChange={(e) => updateOption('deduplicate', e.target.checked)}
                className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
              />
              <span>{ui.deduplicateLabel}</span>
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={options.removeEmpty}
                onChange={(e) => updateOption('removeEmpty', e.target.checked)}
                className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
              />
              <span>{ui.removeEmptyLabel}</span>
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={options.trimItems}
                onChange={(e) => updateOption('trimItems', e.target.checked)}
                className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
              />
              <span>{ui.trimItemsLabel}</span>
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={Boolean(options.negate)}
                onChange={(e) => updateOption('negate', e.target.checked)}
                className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
              />
              <span>{ui.negateLabel}</span>
            </label>
          </div>
        </div>

        {/* Main 2-column Input / Output */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Input Card */}
          <div className="card p-4 sm:p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                {ui.inputTitle}
              </h2>
              <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                {rawInput ? rawInput.replace(/\r\n?/g, '\n').split('\n').length : 0} lines
              </span>
            </div>
            <textarea
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              placeholder={ui.inputPlaceholder}
              rows={12}
              spellCheck={false}
              className="input font-mono text-sm leading-relaxed resize-y min-h-[260px]"
            />
          </div>

          {/* Output Card */}
          <div className="card p-4 sm:p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                {ui.outputTitle}
              </h2>
              <CopyButton text={result.ok ? result.sql : ''} label={ui.copySql} />
            </div>

            {result.ok ? (
              <>
                {/* Stats strip */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 px-2.5 py-2 border border-gray-100 dark:border-gray-800">
                    <div className="text-[11px] text-gray-500 dark:text-gray-400">{ui.statOutput}</div>
                    <div className="text-base font-bold font-mono text-brand-600 dark:text-brand-400">
                      {result.stats.outputCount}
                    </div>
                  </div>
                  <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 px-2.5 py-2 border border-gray-100 dark:border-gray-800">
                    <div className="text-[11px] text-gray-500 dark:text-gray-400">{ui.statRaw}</div>
                    <div className="text-base font-semibold font-mono text-gray-800 dark:text-gray-200">
                      {result.stats.rawCount}
                    </div>
                  </div>
                  <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 px-2.5 py-2 border border-gray-100 dark:border-gray-800">
                    <div className="text-[11px] text-gray-500 dark:text-gray-400">{ui.statDuplicates}</div>
                    <div className="text-base font-semibold font-mono text-gray-800 dark:text-gray-200">
                      {result.stats.duplicateRemovedCount}
                    </div>
                  </div>
                  <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 px-2.5 py-2 border border-gray-100 dark:border-gray-800">
                    <div className="text-[11px] text-gray-500 dark:text-gray-400">{ui.statEmpty}</div>
                    <div className="text-base font-semibold font-mono text-gray-800 dark:text-gray-200">
                      {result.stats.emptyRemovedCount}
                    </div>
                  </div>
                  <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 px-2.5 py-2 border border-gray-100 dark:border-gray-800">
                    <div className="text-[11px] text-gray-500 dark:text-gray-400">{ui.statChunks}</div>
                    <div className="text-base font-semibold font-mono text-gray-800 dark:text-gray-200">
                      {result.stats.chunkCount}
                    </div>
                  </div>
                </div>

                <textarea
                  readOnly
                  value={result.sql}
                  rows={10}
                  spellCheck={false}
                  className="input font-mono text-sm leading-relaxed resize-y min-h-[200px] bg-gray-50 dark:bg-gray-900/70"
                />

                <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>{ui.readyHint}</span>
                </div>
              </>
            ) : 'errorCode' in result ? (
              <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-4 text-sm text-red-700 dark:text-red-300 flex flex-col gap-2">
                <div className="flex items-start gap-2 font-medium">
                  <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <span>{ui.errors[result.errorCode]}</span>
                </div>
                {result.invalidItems && result.invalidItems.length > 0 && (
                  <div className="pl-6 text-xs font-mono break-all text-red-600 dark:text-red-400">
                    {ui.invalidValuesLabel}:{' '}
                    {result.invalidItems.slice(0, 8).join(', ')}
                    {result.invalidItems.length > 8
                      ? ` (${ui.moreCount(result.invalidItems.length - 8)})`
                      : ''}
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>

        {/* Tips card */}
        <div className="card p-4 sm:p-5 flex flex-col gap-1.5">
          <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-100">
            {ui.tipsTitle}
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
            {ui.tipsBody}
          </p>
        </div>
      </div>
    </ToolPage>
  )
}
