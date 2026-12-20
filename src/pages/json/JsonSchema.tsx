import { useMemo, useState } from 'react'
import {
  AlertCircle,
  Download,
  FileJson2,
  Info,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import { downloadFile } from '../../lib/utils'
import {
  JSON_SCHEMA_DRAFT_2020_12,
  JSON_SCHEMA_EXAMPLES,
  generateJsonSchema,
  type JsonSchemaErrorCode,
} from '../../lib/jsonSchemaGenerator'

function getUiCopy(language: Language) {
  if (language === 'en-US') {
    return {
      allRequiredLabel: 'Mark all fields as required',
      additionalPropertiesFalseLabel: 'Set additionalProperties: false',
      detectFormatsLabel: 'Infer string format (date-time / email / uri / uuid)',
      mergeArrayAnyOfLabel: 'Merge heterogeneous array types with anyOf',
      indentLabel: 'Indent',
      indent2: '2 Spaces',
      indent4: '4 Spaces',
      examplesLabel: 'Presets',
      exampleNames: {
        'user-profile': 'User & Formats',
        'array-object-merge': 'Merged Object Array',
        'heterogeneous-anyof': 'Heterogeneous anyOf',
      } as Record<string, string>,
      reset: 'Reset',
      clear: 'Clear',
      copy: 'Copy Schema',
      download: 'Download .json',
      inputTitle: 'JSON Input',
      outputTitle: 'JSON Schema (Draft 2020-12)',
      inputPlaceholder: 'Paste any JSON (object, array, or primitive) to infer a Draft 2020-12 JSON Schema...',
      outputPlaceholder: 'Generated JSON Schema will appear here',
      linesUnit: 'lines',
      charsUnit: 'chars',
      statDraft: 'Spec',
      statProperties: 'Properties',
      statObjects: 'Objects',
      statArrays: 'Arrays',
      statFormats: 'Formats',
      rulesTitle: 'Inference Rules (Draft 2020-12)',
      rulesBody:
        'Recursively infers null, string, boolean, integer, number, array, and object types under Draft 2020-12. Multiple objects inside an array are merged into a single object schema, and integer + float values widen to number. Heterogeneous array elements or field types combine via anyOf when enabled. High-confidence string format detection covers RFC 3339 date-time, email, HTTP/HTTPS uri, and UUID.',
      lineCol: (line: number, col: number | null) =>
        col !== null ? `Line ${line}, Column ${col}` : `Line ${line}`,
      errors: {
        EMPTY_INPUT: 'Please paste JSON input to generate a JSON Schema.',
        INVALID_JSON: 'Invalid JSON syntax',
        INPUT_TOO_LARGE: 'Input JSON is too large (maximum supported size is 2 MB).',
      } as Record<JsonSchemaErrorCode, string>,
    }
  }

  if (language === 'ja-JP') {
    return {
      allRequiredLabel: '全フィールドを required に設定',
      additionalPropertiesFalseLabel: 'additionalProperties: false を付与',
      detectFormatsLabel: '文字列 format を自動推定（date-time / email / uri / uuid）',
      mergeArrayAnyOfLabel: '混在配列を anyOf で統合',
      indentLabel: 'インデント',
      indent2: 'スペース 2',
      indent4: 'スペース 4',
      examplesLabel: 'プリセット',
      exampleNames: {
        'user-profile': 'ユーザー＆形式推定',
        'array-object-merge': 'オブジェクト配列統合',
        'heterogeneous-anyof': '異種混在 anyOf',
      } as Record<string, string>,
      reset: 'リセット',
      clear: 'クリア',
      copy: 'Schema をコピー',
      download: '.json をダウンロード',
      inputTitle: 'JSON 入力',
      outputTitle: 'JSON Schema (Draft 2020-12)',
      inputPlaceholder: 'JSON（オブジェクト・配列・プリミティブ）を貼り付けて Draft 2020-12 JSON Schema を生成...',
      outputPlaceholder: '生成された JSON Schema がここに表示されます',
      linesUnit: '行',
      charsUnit: '文字',
      statDraft: '仕様',
      statProperties: 'プロパティ',
      statObjects: 'オブジェクト',
      statArrays: '配列',
      statFormats: '検出 format',
      rulesTitle: '推論ルール（Draft 2020-12）',
      rulesBody:
        'null / string / boolean / integer / number / array / object を再帰的に推論し、Draft 2020-12 準拠のスキーマを出力します。配列内の複数オブジェクトはプロパティを統合し、整数と小数が混在する場合は number に昇格します。異種要素が混在する配列はスイッチ有効時に anyOf で統合されます。高信頼な文字列 format（date-time / email / uri / uuid）検出にも対応しています。',
      lineCol: (line: number, col: number | null) =>
        col !== null ? `${line} 行目、${col} 列目` : `${line} 行目`,
      errors: {
        EMPTY_INPUT: 'JSON Schema を生成する JSON を入力してください。',
        INVALID_JSON: 'JSON 構文エラー',
        INPUT_TOO_LARGE: '入力 JSON が大きすぎます（上限 2 MB）。',
      } as Record<JsonSchemaErrorCode, string>,
    }
  }

  return {
    allRequiredLabel: '所有字段标为 required',
    additionalPropertiesFalseLabel: '启用 additionalProperties: false',
    detectFormatsLabel: '高置信字符串 format 推断（date-time / email / uri / uuid）',
    mergeArrayAnyOfLabel: '数组异构类型使用 anyOf 合并',
    indentLabel: '缩进',
    indent2: '2 空格',
    indent4: '4 空格',
    examplesLabel: '快捷示例',
    exampleNames: {
      'user-profile': '用户信息与格式',
      'array-object-merge': '多对象数组合并',
      'heterogeneous-anyof': '异构数组 anyOf',
    } as Record<string, string>,
    reset: '重置',
    clear: '清空',
    copy: '复制 Schema',
    download: '下载 .json',
    inputTitle: 'JSON 输入',
    outputTitle: 'JSON Schema（Draft 2020-12）',
    inputPlaceholder: '在此粘贴任意 JSON（对象、数组或基本类型），实时生成 Draft 2020-12 JSON Schema...',
    outputPlaceholder: '生成的 JSON Schema 将显示在这里',
    linesUnit: '行',
    charsUnit: '字符',
    statDraft: '规范版本',
    statProperties: '属性数',
    statObjects: '对象数',
    statArrays: '数组数',
    statFormats: '识别格式',
    rulesTitle: '推断规则说明（Draft 2020-12）',
    rulesBody:
      '递归推断 null、string、boolean、integer、number、array、object 类型并输出 Draft 2020-12 标准 Schema。数组内多个对象自动合并全部属性（整数与小数共存时收敛为 number）；数组含多种异构类型时，开启 anyOf 合并开关将输出 anyOf 联合规则。高置信字符串 format 推断支持 RFC 3339 date-time、email、HTTP/HTTPS uri 与 uuid。',
    lineCol: (line: number, col: number | null) =>
      col !== null ? `第 ${line} 行，第 ${col} 列` : `第 ${line} 行`,
    errors: {
      EMPTY_INPUT: '请输入或粘贴 JSON 数据以生成 JSON Schema。',
      INVALID_JSON: 'JSON 语法解析失败',
      INPUT_TOO_LARGE: '输入的 JSON 内容过大（上限 2 MB）。',
    } as Record<JsonSchemaErrorCode, string>,
  }
}

export default function JsonSchema() {
  const { language } = useI18n()
  const ui = useMemo(() => getUiCopy(language), [language])

  const [input, setInput] = useState<string>(JSON_SCHEMA_EXAMPLES[0].json)
  const [allRequired, setAllRequired] = useState<boolean>(true)
  const [additionalPropertiesFalse, setAdditionalPropertiesFalse] = useState<boolean>(false)
  const [detectFormats, setDetectFormats] = useState<boolean>(true)
  const [mergeArrayAnyOf, setMergeArrayAnyOf] = useState<boolean>(true)
  const [indent, setIndent] = useState<2 | 4>(2)

  const result = useMemo(
    () =>
      generateJsonSchema(input, {
        allRequired,
        additionalPropertiesFalse,
        detectFormats,
        mergeArrayAnyOf,
        indent,
      }),
    [input, allRequired, additionalPropertiesFalse, detectFormats, mergeArrayAnyOf, indent]
  )

  const handleReset = () => {
    setInput(JSON_SCHEMA_EXAMPLES[0].json)
    setAllRequired(true)
    setAdditionalPropertiesFalse(false)
    setDetectFormats(true)
    setMergeArrayAnyOf(true)
    setIndent(2)
  }

  const handleClear = () => {
    setInput('')
  }

  const failureResult = !result.ok && 'errorCode' in result ? result : null
  const successResult = result.ok && 'output' in result ? result : null

  const outputCode = successResult ? successResult.output : ''
  const outputLines = outputCode ? outputCode.split('\n').length : 0
  const totalFormats = successResult
    ? successResult.stats.detectedFormats['date-time'] +
      successResult.stats.detectedFormats.email +
      successResult.stats.detectedFormats.uri +
      successResult.stats.detectedFormats.uuid
    : 0

  const handleDownload = () => {
    if (!outputCode) return
    downloadFile(outputCode, 'schema.json', 'application/schema+json;charset=utf-8')
  }

  return (
    <ToolPage>
      <div className="flex flex-col gap-6">
        {/* Options & Presets Card */}
        <div className="card p-5 flex flex-col gap-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
            <div className="flex flex-col gap-2.5">
              <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-gray-700 dark:text-gray-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={allRequired}
                  onChange={e => setAllRequired(e.target.checked)}
                  className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
                />
                <span>{ui.allRequiredLabel}</span>
              </label>
              <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-gray-700 dark:text-gray-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={additionalPropertiesFalse}
                  onChange={e => setAdditionalPropertiesFalse(e.target.checked)}
                  className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
                />
                <span>{ui.additionalPropertiesFalseLabel}</span>
              </label>
            </div>

            <div className="flex flex-col gap-2.5">
              <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-gray-700 dark:text-gray-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={detectFormats}
                  onChange={e => setDetectFormats(e.target.checked)}
                  className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
                />
                <span>{ui.detectFormatsLabel}</span>
              </label>
              <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-gray-700 dark:text-gray-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={mergeArrayAnyOf}
                  onChange={e => setMergeArrayAnyOf(e.target.checked)}
                  className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
                />
                <span>{ui.mergeArrayAnyOfLabel}</span>
              </label>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-gray-600 dark:text-gray-400">
                {ui.indentLabel}
              </label>
              <select
                value={indent}
                onChange={e => setIndent(Number(e.target.value) as 2 | 4)}
                className="select-field w-full sm:w-44"
              >
                <option value={2}>{ui.indent2}</option>
                <option value={4}>{ui.indent4}</option>
              </select>
            </div>
          </div>

          {/* Presets & Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-gray-200/80 dark:border-gray-800">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-gray-500 dark:text-gray-400 inline-flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                {ui.examplesLabel}:
              </span>
              {JSON_SCHEMA_EXAMPLES.map(example => (
                <button
                  key={example.id}
                  type="button"
                  onClick={() => setInput(example.json)}
                  className="btn-secondary btn-sm text-xs"
                >
                  {ui.exampleNames[example.id] ?? example.id}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleReset}
                className="btn-ghost btn-sm text-xs inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {ui.reset}
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="btn-ghost btn-sm text-xs inline-flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {ui.clear}
              </button>
            </div>
          </div>
        </div>

        {/* Error Banner */}
        {failureResult && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-4 flex items-start gap-3 text-sm text-red-700 dark:text-red-300"
          >
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="flex flex-col gap-1 min-w-0">
              <div className="font-medium flex flex-wrap items-center gap-2">
                <span>{ui.errors[failureResult.errorCode]}</span>
                {failureResult.line !== null && (
                  <span className="px-2 py-0.5 rounded bg-red-100 dark:bg-red-900/60 font-mono text-xs">
                    {ui.lineCol(failureResult.line, failureResult.column)}
                  </span>
                )}
              </div>
              {failureResult.errorCode === 'INVALID_JSON' && (
                <div className="text-xs opacity-90 font-mono break-all">{failureResult.message}</div>
              )}
              <div className="text-xs opacity-75 font-mono">Error Code: {failureResult.errorCode}</div>
            </div>
          </div>
        )}

        {/* Stats Summary */}
        {successResult && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="card p-3.5">
              <div className="text-xs text-gray-500 dark:text-gray-400">{ui.statDraft}</div>
              <div
                className="mt-1 font-mono text-sm font-semibold text-brand-600 dark:text-brand-400 truncate"
                title={JSON_SCHEMA_DRAFT_2020_12}
              >
                Draft 2020-12
              </div>
            </div>
            <div className="card p-3.5">
              <div className="text-xs text-gray-500 dark:text-gray-400">{ui.statProperties}</div>
              <div className="mt-1 font-mono text-sm font-semibold text-gray-900 dark:text-gray-100">
                {successResult.stats.propertyCount}
              </div>
            </div>
            <div className="card p-3.5">
              <div className="text-xs text-gray-500 dark:text-gray-400">{ui.statObjects}</div>
              <div className="mt-1 font-mono text-sm font-semibold text-gray-900 dark:text-gray-100">
                {successResult.stats.objectCount}
              </div>
            </div>
            <div className="card p-3.5">
              <div className="text-xs text-gray-500 dark:text-gray-400">{ui.statArrays}</div>
              <div className="mt-1 font-mono text-sm font-semibold text-gray-900 dark:text-gray-100">
                {successResult.stats.arrayCount}
              </div>
            </div>
            <div className="card p-3.5 col-span-2 sm:col-span-1">
              <div className="text-xs text-gray-500 dark:text-gray-400">{ui.statFormats}</div>
              <div className="mt-1 font-mono text-sm font-semibold text-gray-900 dark:text-gray-100">
                {totalFormats}
              </div>
            </div>
          </div>
        )}

        {/* Two-Column Editor & Output */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* JSON Input */}
          <div className="card p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileJson2 className="w-4 h-4 text-brand-500" />
                <span className="font-semibold text-sm text-gray-900 dark:text-gray-100">
                  {ui.inputTitle}
                </span>
              </div>
              <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                {input ? `${input.split('\n').length} ${ui.linesUnit} · ${input.length} ${ui.charsUnit}` : ''}
              </span>
            </div>
            <textarea
              value={input}
              onChange={e => setInput(e.target.value)}
              rows={18}
              spellCheck={false}
              placeholder={ui.inputPlaceholder}
              className="input font-mono text-sm leading-relaxed resize-y min-h-[360px]"
            />
          </div>

          {/* JSON Schema Output */}
          <div className="card p-5 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileJson2 className="w-4 h-4 text-emerald-500" />
                <span className="font-semibold text-sm text-gray-900 dark:text-gray-100">
                  {ui.outputTitle}
                </span>
                {outputCode && (
                  <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                    {outputLines} {ui.linesUnit}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <CopyButton text={outputCode} label={ui.copy} />
                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={!outputCode}
                  className="btn-secondary btn-sm text-xs inline-flex items-center gap-1 disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{ui.download}</span>
                </button>
              </div>
            </div>
            <pre className="flex-1 min-h-[360px] max-h-[600px] overflow-auto rounded-xl bg-gray-950 text-gray-100 p-4 font-mono text-sm leading-relaxed border border-gray-800 whitespace-pre">
              {outputCode || (
                <span className="text-gray-500">{ui.outputPlaceholder}</span>
              )}
            </pre>
          </div>
        </div>

        {/* Rules Explanation Card */}
        <div className="card p-5 flex items-start gap-3">
          <Info className="w-5 h-5 text-brand-500 shrink-0 mt-0.5" />
          <div className="flex flex-col gap-1 text-sm">
            <div className="font-semibold text-gray-900 dark:text-gray-100">
              {ui.rulesTitle}
            </div>
            <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
              {ui.rulesBody}
            </p>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
