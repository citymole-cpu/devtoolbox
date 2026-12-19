import { useMemo, useState } from 'react'
import {
  AlertCircle,
  Download,
  FileCode2,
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
  JSON_TO_ZOD_EXAMPLES,
  jsonToZod,
  type JsonToZodErrorCode,
} from '../../lib/jsonToZod'

function getUiCopy(language: Language) {
  if (language === 'en-US') {
    return {
      rootNameLabel: 'Root Type Name',
      rootNamePlaceholder: 'Schema',
      indentLabel: 'Indent',
      indent2: '2 Spaces',
      indent4: '4 Spaces',
      detectFormatsLabel: 'Detect .datetime() / .email() / .url()',
      allOptionalLabel: 'Mark all fields .optional()',
      includeImportLabel: 'Include import { z } from "zod"',
      includeInferLabel: 'Include z.infer type export',
      examplesLabel: 'Presets',
      exampleNames: {
        'user-profile': 'User & Orders',
        'api-array': 'Merged Object Array',
        'mixed-types': 'Mixed Types & Matrix',
      } as Record<string, string>,
      reset: 'Reset',
      clear: 'Clear',
      copy: 'Copy Zod',
      download: 'Download .ts',
      inputTitle: 'JSON Input',
      outputTitle: 'Zod Schema Output',
      inputPlaceholder: 'Paste any JSON (object, array, or primitive) to generate a Zod schema...',
      outputPlaceholder: 'Generated Zod schema will appear here',
      linesUnit: 'lines',
      charsUnit: 'chars',
      statSchema: 'Schema',
      statFields: 'Fields',
      statObjects: 'Objects',
      statArrays: 'Arrays',
      statFormats: 'Formats',
      rulesTitle: 'Inference Rules',
      rulesBody:
        'Integers emit z.number().int(), floats emit z.number(). Standalone null emits z.null(); null mixed with other types appends .nullable(). Multiple objects in an array are merged and missing keys get .optional(). Empty arrays emit z.array(z.unknown()). String format detection (.datetime() / .email() / .url()) is enabled by default and can be toggled off above.',
      lineCol: (line: number, col: number | null) =>
        col !== null ? `Line ${line}, Column ${col}` : `Line ${line}`,
      errors: {
        EMPTY_INPUT: 'Please paste JSON input to generate a Zod schema.',
        INVALID_JSON: 'Invalid JSON syntax',
        INPUT_TOO_LARGE: 'Input JSON is too large (maximum supported size is 2 MB).',
      } as Record<JsonToZodErrorCode, string>,
    }
  }

  if (language === 'ja-JP') {
    return {
      rootNameLabel: 'ルート型名',
      rootNamePlaceholder: 'Schema',
      indentLabel: 'インデント',
      indent2: 'スペース 2',
      indent4: 'スペース 4',
      detectFormatsLabel: '.datetime() / .email() / .url() を自動検出',
      allOptionalLabel: '全フィールドに .optional() を付与',
      includeImportLabel: 'import { z } from "zod" を含める',
      includeInferLabel: 'z.infer 型エクスポートを含める',
      examplesLabel: 'プリセット',
      exampleNames: {
        'user-profile': 'ユーザー＆注文',
        'api-array': 'オブジェクト配列マージ',
        'mixed-types': '複合型＆ネスト配列',
      } as Record<string, string>,
      reset: 'リセット',
      clear: 'クリア',
      copy: 'Zod をコピー',
      download: '.ts をダウンロード',
      inputTitle: 'JSON 入力',
      outputTitle: 'Zod スキーマ出力',
      inputPlaceholder: 'JSON（オブジェクト・配列・プリミティブ）を貼り付けて Zod スキーマを生成...',
      outputPlaceholder: '生成された Zod スキーマがここに表示されます',
      linesUnit: '行',
      charsUnit: '文字',
      statSchema: 'スキーマ名',
      statFields: 'フィールド',
      statObjects: 'オブジェクト',
      statArrays: '配列',
      statFormats: '検出形式',
      rulesTitle: '推論ルール',
      rulesBody:
        '整数は z.number().int()、小数は z.number() になります。単独の null は z.null()、他の型と混在する場合は .nullable() を付与します。配列内の複数オブジェクトはフィールドを統合し、欠損キーに .optional() を付けます。空配列は z.array(z.unknown()) になります。文字列形式（.datetime() / .email() / .url()）の自動検出はデフォルト有効で、上のスイッチでオフにできます。',
      lineCol: (line: number, col: number | null) =>
        col !== null ? `${line} 行目、${col} 列目` : `${line} 行目`,
      errors: {
        EMPTY_INPUT: 'Zod スキーマを生成する JSON を入力してください。',
        INVALID_JSON: 'JSON 構文エラー',
        INPUT_TOO_LARGE: '入力 JSON が大きすぎます（上限 2 MB）。',
      } as Record<JsonToZodErrorCode, string>,
    }
  }

  return {
    rootNameLabel: '根类型名',
    rootNamePlaceholder: 'Schema',
    indentLabel: '缩进',
    indent2: '2 空格',
    indent4: '4 空格',
    detectFormatsLabel: '自动识别 .datetime() / .email() / .url()',
    allOptionalLabel: '全部字段标记 .optional()',
    includeImportLabel: '包含 import { z } from "zod"',
    includeInferLabel: '包含 z.infer 类型导出',
    examplesLabel: '快捷示例',
    exampleNames: {
      'user-profile': '用户与订单',
      'api-array': '对象数组合并',
      'mixed-types': '混合类型与二维数组',
    } as Record<string, string>,
    reset: '重置',
    clear: '清空',
    copy: '复制代码',
    download: '下载 .ts 文件',
    inputTitle: 'JSON 输入',
    outputTitle: 'Zod Schema 输出',
    inputPlaceholder: '在此粘贴任意 JSON（对象、数组或基本类型），实时生成 Zod Schema...',
    outputPlaceholder: '生成的 Zod Schema 代码将显示在这里',
    linesUnit: '行',
    charsUnit: '字符',
    statSchema: 'Schema 名称',
    statFields: '字段数',
    statObjects: '对象数',
    statArrays: '数组数',
    statFormats: '识别格式',
    rulesTitle: '类型推断口径说明',
    rulesBody:
      '整数生成 z.number().int()，含小数时退化为 z.number()；单独 null 生成 z.null()，与其他类型并存时统一追加 .nullable()；数组内多个对象自动合并字段，缺失字段标记 .optional()；空数组生成 z.array(z.unknown())。字符串自动识别 ISO 日期时间（.datetime()）、邮箱（.email()）与链接（.url()）默认开启，可在上方开关关闭。',
    lineCol: (line: number, col: number | null) =>
      col !== null ? `第 ${line} 行，第 ${col} 列` : `第 ${line} 行`,
    errors: {
      EMPTY_INPUT: '请输入或粘贴 JSON 数据以生成 Zod Schema。',
      INVALID_JSON: 'JSON 语法解析失败',
      INPUT_TOO_LARGE: '输入的 JSON 内容过大（上限 2 MB）。',
    } as Record<JsonToZodErrorCode, string>,
  }
}

export default function JsonToZod() {
  const { language } = useI18n()
  const ui = useMemo(() => getUiCopy(language), [language])

  const [input, setInput] = useState<string>(JSON_TO_ZOD_EXAMPLES[0].json)
  const [rootName, setRootName] = useState<string>('Schema')
  const [indent, setIndent] = useState<2 | 4>(2)
  const [detectStringFormats, setDetectStringFormats] = useState<boolean>(true)
  const [allOptional, setAllOptional] = useState<boolean>(false)
  const [includeImport, setIncludeImport] = useState<boolean>(true)
  const [includeInferType, setIncludeInferType] = useState<boolean>(true)

  const result = useMemo(
    () =>
      jsonToZod(input, {
        rootName,
        indent,
        detectStringFormats,
        allOptional,
        includeImport,
        includeInferType,
      }),
    [input, rootName, indent, detectStringFormats, allOptional, includeImport, includeInferType]
  )

  const handleReset = () => {
    setInput(JSON_TO_ZOD_EXAMPLES[0].json)
    setRootName('Schema')
    setIndent(2)
    setDetectStringFormats(true)
    setAllOptional(false)
    setIncludeImport(true)
    setIncludeInferType(true)
  }

  const handleClear = () => {
    setInput('')
  }

  const failureResult = !result.ok && 'errorCode' in result ? result : null
  const successResult = result.ok && 'code' in result ? result : null

  const handleDownload = () => {
    if (!successResult) return
    const filename = `${successResult.typeName.charAt(0).toLowerCase()}${successResult.typeName.slice(1)}.schema.ts`
    downloadFile(successResult.code, filename, 'text/typescript;charset=utf-8')
  }

  const outputCode = successResult ? successResult.code : ''
  const outputLines = outputCode ? outputCode.split('\n').length : 0
  const totalFormats = successResult
    ? successResult.stats.detectedFormats.datetime +
      successResult.stats.detectedFormats.email +
      successResult.stats.detectedFormats.url
    : 0

  return (
    <ToolPage>
      <div className="flex flex-col gap-6">
        {/* Options & Presets Card */}
        <div className="card p-5 flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Root Type Name */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-gray-600 dark:text-gray-400">
                {ui.rootNameLabel}
              </label>
              <input
                type="text"
                value={rootName}
                onChange={e => setRootName(e.target.value)}
                placeholder={ui.rootNamePlaceholder}
                className="input-field font-mono"
              />
            </div>

            {/* Indent */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-gray-600 dark:text-gray-400">
                {ui.indentLabel}
              </label>
              <select
                value={indent}
                onChange={e => setIndent(Number(e.target.value) as 2 | 4)}
                className="select-field w-full"
              >
                <option value={2}>{ui.indent2}</option>
                <option value={4}>{ui.indent4}</option>
              </select>
            </div>

            {/* Toggles */}
            <div className="flex flex-col justify-center gap-2 pt-1">
              <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-gray-700 dark:text-gray-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={detectStringFormats}
                  onChange={e => setDetectStringFormats(e.target.checked)}
                  className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
                />
                <span>{ui.detectFormatsLabel}</span>
              </label>
              <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-gray-700 dark:text-gray-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={allOptional}
                  onChange={e => setAllOptional(e.target.checked)}
                  className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
                />
                <span>{ui.allOptionalLabel}</span>
              </label>
            </div>
          </div>

          {/* Secondary toggles + Action buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-gray-200/80 dark:border-gray-800">
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeImport}
                  onChange={e => setIncludeImport(e.target.checked)}
                  className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
                />
                <span>{ui.includeImportLabel}</span>
              </label>
              <label className="inline-flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeInferType}
                  onChange={e => setIncludeInferType(e.target.checked)}
                  className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
                />
                <span>{ui.includeInferLabel}</span>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-gray-500 dark:text-gray-400 inline-flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                {ui.examplesLabel}:
              </span>
              {JSON_TO_ZOD_EXAMPLES.map(example => (
                <button
                  key={example.id}
                  type="button"
                  onClick={() => {
                    setInput(example.json)
                    setRootName(example.rootName)
                  }}
                  className="btn-secondary btn-sm text-xs"
                >
                  {ui.exampleNames[example.id] ?? example.id}
                </button>
              ))}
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
              <div className="text-xs text-gray-500 dark:text-gray-400">{ui.statSchema}</div>
              <div
                className="mt-1 font-mono text-sm font-semibold text-brand-600 dark:text-brand-400 truncate"
                title={successResult.schemaName}
              >
                {successResult.schemaName}
              </div>
            </div>
            <div className="card p-3.5">
              <div className="text-xs text-gray-500 dark:text-gray-400">{ui.statFields}</div>
              <div className="mt-1 font-mono text-sm font-semibold text-gray-900 dark:text-gray-100">
                {successResult.stats.fieldCount}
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
                <FileCode2 className="w-4 h-4 text-brand-500" />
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

          {/* Zod Output */}
          <div className="card p-5 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileCode2 className="w-4 h-4 text-emerald-500" />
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
