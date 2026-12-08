import { useMemo, useState } from 'react'
import { AlertCircle, Download, FileCode2, Info, Sparkles, Trash2 } from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import { downloadFile } from '../../lib/utils'
import {
  jsonToRust,
  sanitizeRustTypeName,
  type RustFieldNaming,
  type RustOptionalMode,
} from '../../lib/jsonToRust'

const SAMPLE_USER_INFO = `{
  "id": 1001,
  "user_name": "ferris_dev",
  "displayName": "Ferris the Crab",
  "email": "ferris@rust-lang.org",
  "is_active": true,
  "balance": 128.5,
  "nickname": null,
  "roles": ["admin", "maintainer"],
  "empty_tags": [],
  "profile": {
    "avatarUrl": "https://example.com/ferris.png",
    "bio": "Systems programmer",
    "verified_at": null
  }
}`

const SAMPLE_ORDER = `{
  "orderId": "ORD-2026-8842",
  "createdAt": "2026-12-08T08:30:00Z",
  "totalAmount": 349.9,
  "paid": true,
  "couponCode": null,
  "customer": {
    "userId": 42,
    "fullName": "Alice Chen",
    "vipLevel": 3
  },
  "items": [
    {
      "sku": "RS-BOOK-01",
      "title": "Rust Programming Guide",
      "quantity": 1,
      "unitPrice": 99.9,
      "discount": 10.0
    },
    {
      "sku": "KB-MECH-02",
      "title": "Mechanical Keyboard",
      "quantity": 1,
      "unitPrice": 260.0
    }
  ],
  "notes": []
}`

const SAMPLE_CONFIG = `{
  "appName": "gateway-service",
  "version": "2.4.0",
  "debug": false,
  "server": {
    "host": "0.0.0.0",
    "port": 8080,
    "timeoutSecs": 30,
    "tls": {
      "enabled": true,
      "certPath": "/etc/ssl/cert.pem",
      "keyPath": "/etc/ssl/key.pem"
    }
  },
  "databases": [
    {
      "name": "primary",
      "url": "postgres://localhost:5432/app",
      "poolSize": 16,
      "readOnly": false
    }
  ],
  "featureFlags": {
    "rateLimit": true,
    "betaUsers": []
  }
}`

export default function JsonToRust() {
  const { language } = useI18n()
  const [input, setInput] = useState(SAMPLE_USER_INFO)
  const [rootName, setRootName] = useState('Root')
  const [fieldNaming, setFieldNaming] = useState<RustFieldNaming>('snake_case')
  const [pascalCaseTypes, setPascalCaseTypes] = useState(true)
  const [optionalMode, setOptionalMode] = useState<RustOptionalMode>('auto')
  const [deriveSerde, setDeriveSerde] = useState(true)
  const [serdeAttrs, setSerdeAttrs] = useState(true)
  const [usePub, setUsePub] = useState(true)
  const [indent, setIndent] = useState<2 | 4>(4)

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        rootNameLabel: 'Root Struct Name',
        rootNamePlaceholder: 'Root',
        fieldNamingLabel: 'Field Naming',
        fieldSnake: 'snake_case',
        fieldPreserve: 'Preserve Original',
        optionalLabel: 'Optional Fields (Option<T>)',
        optAuto: 'Auto (null / missing)',
        optAll: 'All Option<T>',
        optNone: 'Null only',
        indentLabel: 'Indent',
        indent2: '2 Spaces',
        indent4: '4 Spaces',
        pascalTypeLabel: 'PascalCase type names',
        deriveSerdeLabel: '#[derive(Serialize, Deserialize)]',
        serdeAttrsLabel: '#[serde(...)] attributes',
        pubLabel: 'pub visibility',
        samplesLabel: 'Samples:',
        sampleUser: 'User Info',
        sampleOrder: 'Product Order',
        sampleConfig: 'Nested Config',
        clear: 'Clear',
        copy: 'Copy',
        download: 'Download .rs',
        inputTitle: 'JSON Input',
        outputTitle: 'Rust Struct Output',
        inputPlaceholder: 'Paste JSON here to generate Rust structs with serde annotations in real time...',
        outputPlaceholder: 'Generated Rust struct definitions will appear here',
        emptyNotice: 'Input is empty. Paste valid JSON or click one of the 3 sample presets above.',
        syntaxError: 'JSON Syntax Error',
        lineCol: (line: number, col: number | null) =>
          col !== null ? `Line ${line}, Column ${col}` : `Line ${line}`,
        linesUnit: 'lines',
        charsUnit: 'chars',
        mappingHint:
          'Type mapping: string → String · int → i64 · float → f64 · bool → bool · null → Option<serde_json::Value> · object → struct · array → Vec<T> · [] → Vec<serde_json::Value>',
      }
    }
    if (language === 'ja-JP') {
      return {
        rootNameLabel: 'ルート構造体名',
        rootNamePlaceholder: 'Root',
        fieldNamingLabel: 'フィールド命名規則',
        fieldSnake: 'snake_case',
        fieldPreserve: '元の名前を保持',
        optionalLabel: '省略可能フィールド (Option<T>)',
        optAuto: '自動推論 (null / 欠損)',
        optAll: 'すべて Option<T>',
        optNone: 'null のみ',
        indentLabel: 'インデント',
        indent2: 'スペース 2',
        indent4: 'スペース 4',
        pascalTypeLabel: '型名を PascalCase に変換',
        deriveSerdeLabel: '#[derive(Serialize, Deserialize)]',
        serdeAttrsLabel: '#[serde(...)] 属性を生成',
        pubLabel: 'pub 可視性を付与',
        samplesLabel: 'サンプル:',
        sampleUser: 'ユーザー情報',
        sampleOrder: '商品注文',
        sampleConfig: 'ネスト設定',
        clear: 'クリア',
        copy: 'コピー',
        download: '.rs をダウンロード',
        inputTitle: 'JSON 入力',
        outputTitle: 'Rust 構造体出力',
        inputPlaceholder: 'JSON を貼り付けるとリアルタイムで serde 付き Rust 構造体を生成します...',
        outputPlaceholder: '生成された Rust 構造体がここに表示されます',
        emptyNotice: '入力が空です。有効な JSON を貼り付けるか、上の 3 つのサンプルをお試しください。',
        syntaxError: 'JSON 構文エラー',
        lineCol: (line: number, col: number | null) =>
          col !== null ? `${line} 行目、${col} 列目` : `${line} 行目`,
        linesUnit: '行',
        charsUnit: '文字',
        mappingHint:
          '型マッピング: string → String · 整数 → i64 · 浮動小数 → f64 · bool → bool · null → Option<serde_json::Value> · object → struct · 配列 → Vec<T> · [] → Vec<serde_json::Value>',
      }
    }
    return {
      rootNameLabel: '根结构体名',
      rootNamePlaceholder: 'Root',
      fieldNamingLabel: '字段命名风格',
      fieldSnake: 'snake_case (Rust 规范)',
      fieldPreserve: '保持原样',
      optionalLabel: '可选字段处理 (Option<T>)',
      optAuto: '自动推断 (null / 缺失)',
      optAll: '全部 Option<T>',
      optNone: '仅 null 字段',
      indentLabel: '缩进',
      indent2: '2 空格',
      indent4: '4 空格',
      pascalTypeLabel: '类型名转 PascalCase',
      deriveSerdeLabel: '#[derive(Serialize, Deserialize)]',
      serdeAttrsLabel: '生成 #[serde(...)] 注解',
      pubLabel: '生成 pub 公开修饰符',
      samplesLabel: '示例模板:',
      sampleUser: '用户信息',
      sampleOrder: '商品订单',
      sampleConfig: '嵌套配置',
      clear: '清空',
      copy: '复制',
      download: '下载 .rs 文件',
      inputTitle: 'JSON 输入',
      outputTitle: 'Rust 结构体输出',
      inputPlaceholder: '在此粘贴 JSON，实时生成带 serde 注解的 Rust struct 定义...',
      outputPlaceholder: '生成的 Rust 结构体代码将显示在这里',
      emptyNotice: '当前输入为空，请粘贴合法 JSON 或点击上方示例一键填入。',
      syntaxError: 'JSON 语法错误',
      lineCol: (line: number, col: number | null) =>
        col !== null ? `第 ${line} 行，第 ${col} 列` : `第 ${line} 行`,
      linesUnit: '行',
      charsUnit: '字符',
      mappingHint:
        '类型映射：string → String · 整数 → i64 · 浮点 → f64 · bool → bool · null → Option<serde_json::Value> · 对象 → 嵌套 struct · 数组 → Vec<T> · 空数组 → Vec<serde_json::Value>',
    }
  }, [language])

  const result = useMemo(
    () =>
      jsonToRust(input, {
        rootName,
        fieldNaming,
        pascalCaseTypes,
        optionalMode,
        deriveSerde,
        serdeAttrs,
        usePub,
        indent,
      }),
    [
      input,
      rootName,
      fieldNaming,
      pascalCaseTypes,
      optionalMode,
      deriveSerde,
      serdeAttrs,
      usePub,
      indent,
    ]
  )

  const isEmptyInput = input.trim().length === 0

  const handleDownload = () => {
    if (!result.code) return
    const safeName = sanitizeRustTypeName(rootName, 'Root', pascalCaseTypes)
    const snakeFile = safeName
      .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
      .toLowerCase()
    downloadFile(result.code, `${snakeFile}.rs`, 'text/rust;charset=utf-8')
  }

  return (
    <ToolPage
      title="JSON → Rust Struct"
      description="粘贴 JSON 生成带 serde 注解的 Rust struct 定义"
    >
      <div className="card p-6 flex flex-col gap-6">
        {/* Options Bar */}
        <div className="p-4 bg-gray-50 dark:bg-gray-900/60 rounded-xl border flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Root Struct Name */}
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

            {/* Field Naming */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-gray-600 dark:text-gray-400">
                {ui.fieldNamingLabel}
              </label>
              <select
                value={fieldNaming}
                onChange={e => setFieldNaming(e.target.value as RustFieldNaming)}
                className="select-field w-full"
              >
                <option value="snake_case">{ui.fieldSnake}</option>
                <option value="preserve">{ui.fieldPreserve}</option>
              </select>
            </div>

            {/* Optional Mode */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-gray-600 dark:text-gray-400">
                {ui.optionalLabel}
              </label>
              <select
                value={optionalMode}
                onChange={e => setOptionalMode(e.target.value as RustOptionalMode)}
                className="select-field w-full"
              >
                <option value="auto">{ui.optAuto}</option>
                <option value="all">{ui.optAll}</option>
                <option value="none">{ui.optNone}</option>
              </select>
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
                <option value={4}>{ui.indent4}</option>
                <option value={2}>{ui.indent2}</option>
              </select>
            </div>
          </div>

          {/* Toggle Checkboxes */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={pascalCaseTypes}
                onChange={e => setPascalCaseTypes(e.target.checked)}
                className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
              />
              <span>{ui.pascalTypeLabel}</span>
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={deriveSerde}
                onChange={e => setDeriveSerde(e.target.checked)}
                className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
              />
              <span className="font-mono text-xs sm:text-sm">{ui.deriveSerdeLabel}</span>
            </label>
            <label
              className={`inline-flex items-center gap-2 text-sm cursor-pointer select-none ${
                deriveSerde
                  ? 'text-gray-700 dark:text-gray-300'
                  : 'text-gray-400 dark:text-gray-600 cursor-not-allowed'
              }`}
            >
              <input
                type="checkbox"
                checked={serdeAttrs}
                disabled={!deriveSerde}
                onChange={e => setSerdeAttrs(e.target.checked)}
                className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500 disabled:opacity-50"
              />
              <span>{ui.serdeAttrsLabel}</span>
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={usePub}
                onChange={e => setUsePub(e.target.checked)}
                className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
              />
              <span>{ui.pubLabel}</span>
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
                  setInput(SAMPLE_USER_INFO)
                  setRootName('UserProfile')
                }}
                className="btn-secondary btn-sm"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{ui.sampleUser}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setInput(SAMPLE_ORDER)
                  setRootName('ProductOrder')
                }}
                className="btn-secondary btn-sm"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{ui.sampleOrder}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setInput(SAMPLE_CONFIG)
                  setRootName('AppConfig')
                }}
                className="btn-secondary btn-sm"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{ui.sampleConfig}</span>
              </button>
              <button
                type="button"
                onClick={() => setInput('')}
                disabled={!input}
                className="btn-secondary btn-sm"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{ui.clear}</span>
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <CopyButton text={result.code} label={ui.copy} />
              <button
                type="button"
                onClick={handleDownload}
                disabled={!result.code}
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

        {/* Syntax Error Banner */}
        {result.error && (
          <div className="p-4 rounded-xl border border-red-200 dark:border-red-900 bg-red-50/70 dark:bg-red-950/30 text-red-700 dark:text-red-300 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div className="min-w-0 text-sm">
              <div className="font-semibold flex flex-wrap items-center gap-2">
                <span>{ui.syntaxError}</span>
                {result.error.line !== null && (
                  <span className="px-2 py-0.5 rounded bg-red-100 dark:bg-red-900/60 font-mono text-xs">
                    {ui.lineCol(result.error.line, result.error.column)}
                  </span>
                )}
              </div>
              <p className="mt-1 font-mono text-xs break-all opacity-90">
                {result.error.message}
              </p>
            </div>
          </div>
        )}

        {/* Responsive Dual Panels */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* JSON Input Panel */}
          <div className="p-4 bg-brand-50/40 dark:bg-brand-950/15 rounded-xl border border-brand-200/80 dark:border-brand-900 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <label className="font-semibold text-brand-700 dark:text-brand-300 text-sm flex items-center gap-1.5">
                <FileCode2 className="w-4 h-4" />
                <span>{ui.inputTitle}</span>
              </label>
              {input && (
                <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                  {input.split('\n').length} {ui.linesUnit} · {input.length} {ui.charsUnit}
                </span>
              )}
            </div>
            <textarea
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder={ui.inputPlaceholder}
              spellCheck={false}
              className="editor-area min-h-[400px] bg-white dark:bg-gray-950"
            />
          </div>

          {/* Rust Output Panel */}
          <div className="p-4 bg-emerald-50/40 dark:bg-emerald-950/15 rounded-xl border border-emerald-200/80 dark:border-emerald-900 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <label className="font-semibold text-emerald-700 dark:text-emerald-300 text-sm flex items-center gap-1.5">
                <FileCode2 className="w-4 h-4" />
                <span>{ui.outputTitle}</span>
              </label>
              <div className="flex items-center gap-2">
                {result.code && (
                  <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                    {result.code.split('\n').length} {ui.linesUnit}
                  </span>
                )}
                <CopyButton text={result.code} />
              </div>
            </div>
            <textarea
              value={result.code}
              readOnly
              placeholder={ui.outputPlaceholder}
              spellCheck={false}
              className="editor-area min-h-[400px] bg-white dark:bg-gray-950"
            />
          </div>
        </div>

        {/* Type Mapping Hint */}
        <p className="text-xs text-gray-500 dark:text-gray-400 font-mono leading-relaxed">
          {ui.mappingHint}
        </p>
      </div>
    </ToolPage>
  )
}
