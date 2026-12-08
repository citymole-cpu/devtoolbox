import { useMemo, useState, type DragEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeftRight,
  Download,
  FileCode2,
  FileJson2,
  Info,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import { downloadFile } from '../../lib/utils'
import {
  jsonToYaml,
  type YamlNullHandling,
  type YamlQuoteStyle,
} from '../../lib/jsonToYaml'

const SAMPLE_CONFIG = `{
  "app": {
    "name": "devtoolbox-api",
    "version": "2.4.0",
    "debug": false,
    "timezone": "UTC+8",
    "sslCert": null
  },
  "server": {
    "host": "0.0.0.0",
    "port": 8080,
    "timeoutSeconds": 30.5,
    "allowedOrigins": [
      "https://zapbits.xyz",
      "http://localhost:5173"
    ]
  },
  "logging": {
    "level": "info",
    "tag": "#production",
    "format": "time: level\\nmessage"
  }
}`

const SAMPLE_NESTED_DATA = `{
  "organization": "Acme Cloud",
  "active": true,
  "metadata": {
    "region": "ap-east-1",
    "code": "007",
    "flag": "true",
    "deprecatedNote": null
  },
  "services": [
    {
      "id": "svc-gateway",
      "replicas": 3,
      "ports": [80, 443],
      "env": {
        "LOG_FORMAT": "json",
        "WEBHOOK_URL": "https://hooks.example.com/notify?token=demo"
      }
    },
    {
      "id": "svc-worker",
      "replicas": 2,
      "ports": [],
      "labels": {},
      "schedule": "cron: 0 * * * *"
    }
  ]
}`

export default function JsonToYaml() {
  const { language } = useI18n()
  const [input, setInput] = useState(SAMPLE_CONFIG)
  const [indent, setIndent] = useState<2 | 4>(2)
  const [quoteStyle, setQuoteStyle] = useState<YamlQuoteStyle>('needed')
  const [nullHandling, setNullHandling] = useState<YamlNullHandling>('null')
  const [isDragging, setIsDragging] = useState(false)
  const [dropError, setDropError] = useState<string | null>(null)

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        indentLabel: 'YAML Indent',
        indent2: '2 Spaces',
        indent4: '4 Spaces',
        quoteLabel: 'Quote Style',
        quoteNeeded: 'Quote When Needed',
        quoteAlways: 'Always Double-Quote',
        nullLabel: 'Null Handling',
        nullKeep: 'Keep as null',
        nullTilde: 'Use ~',
        nullEmpty: 'Empty Value',
        nullOmit: 'Omit null Fields',
        samplesLabel: 'Samples:',
        sampleConfig: 'App Config',
        sampleNested: 'Nested Data',
        clear: 'Clear',
        copy: 'Copy',
        download: 'Download .yaml',
        swapLabel: 'YAML → JSON',
        inputTitle: 'JSON Input',
        outputTitle: 'YAML Output',
        dropHint: 'Drop .json file here',
        inputPlaceholder:
          'Paste JSON or drag & drop a .json file here to convert to YAML in real time...',
        outputPlaceholder: 'Converted YAML output will appear here',
        emptyNotice:
          'Input is empty. Paste valid JSON, drop a .json file, or click one of the 2 samples above.',
        fileTypeError: 'Please drop a .json file (or UTF-8 text file).',
        syntaxError: 'JSON Syntax Error',
        lineCol: (line: number, col: number | null) =>
          col !== null ? `Line ${line}, Column ${col}` : `Line ${line}`,
        linesUnit: 'lines',
        charsUnit: 'chars',
        keysLabel: 'keys',
        depthLabel: 'depth',
        featureHint:
          'Pure client-side JSON to YAML serializer: handles nested objects & arrays, special-character escaping (colons, #, newlines, reserved literals), configurable indentation, quote style, and null handling.',
      }
    }
    if (language === 'ja-JP') {
      return {
        indentLabel: 'YAML インデント',
        indent2: 'スペース 2',
        indent4: 'スペース 4',
        quoteLabel: 'クォート形式',
        quoteNeeded: '必要時のみクォート',
        quoteAlways: '常にダブルクォート',
        nullLabel: 'null の扱い',
        nullKeep: 'null を維持',
        nullTilde: '~ に変換',
        nullEmpty: '空値にする',
        nullOmit: 'null フィールドを除外',
        samplesLabel: 'サンプル:',
        sampleConfig: 'アプリ設定',
        sampleNested: 'ネストデータ',
        clear: 'クリア',
        copy: 'コピー',
        download: '.yaml をダウンロード',
        swapLabel: 'YAML → JSON',
        inputTitle: 'JSON 入力',
        outputTitle: 'YAML 出力',
        dropHint: '.json ファイルをドロップ',
        inputPlaceholder:
          'JSON を貼り付けるか .json ファイルをドロップするとリアルタイムで YAML に変換します...',
        outputPlaceholder: '変換された YAML がここに表示されます',
        emptyNotice:
          '入力が空です。有効な JSON を貼り付けるか、.json ファイルをドロップ、または上のサンプルをご利用ください。',
        fileTypeError: '.json ファイルをドロップしてください。',
        syntaxError: 'JSON 構文エラー',
        lineCol: (line: number, col: number | null) =>
          col !== null ? `${line} 行目、${col} 列目` : `${line} 行目`,
        linesUnit: '行',
        charsUnit: '文字',
        keysLabel: 'キー',
        depthLabel: '階層',
        featureHint:
          '純粋なフロントエンド JSON → YAML シリアライザです。ネストされたオブジェクト・配列、特殊文字（コロン、#、改行、予約語）のクォート処理、インデント・クォート・null オプションに対応しています。',
      }
    }
    return {
      indentLabel: 'YAML 缩进',
      indent2: '2 空格',
      indent4: '4 空格',
      quoteLabel: '引号风格',
      quoteNeeded: '需要时加引号',
      quoteAlways: '始终双引号',
      nullLabel: '空值处理',
      nullKeep: '保留 null',
      nullTilde: '转为 ~',
      nullEmpty: '输出为空白',
      nullOmit: '忽略 null 字段',
      samplesLabel: '示例模板:',
      sampleConfig: '应用配置',
      sampleNested: '嵌套数据',
      clear: '清空',
      copy: '复制',
      download: '下载 .yaml',
      swapLabel: '交换：YAML → JSON',
      inputTitle: 'JSON 输入',
      outputTitle: 'YAML 输出',
      dropHint: '松开以导入 .json 文件',
      inputPlaceholder:
        '在此粘贴 JSON 或拖入 .json 文件，实时转换为标准 YAML...',
      outputPlaceholder: '转换后的 YAML 将显示在这里',
      emptyNotice:
        '当前输入为空，请粘贴合法 JSON、拖入 .json 文件或点击上方示例一键填入。',
      fileTypeError: '请拖入 .json 格式的文本文件。',
      syntaxError: 'JSON 语法错误',
      lineCol: (line: number, col: number | null) =>
        col !== null ? `第 ${line} 行，第 ${col} 列` : `第 ${line} 行`,
      linesUnit: '行',
      charsUnit: '字符',
      keysLabel: '字段',
      depthLabel: '深度',
      featureHint:
        '纯前端手写 JSON → YAML 序列化器，无需后端上传：支持多层嵌套对象与数组、冒号/# /换行及关键字等特殊字符自动加引号、缩进/引号/空值处理可配。',
    }
  }, [language])

  const result = useMemo(
    () =>
      jsonToYaml(input, {
        indent,
        quoteStyle,
        nullHandling,
      }),
    [input, indent, quoteStyle, nullHandling]
  )

  const isEmptyInput = input.trim().length === 0

  const handleDownload = () => {
    if (!result.yaml) return
    downloadFile(result.yaml, 'converted.yaml', 'text/yaml;charset=utf-8')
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
    setDropError(null)

    const file = e.dataTransfer.files?.[0]
    if (!file) return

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
      setInput(content)
    } catch {
      setDropError(ui.fileTypeError)
    }
  }

  return (
    <ToolPage
      title="JSON 转 YAML"
      description="将 JSON 数据一键转换为规范 YAML，支持嵌套对象数组、特殊字符转义与格式选项"
    >
      <div className="card p-6 flex flex-col gap-6">
        {/* Options & Presets Bar */}
        <div className="p-4 bg-gray-50 dark:bg-gray-900/60 rounded-xl border flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            {/* Indent selector */}
            <div className="flex items-center gap-2.5">
              <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 whitespace-nowrap">
                {ui.indentLabel}
              </label>
              <select
                value={indent}
                onChange={e => setIndent(Number(e.target.value) as 2 | 4)}
                className="select-field"
              >
                <option value={2}>{ui.indent2}</option>
                <option value={4}>{ui.indent4}</option>
              </select>
            </div>

            {/* Quote style selector */}
            <div className="flex items-center gap-2.5">
              <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 whitespace-nowrap">
                {ui.quoteLabel}
              </label>
              <select
                value={quoteStyle}
                onChange={e => setQuoteStyle(e.target.value as YamlQuoteStyle)}
                className="select-field"
              >
                <option value="needed">{ui.quoteNeeded}</option>
                <option value="always-double">{ui.quoteAlways}</option>
              </select>
            </div>

            {/* Null handling selector */}
            <div className="flex items-center gap-2.5">
              <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 whitespace-nowrap">
                {ui.nullLabel}
              </label>
              <select
                value={nullHandling}
                onChange={e => setNullHandling(e.target.value as YamlNullHandling)}
                className="select-field"
              >
                <option value="null">{ui.nullKeep}</option>
                <option value="tilde">{ui.nullTilde}</option>
                <option value="empty">{ui.nullEmpty}</option>
                <option value="omit">{ui.nullOmit}</option>
              </select>
            </div>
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
                  setInput(SAMPLE_CONFIG)
                }}
                className="btn-secondary btn-sm"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{ui.sampleConfig}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDropError(null)
                  setInput(SAMPLE_NESTED_DATA)
                }}
                className="btn-secondary btn-sm"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{ui.sampleNested}</span>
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
              <Link to="/text/yaml-to-json" className="btn-secondary btn-sm">
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>{ui.swapLabel}</span>
              </Link>
              <CopyButton text={result.yaml} label={ui.copy} />
              <button
                type="button"
                onClick={handleDownload}
                disabled={!result.yaml}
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
              {result.error.snippet && (
                <pre className="mt-2 p-2.5 rounded-lg bg-red-100/70 dark:bg-red-950/60 font-mono text-xs overflow-x-auto leading-relaxed">
                  {result.error.snippet}
                </pre>
              )}
            </div>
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

          {/* YAML Output Panel */}
          <div className="p-4 bg-emerald-50/40 dark:bg-emerald-950/15 rounded-xl border border-emerald-200/80 dark:border-emerald-900 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label className="font-semibold text-emerald-700 dark:text-emerald-300 text-sm flex items-center gap-1.5">
                <FileCode2 className="w-4 h-4" />
                <span>{ui.outputTitle}</span>
              </label>
              <div className="flex items-center gap-2">
                {result.stats && (
                  <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                    {result.stats.keys} {ui.keysLabel} · {result.stats.depth}{' '}
                    {ui.depthLabel} · {result.stats.lines} {ui.linesUnit}
                  </span>
                )}
                <CopyButton text={result.yaml} />
              </div>
            </div>
            <textarea
              value={result.yaml}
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
