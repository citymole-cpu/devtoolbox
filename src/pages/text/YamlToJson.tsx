import { useMemo, useState } from 'react'
import {
  AlertCircle,
  Download,
  FileCode2,
  FileJson2,
  Info,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import { downloadFile } from '../../lib/utils'
import { yamlToJson } from '../../lib/yamlToJson'

const SAMPLE_APP_CONFIG = `# Application runtime configuration
app:
  name: "devtoolbox-api" # Service identifier
  version: "2.4.0"
  debug: false
  timezone: 'UTC+8'
  ssl_cert: null
  welcome_banner: |
    Welcome to DevToolBox API
    All requests are validated locally.

# HTTP server settings
server:
  host: 0.0.0.0
  port: 8080 # Listen port
  timeout_seconds: 30.5
  allowed_origins:
    - "https://zapbits.xyz"
    - "http://localhost:5173"

features:
  rate_limit: true
  max_requests_per_min: 120`

const SAMPLE_CI_PIPELINE = `# CI/CD Build & Test Workflow
name: ci-main-pipeline
on:
  push:
    branches:
      - main
      - release/*

# Shared runner defaults via anchor
x-node-defaults: &node_defaults
  image: node:20-alpine
  cache:
    key: npm-lockfile
    paths:
      - node_modules/

jobs:
  lint_and_test:
    <<: *node_defaults
    timeout_minutes: 10
    fail_fast: true
    steps:
      - name: Install dependencies
        run: npm ci
      - name: Run build & checks
        run: >
          npm run build &&
          npm run sitemap

  deploy_preview:
    <<: *node_defaults
    needs:
      - lint_and_test
    environment: staging
    auto_publish: false`

const SAMPLE_MULTI_SERVICE = `# Multi-service container orchestration
version: "3.9"

x-common-env: &common_env
  LOG_LEVEL: info
  TZ: Asia/Shanghai

x-restart-policy: &restart_always
  restart: unless-stopped

services:
  # Reverse proxy & TLS terminator
  gateway:
    <<: *restart_always
    image: nginx:1.27-alpine
    ports:
      - "80:80"
      - "443:443"
    depends_on:
      - api
      - web

  # Backend API service
  api:
    <<: *restart_always
    image: ghcr.io/example/api:latest
    environment:
      <<: *common_env
      PORT: 3000
      REDIS_URL: "redis://cache:6379"
    healthcheck:
      interval: 15s
      retries: 3

  # Redis cache
  cache:
    <<: *restart_always
    image: redis:7-alpine
    volumes:
      - cache_data:/data

volumes:
  cache_data: {}`

export default function YamlToJson() {
  const { language } = useI18n()
  const [input, setInput] = useState(SAMPLE_APP_CONFIG)
  const [indent, setIndent] = useState<2 | 4>(2)
  const [sortKeys, setSortKeys] = useState(false)
  const [preserveComments, setPreserveComments] = useState(false)

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        indentLabel: 'JSON Indent',
        indent2: '2 Spaces',
        indent4: '4 Spaces',
        sortKeysLabel: 'Sort Keys (A–Z)',
        preserveCommentsLabel: 'Preserve Comments as _comment',
        samplesLabel: 'Samples:',
        sampleApp: 'App Config',
        sampleCi: 'CI Pipeline',
        sampleMulti: 'Multi-service Stack',
        clear: 'Clear',
        copy: 'Copy',
        download: 'Download .json',
        inputTitle: 'YAML Input',
        outputTitle: 'JSON Output',
        inputPlaceholder:
          'Paste YAML here to convert to formatted JSON in real time (supports anchors & aliases, multiline strings, comments)...',
        outputPlaceholder: 'Formatted JSON output will appear here',
        emptyNotice:
          'Input is empty. Paste valid YAML or click one of the 3 sample presets above.',
        syntaxError: 'YAML Syntax Error',
        lineCol: (line: number, col: number | null) =>
          col !== null ? `Line ${line}, Column ${col}` : `Line ${line}`,
        linesUnit: 'lines',
        charsUnit: 'chars',
        keysLabel: 'keys',
        depthLabel: 'depth',
        commentsLabel: 'comments',
        docsLabel: 'docs',
        featureHint:
          'Supports nested mappings, lists, literal/folded multiline strings (| / >), quoted scalars, booleans/null/numbers, YAML anchors & aliases (& / * / <<), and optional _comment preservation.',
      }
    }
    if (language === 'ja-JP') {
      return {
        indentLabel: 'JSON インデント',
        indent2: 'スペース 2',
        indent4: 'スペース 4',
        sortKeysLabel: 'キーを昇順ソート (A–Z)',
        preserveCommentsLabel: 'コメントを _comment として保持',
        samplesLabel: 'サンプル:',
        sampleApp: 'アプリ設定',
        sampleCi: 'CI パイプライン',
        sampleMulti: 'マルチサービス構成',
        clear: 'クリア',
        copy: 'コピー',
        download: '.json をダウンロード',
        inputTitle: 'YAML 入力',
        outputTitle: 'JSON 出力',
        inputPlaceholder:
          'YAML を貼り付けるとリアルタイムで整形 JSON に変換します（アンカー/エイリアス・複数行文字列対応）...',
        outputPlaceholder: '変換された JSON がここに表示されます',
        emptyNotice:
          '入力が空です。有効な YAML を貼り付けるか、上の 3 つのサンプルをお試しください。',
        syntaxError: 'YAML 構文エラー',
        lineCol: (line: number, col: number | null) =>
          col !== null ? `${line} 行目、${col} 列目` : `${line} 行目`,
        linesUnit: '行',
        charsUnit: '文字',
        keysLabel: 'キー',
        depthLabel: '階層',
        commentsLabel: 'コメント',
        docsLabel: '文書',
        featureHint:
          'ネスト・配列・複数行文字列（| / >）・クォート・真偽値/null/数値の自動判別、アンカーとエイリアス（& / * / <<）展開、任意の _comment 保持に対応しています。',
      }
    }
    return {
      indentLabel: 'JSON 缩进',
      indent2: '2 空格',
      indent4: '4 空格',
      sortKeysLabel: '按键名排序输出',
      preserveCommentsLabel: '保留注释为 _comment 字段',
      samplesLabel: '示例模板:',
      sampleApp: '应用配置',
      sampleCi: 'CI 流水线',
      sampleMulti: '多服务编排',
      clear: '清空',
      copy: '复制',
      download: '下载 .json',
      inputTitle: 'YAML 输入',
      outputTitle: 'JSON 输出',
      inputPlaceholder:
        '在此粘贴 YAML 配置，实时转换为格式化 JSON（支持锚点别名、多行字符串、类型自动识别）...',
      outputPlaceholder: '转换后的格式化 JSON 将显示在这里',
      emptyNotice: '当前输入为空，请粘贴合法 YAML 或点击上方示例一键填入。',
      syntaxError: 'YAML 语法错误',
      lineCol: (line: number, col: number | null) =>
        col !== null ? `第 ${line} 行，第 ${col} 列` : `第 ${line} 行`,
      linesUnit: '行',
      charsUnit: '字符',
      keysLabel: '字段',
      depthLabel: '深度',
      commentsLabel: '注释',
      docsLabel: '文档',
      featureHint:
        '支持嵌套映射、列表、多行字符串（| / >）、单双引号、布尔/null/数字自动识别、YAML 锚点与别名（& / * / <<）展开，以及可选 _comment 注释保留。',
    }
  }, [language])

  const result = useMemo(
    () =>
      yamlToJson(input, {
        indent,
        sortKeys,
        preserveComments,
      }),
    [input, indent, sortKeys, preserveComments]
  )

  const isEmptyInput = input.trim().length === 0

  const handleDownload = () => {
    if (!result.json) return
    downloadFile(result.json, 'converted.json', 'application/json;charset=utf-8')
  }

  return (
    <ToolPage
      title="YAML 转 JSON"
      description="将 YAML 配置解析并转换为格式化 JSON，支持锚点别名展开与注释保留"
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

            {/* Sort keys toggle */}
            <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={sortKeys}
                onChange={e => setSortKeys(e.target.checked)}
                className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
              />
              <span>{ui.sortKeysLabel}</span>
            </label>

            {/* Preserve comments toggle */}
            <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={preserveComments}
                onChange={e => setPreserveComments(e.target.checked)}
                className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
              />
              <span>{ui.preserveCommentsLabel}</span>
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
                onClick={() => setInput(SAMPLE_APP_CONFIG)}
                className="btn-secondary btn-sm"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{ui.sampleApp}</span>
              </button>
              <button
                type="button"
                onClick={() => setInput(SAMPLE_CI_PIPELINE)}
                className="btn-secondary btn-sm"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{ui.sampleCi}</span>
              </button>
              <button
                type="button"
                onClick={() => setInput(SAMPLE_MULTI_SERVICE)}
                className="btn-secondary btn-sm"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{ui.sampleMulti}</span>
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
          {/* YAML Input Panel */}
          <div className="p-4 bg-brand-50/40 dark:bg-brand-950/15 rounded-xl border border-brand-200/80 dark:border-brand-900 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <label className="font-semibold text-brand-700 dark:text-brand-300 text-sm flex items-center gap-1.5">
                <FileCode2 className="w-4 h-4" />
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
              onChange={e => setInput(e.target.value)}
              placeholder={ui.inputPlaceholder}
              spellCheck={false}
              className="editor-area min-h-[420px] bg-white dark:bg-gray-950"
            />
          </div>

          {/* JSON Output Panel */}
          <div className="p-4 bg-emerald-50/40 dark:bg-emerald-950/15 rounded-xl border border-emerald-200/80 dark:border-emerald-900 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label className="font-semibold text-emerald-700 dark:text-emerald-300 text-sm flex items-center gap-1.5">
                <FileJson2 className="w-4 h-4" />
                <span>{ui.outputTitle}</span>
              </label>
              <div className="flex items-center gap-2">
                {result.stats && (
                  <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                    {result.stats.keys} {ui.keysLabel} · {result.stats.depth}{' '}
                    {ui.depthLabel} · {result.stats.lines} {ui.linesUnit}
                    {result.stats.documents > 1
                      ? ` · ${result.stats.documents} ${ui.docsLabel}`
                      : ''}
                    {preserveComments && result.stats.commentsExtracted > 0
                      ? ` · ${result.stats.commentsExtracted} ${ui.commentsLabel}`
                      : ''}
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
