import { useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import { marked } from 'marked'
import {
  AlertCircle,
  Code2,
  Download,
  Eye,
  FileCode2,
  FileText,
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
  HTML_SAMPLES,
  htmlToMarkdown,
  type HtmlToMarkdownErrorInfo,
} from '../../lib/htmlToMarkdown'

function sanitizePreviewHtml(rawHtml: string): string {
  return rawHtml
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, '$1="#"')
}

export default function HtmlToMarkdown() {
  const { language } = useI18n()
  const [input, setInput] = useState(HTML_SAMPLES[0].html)
  const [bulletMarker, setBulletMarker] = useState<'-' | '*'>('-')
  const [codeFence, setCodeFence] = useState<'```' | '~~~'>('```')
  const [viewMode, setViewMode] = useState<'markdown' | 'preview'>('markdown')
  const [isDragging, setIsDragging] = useState(false)
  const [dropError, setDropError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const ui = useMemo(() => {
    const formatErrorTitle = (err: HtmlToMarkdownErrorInfo): string => {
      if (language === 'en-US') {
        switch (err.code) {
          case 'EMPTY_TAG':
            return 'Empty HTML Tag'
          case 'EMPTY_CONTENT':
            return 'No Convertible Content'
          case 'INVALID_TAG_NAME':
            return 'Invalid Tag Name'
          case 'UNCLOSED_TAG_BRACKET':
            return 'Unclosed Tag Bracket'
          case 'UNCLOSED_ATTRIBUTE_QUOTE':
            return 'Unclosed Attribute Quote'
          case 'UNCLOSED_COMMENT':
            return 'Unclosed HTML Comment'
          case 'UNCLOSED_TAG':
            return 'Unclosed HTML Tag'
          case 'MISMATCHED_TAG':
            return 'Mismatched Closing Tag'
          case 'UNEXPECTED_CLOSING_TAG':
            return 'Unexpected Closing Tag'
          default:
            return 'Invalid HTML Input'
        }
      }
      if (language === 'ja-JP') {
        switch (err.code) {
          case 'EMPTY_TAG':
            return '空の HTML タグ'
          case 'EMPTY_CONTENT':
            return '変換可能なコンテンツがありません'
          case 'INVALID_TAG_NAME':
            return '不正なタグ名'
          case 'UNCLOSED_TAG_BRACKET':
            return '閉じられていないタグ括弧'
          case 'UNCLOSED_ATTRIBUTE_QUOTE':
            return '閉じられていない属性の引用符'
          case 'UNCLOSED_COMMENT':
            return '閉じられていない HTML コメント'
          case 'UNCLOSED_TAG':
            return '閉じられていない HTML タグ'
          case 'MISMATCHED_TAG':
            return '開始・終了タグの不一致'
          case 'UNEXPECTED_CLOSING_TAG':
            return '対応する開始タグのない終了タグ'
          default:
            return 'HTML 構文エラー'
        }
      }
      switch (err.code) {
        case 'EMPTY_TAG':
          return '空标签语法错误'
        case 'EMPTY_CONTENT':
          return '无可转换的有效内容'
        case 'INVALID_TAG_NAME':
          return '非法标签名'
        case 'UNCLOSED_TAG_BRACKET':
          return '标签括号未闭合'
        case 'UNCLOSED_ATTRIBUTE_QUOTE':
          return '属性值引号未闭合'
        case 'UNCLOSED_COMMENT':
          return 'HTML 注释未闭合'
        case 'UNCLOSED_TAG':
          return 'HTML 标签未闭合'
        case 'MISMATCHED_TAG':
          return '标签闭合不匹配'
        case 'UNEXPECTED_CLOSING_TAG':
          return '多余的闭合标签'
        default:
          return 'HTML 格式错误'
      }
    }

    const formatErrorDesc = (err: HtmlToMarkdownErrorInfo): string => {
      if (language === 'en-US') {
        switch (err.code) {
          case 'EMPTY_TAG':
            return `Found an empty tag (<> or </>) at line ${err.line}, column ${err.column}.`
          case 'EMPTY_CONTENT':
            return 'The HTML only contains empty tags or ignored elements (<script>/<style>), producing no Markdown content.'
          case 'INVALID_TAG_NAME':
            return `Invalid tag name "${err.tag ?? ''}" at line ${err.line}, column ${err.column}.`
          case 'UNCLOSED_TAG_BRACKET':
            return `Missing closing ">" for tag${err.tag ? ` <${err.tag}>` : ''} at line ${err.line}, column ${err.column}.`
          case 'UNCLOSED_ATTRIBUTE_QUOTE':
            return `Unclosed attribute quote inside <${err.tag ?? ''}> at line ${err.line}, column ${err.column}.`
          case 'UNCLOSED_COMMENT':
            return `HTML comment starting at line ${err.line}, column ${err.column} was not closed with "-->".`
          case 'UNCLOSED_TAG':
            return `Opening tag <${err.tag ?? ''}> at line ${err.line}, column ${err.column} was not closed.`
          case 'MISMATCHED_TAG':
            return `Expected </${err.expectedTag ?? ''}>, but encountered </${err.tag ?? ''}> at line ${err.line}, column ${err.column}.`
          case 'UNEXPECTED_CLOSING_TAG':
            return `Unexpected closing tag </${err.tag ?? ''}> at line ${err.line}, column ${err.column} with no matching opening tag.`
          default:
            return err.message
        }
      }
      if (language === 'ja-JP') {
        switch (err.code) {
          case 'EMPTY_TAG':
            return `${err.line} 行目、${err.column} 列目に空のタグ（<> または </>）があります。`
          case 'EMPTY_CONTENT':
            return '空タグまたは除外対象（script / style）のみのため、変換できる Markdown コンテンツがありません。'
          case 'INVALID_TAG_NAME':
            return `${err.line} 行目、${err.column} 列目のタグ名 "${err.tag ?? ''}" が不正です。`
          case 'UNCLOSED_TAG_BRACKET':
            return `${err.line} 行目、${err.column} 列目のタグ${err.tag ? ` <${err.tag}>` : ''} に閉じ括弧 > がありません。`
          case 'UNCLOSED_ATTRIBUTE_QUOTE':
            return `${err.line} 行目、${err.column} 列目の <${err.tag ?? ''}> 属性の引用符が閉じられていません。`
          case 'UNCLOSED_COMMENT':
            return `${err.line} 行目、${err.column} 列目の HTML コメントが --> で閉じられていません。`
          case 'UNCLOSED_TAG':
            return `${err.line} 行目、${err.column} 列目の <${err.tag ?? ''}> タグが閉じられていません。`
          case 'MISMATCHED_TAG':
            return `${err.line} 行目、${err.column} 列目で </${err.expectedTag ?? ''}> が期待されましたが、</${err.tag ?? ''}> が見つかりました。`
          case 'UNEXPECTED_CLOSING_TAG':
            return `${err.line} 行目、${err.column} 列目に対応する開始タグのない </${err.tag ?? ''}> があります。`
          default:
            return err.message
        }
      }
      return err.message
    }

    if (language === 'en-US') {
      return {
        formatErrorTitle,
        formatErrorDesc,
        bulletLabel: 'List Marker',
        bulletDash: 'Dash (-)',
        bulletStar: 'Asterisk (*)',
        fenceLabel: 'Code Fence',
        samplesLabel: 'Samples:',
        sampleArticle: 'Developer Guide',
        sampleTable: 'Table & Image',
        importHtml: 'Import .html',
        clear: 'Clear',
        copy: 'Copy Markdown',
        download: 'Download .md',
        modeMarkdown: 'Markdown',
        modePreview: 'Preview',
        inputTitle: 'HTML Input',
        outputTitle: 'Markdown Output',
        dropHint: 'Drop .html file here',
        inputPlaceholder: 'Paste HTML snippet or full document here, or drag & drop a .html file...',
        outputPlaceholder: 'Converted Markdown will appear here...',
        previewPlaceholder: 'Rendered Markdown preview will appear here...',
        emptyNotice: 'Input is empty. Paste HTML code, drop a .html file, or pick a sample above.',
        fileTypeError: 'Please select or drop an .html, .htm, or plain text file.',
        lineCol: (line: number, col: number) => `Line ${line}, Col ${col}`,
        linesUnit: 'lines',
        charsUnit: 'chars',
        statsSummary: (h: number, l: number, t: number, c: number) =>
          `${h} headings · ${l} links · ${t} tables · ${c} code blocks`,
        featureHint:
          'Pure client-side HTML → Markdown converter: supports headings (h1–h6), paragraphs, bold/italic/strikethrough, links, images, ordered/unordered/nested lists, inline code & fenced code blocks with language detection, blockquotes, GFM tables, and horizontal rules. Automatically strips <script>, <style>, and inline styles.',
      }
    }

    if (language === 'ja-JP') {
      return {
        formatErrorTitle,
        formatErrorDesc,
        bulletLabel: '箇条書き記号',
        bulletDash: 'ハイフン (-)',
        bulletStar: 'アスタリスク (*)',
        fenceLabel: 'コードフェンス',
        samplesLabel: 'サンプル:',
        sampleArticle: '技術ドキュメント',
        sampleTable: '表・画像サンプル',
        importHtml: '.html を読込',
        clear: 'クリア',
        copy: 'Markdown をコピー',
        download: '.md をダウンロード',
        modeMarkdown: 'Markdown',
        modePreview: 'プレビュー',
        inputTitle: 'HTML 入力',
        outputTitle: 'Markdown 出力',
        dropHint: '.html ファイルをドロップ',
        inputPlaceholder: 'HTML コードを貼り付けるか、.html ファイルをドラッグ＆ドロップ...',
        outputPlaceholder: '変換された Markdown がここに表示されます...',
        previewPlaceholder: 'レンダリングされたプレビューがここに表示されます...',
        emptyNotice: '入力が空です。HTML を貼り付けるか、.html ファイルをドロップ、または上のサンプルを選択してください。',
        fileTypeError: '.html / .htm（または UTF-8 テキスト）ファイルを選択してください。',
        lineCol: (line: number, col: number) => `${line} 行目、${col} 列目`,
        linesUnit: '行',
        charsUnit: '文字',
        statsSummary: (h: number, l: number, t: number, c: number) =>
          `見出し ${h} · リンク ${l} · 表 ${t} · コード ${c}`,
        featureHint:
          'ブラウザ完結の HTML → Markdown 変換ツール。見出し（h1–h6）、段落、太字・斜体・打ち消し線、リンク、画像、箇条書き・番号付き・ネストリスト、インラインコード、言語付きコードブロック、引用、テーブル、水平線に対応。<script>・<style>・インラインスタイルは自動除外します。',
      }
    }

    return {
      formatErrorTitle,
      formatErrorDesc,
      bulletLabel: '列表符号',
      bulletDash: '短横线 (-)',
      bulletStar: '星号 (*)',
      fenceLabel: '代码块围栏',
      samplesLabel: '示例模板:',
      sampleArticle: '技术文档',
      sampleTable: '表格与图片',
      importHtml: '导入 .html',
      clear: '清空',
      copy: '复制 Markdown',
      download: '下载 .md',
      modeMarkdown: 'Markdown',
      modePreview: '渲染预览',
      inputTitle: 'HTML 输入',
      outputTitle: 'Markdown 输出',
      dropHint: '松开以导入 .html 文件',
      inputPlaceholder: '在此粘贴 HTML 片段或完整网页代码，也支持拖入 .html 文件...',
      outputPlaceholder: '转换后的 Markdown 将显示在这里...',
      previewPlaceholder: 'Markdown 渲染预览将显示在这里...',
      emptyNotice: '当前输入为空，请粘贴 HTML 代码、拖入 .html 文件或点击上方示例一键填入。',
      fileTypeError: '请上传或拖入 .html / .htm 文件（或纯文本文件）。',
      lineCol: (line: number, col: number) => `第 ${line} 行，第 ${col} 列`,
      linesUnit: '行',
      charsUnit: '字符',
      statsSummary: (h: number, l: number, t: number, c: number) =>
        `${h} 标题 · ${l} 链接 · ${t} 表格 · ${c} 代码块`,
      featureHint:
        '纯前端 HTML → Markdown 转换器：支持标题（h1–h6）、段落、加粗/斜体/删除线、链接、图片、无序/有序/嵌套列表、行内代码与语言标注代码块、引用块、GFM 表格及水平线；自动忽略 <script>/<style> 标签与行内样式，并对空标签及非法 HTML 提供精准行号报错。',
    }
  }, [language])

  const result = useMemo(
    () =>
      htmlToMarkdown(input, {
        bulletMarker,
        codeFence,
      }),
    [input, bulletMarker, codeFence]
  )

  const previewHtml = useMemo(() => {
    if (!result.markdown) return ''
    try {
      const rendered = marked(result.markdown, { async: false }) as string
      return sanitizePreviewHtml(rendered)
    } catch {
      return ''
    }
  }, [result.markdown])

  const isEmptyInput = input.trim().length === 0

  const handleDownload = () => {
    if (!result.markdown) return
    downloadFile(result.markdown, 'converted.md', 'text/markdown;charset=utf-8')
  }

  const loadHtmlFile = async (file: File) => {
    const lower = file.name.toLowerCase()
    const isHtmlOrText =
      lower.endsWith('.html') ||
      lower.endsWith('.htm') ||
      lower.endsWith('.xhtml') ||
      lower.endsWith('.txt') ||
      file.type === 'text/html' ||
      file.type === 'application/xhtml+xml' ||
      file.type === 'text/plain'

    if (!isHtmlOrText) {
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
    if (file) await loadHtmlFile(file)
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
    if (file) await loadHtmlFile(file)
  }

  const applySample = (index: number) => {
    setDropError(null)
    setInput(HTML_SAMPLES[index].html)
  }

  return (
    <ToolPage
      title="HTML 转 Markdown"
      description="纯前端将 HTML 网页片段转换为标准 Markdown 文档，支持标题、嵌套列表、表格、代码块与渲染预览"
    >
      <div className="card p-6 flex flex-col gap-6">
        {/* Options & Presets Bar */}
        <div className="p-4 bg-gray-50 dark:bg-gray-900/60 rounded-xl border flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            {/* Bullet marker */}
            <div className="flex items-center gap-2.5">
              <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 whitespace-nowrap">
                {ui.bulletLabel}
              </label>
              <select
                value={bulletMarker}
                onChange={e => setBulletMarker(e.target.value as '-' | '*')}
                className="select-field"
              >
                <option value="-">{ui.bulletDash}</option>
                <option value="*">{ui.bulletStar}</option>
              </select>
            </div>

            {/* Code fence */}
            <div className="flex items-center gap-2.5">
              <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 whitespace-nowrap">
                {ui.fenceLabel}
              </label>
              <select
                value={codeFence}
                onChange={e => setCodeFence(e.target.value as '```' | '~~~')}
                className="select-field font-mono"
              >
                <option value="```">```</option>
                <option value="~~~">~~~</option>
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
                onClick={() => applySample(0)}
                className="btn-secondary btn-sm"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{ui.sampleArticle}</span>
              </button>
              <button
                type="button"
                onClick={() => applySample(1)}
                className="btn-secondary btn-sm"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{ui.sampleTable}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".html,.htm,.xhtml,.txt,text/html,text/plain"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="btn-secondary btn-sm"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{ui.importHtml}</span>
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

        {/* HTML Parse Error Banner */}
        {!isEmptyInput && result.error && (
          <div className="p-4 rounded-xl border border-red-200 dark:border-red-900 bg-red-50/70 dark:bg-red-950/30 text-red-700 dark:text-red-300 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div className="min-w-0 text-sm">
              <div className="font-semibold flex flex-wrap items-center gap-2">
                <span>{ui.formatErrorTitle(result.error)}</span>
                {result.error.code !== 'EMPTY_CONTENT' && (
                  <span className="px-2 py-0.5 rounded bg-red-100 dark:bg-red-900/60 font-mono text-xs">
                    {ui.lineCol(result.error.line, result.error.column)}
                  </span>
                )}
              </div>
              <p className="mt-1 font-mono text-xs break-all opacity-90">
                {ui.formatErrorDesc(result.error)}
              </p>
              {result.error.snippet && result.error.code !== 'EMPTY_CONTENT' && (
                <pre className="mt-2 p-2.5 rounded-lg bg-red-100/70 dark:bg-red-950/60 font-mono text-xs overflow-x-auto leading-relaxed">
                  {result.error.snippet}
                </pre>
              )}
            </div>
          </div>
        )}

        {/* Responsive Dual Panels */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* HTML Input Panel */}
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
                <FileCode2 className="w-4 h-4" />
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
              className="editor-area min-h-[440px] bg-white dark:bg-gray-950"
            />
            {isDragging && (
              <div className="pointer-events-none absolute inset-0 rounded-xl bg-brand-500/10 backdrop-blur-[1px] flex flex-col items-center justify-center gap-2 text-brand-700 dark:text-brand-300 font-medium text-sm">
                <Upload className="w-6 h-6" />
                <span>{ui.dropHint}</span>
              </div>
            )}
          </div>

          {/* Markdown / Preview Output Panel */}
          <div className="p-4 bg-emerald-50/40 dark:bg-emerald-950/15 rounded-xl border border-emerald-200/80 dark:border-emerald-900 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <label className="font-semibold text-emerald-700 dark:text-emerald-300 text-sm flex items-center gap-1.5">
                  <FileText className="w-4 h-4" />
                  <span>{ui.outputTitle}</span>
                </label>
                <div className="inline-flex rounded-md border border-emerald-200 dark:border-emerald-800 overflow-hidden bg-white dark:bg-gray-900">
                  <button
                    type="button"
                    onClick={() => setViewMode('markdown')}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium transition-colors ${
                      viewMode === 'markdown'
                        ? 'bg-emerald-600 text-white'
                        : 'text-gray-600 dark:text-gray-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                    }`}
                  >
                    <Code2 className="w-3 h-3" />
                    <span>{ui.modeMarkdown}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('preview')}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium transition-colors ${
                      viewMode === 'preview'
                        ? 'bg-emerald-600 text-white'
                        : 'text-gray-600 dark:text-gray-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                    }`}
                  >
                    <Eye className="w-3 h-3" />
                    <span>{ui.modePreview}</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {result.stats && (
                  <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                    {ui.statsSummary(
                      result.stats.headings,
                      result.stats.links,
                      result.stats.tables,
                      result.stats.codeBlocks
                    )}
                  </span>
                )}
                <CopyButton text={result.markdown} />
              </div>
            </div>

            {viewMode === 'markdown' ? (
              <textarea
                value={result.markdown}
                readOnly
                placeholder={ui.outputPlaceholder}
                spellCheck={false}
                className="editor-area min-h-[440px] bg-white dark:bg-gray-950"
              />
            ) : (
              <div className="h-[440px] overflow-auto rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 px-5 py-4">
                {previewHtml ? (
                  <div
                    className="html2md-preview text-sm text-gray-800 dark:text-gray-200 leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: previewHtml }}
                  />
                ) : (
                  <p className="text-sm text-gray-400 dark:text-gray-500">
                    {ui.previewPlaceholder}
                  </p>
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

      <style>{`
        .html2md-preview h1 { font-size: 1.6em; font-weight: 700; margin: 0.6em 0 0.4em; padding-bottom: 0.25em; border-bottom: 1px solid rgba(156,163,175,0.3); }
        .html2md-preview h2 { font-size: 1.35em; font-weight: 600; margin: 0.7em 0 0.35em; padding-bottom: 0.2em; border-bottom: 1px solid rgba(156,163,175,0.2); }
        .html2md-preview h3 { font-size: 1.15em; font-weight: 600; margin: 0.6em 0 0.3em; }
        .html2md-preview h4, .html2md-preview h5, .html2md-preview h6 { font-size: 1em; font-weight: 600; margin: 0.5em 0 0.25em; }
        .html2md-preview p { margin: 0.55em 0; }
        .html2md-preview ul { list-style-type: disc; padding-left: 1.5em; margin: 0.5em 0; }
        .html2md-preview ol { list-style-type: decimal; padding-left: 1.5em; margin: 0.5em 0; }
        .html2md-preview li { margin: 0.2em 0; }
        .html2md-preview code { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; background: rgba(148,163,184,0.18); padding: 0.12em 0.38em; border-radius: 4px; font-size: 0.88em; }
        .html2md-preview pre { background: #0f172a; color: #e2e8f0; border-radius: 8px; padding: 0.9em 1em; overflow-x: auto; margin: 0.75em 0; }
        .html2md-preview pre code { background: none; padding: 0; color: inherit; font-size: 0.85em; }
        .html2md-preview blockquote { border-left: 3px solid #10b981; padding-left: 0.9em; margin: 0.7em 0; opacity: 0.85; }
        .html2md-preview table { width: 100%; border-collapse: collapse; margin: 0.75em 0; font-size: 0.9em; }
        .html2md-preview th, .html2md-preview td { border: 1px solid rgba(156,163,175,0.35); padding: 0.45em 0.7em; }
        .html2md-preview th { background: rgba(148,163,184,0.12); font-weight: 600; }
        .html2md-preview hr { border: none; border-top: 1px solid rgba(156,163,175,0.35); margin: 1em 0; }
        .html2md-preview a { color: #059669; text-decoration: underline; }
        .dark .html2md-preview a { color: #34d399; }
        .html2md-preview img { max-width: 100%; border-radius: 8px; margin: 0.5em 0; }
      `}</style>
    </ToolPage>
  )
}
