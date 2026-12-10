import { useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import {
  AlertCircle,
  ClipboardPaste,
  Code2,
  Download,
  Eye,
  FileCode2,
  FileText,
  Info,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import { downloadFile } from '../../lib/utils'
import {
  MARKDOWN_SAMPLES,
  markdownToHtml,
  type MarkdownToHtmlWarning,
} from '../../lib/markdownToHtml'

export default function MarkdownToHtml() {
  const { language } = useI18n()
  const [input, setInput] = useState(MARKDOWN_SAMPLES[0].markdown)
  const [fullDocument, setFullDocument] = useState(false)
  const [documentTitle, setDocumentTitle] = useState('')
  const [preserveCodeClass, setPreserveCodeClass] = useState(true)
  const [styledTables, setStyledTables] = useState(true)
  const [openLinksInNewTab, setOpenLinksInNewTab] = useState(false)
  const [breaks, setBreaks] = useState(false)
  const [viewMode, setViewMode] = useState<'source' | 'preview'>('source')
  const [isDragging, setIsDragging] = useState(false)
  const [dropError, setDropError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const ui = useMemo(() => {
    const formatWarning = (warning: MarkdownToHtmlWarning, sanitizedCount: number): string => {
      if (language === 'en-US') {
        switch (warning.code) {
          case 'UNCLOSED_CODE_FENCE':
            return 'Unclosed fenced code block (``` or ~~~) detected; trailing lines are rendered as code.'
          case 'UNSAFE_CONTENT_STRIPPED':
            return `XSS sanitizer stripped ${sanitizedCount} unsafe tag, event attribute, or javascript: URL.`
          default:
            return warning.message
        }
      }
      if (language === 'ja-JP') {
        switch (warning.code) {
          case 'UNCLOSED_CODE_FENCE':
            return '閉じられていないコードフェンス（``` または ~~~）が検出されました。以降の行はコードとして処理されます。'
          case 'UNSAFE_CONTENT_STRIPPED':
            return `XSS サニタイズにより危険なタグ・イベント属性・javascript: URL を ${sanitizedCount} 件除外しました。`
          default:
            return warning.message
        }
      }
      switch (warning.code) {
        case 'UNCLOSED_CODE_FENCE':
          return '检测到未闭合的代码块围栏（``` 或 ~~~），后续内容已按代码块处理。'
        case 'UNSAFE_CONTENT_STRIPPED':
          return `安全清洗已剥离 ${sanitizedCount} 处潜在 XSS 危险标签、事件属性或 javascript: 链接。`
        default:
          return warning.message
      }
    }

    if (language === 'en-US') {
      return {
        formatWarning,
        optFullDoc: 'Full HTML Document',
        optCodeClass: 'Keep language-* Class',
        optStyledTables: 'Add Table Style Class',
        optNewTab: 'Open Links in New Tab',
        optBreaks: 'Line Breaks (<br>)',
        docTitleLabel: 'Document Title',
        docTitlePlaceholder: 'Auto-extract H1 or default',
        samplesLabel: 'Samples:',
        sampleBlog: 'Blog Article',
        sampleProduct: 'Product Spec',
        importMd: 'Import .md',
        pasteBtn: 'Paste',
        pasteError: 'Clipboard read was denied. Please paste directly into the editor (Ctrl+V).',
        clear: 'Clear',
        copyHtml: 'Copy HTML',
        downloadHtml: 'Download .html',
        modeSource: 'HTML Source',
        modePreview: 'Preview',
        inputTitle: 'Markdown Input',
        outputTitle: 'HTML Output',
        dropHint: 'Drop .md file here',
        inputPlaceholder: 'Paste Markdown text here, or drag & drop a .md file...',
        outputPlaceholder: 'Converted HTML source will appear here...',
        previewPlaceholder: 'Rendered HTML preview will appear here...',
        emptyNotice: 'Input is empty. Paste Markdown text, drop a .md file, or pick a sample above.',
        fileTypeError: 'Please select or drop a .md, .markdown, or plain text file.',
        linesUnit: 'lines',
        charsUnit: 'chars',
        statsSummary: (h: number, l: number, t: number, c: number) =>
          `${h} headings · ${l} links · ${t} tables · ${c} code blocks`,
        featureHint:
          'Pure client-side Markdown → HTML converter powered by GFM: supports headings, lists, task lists, strikethrough, tables, fenced code blocks, blockquotes, links, and images. Built-in XSS sanitization automatically strips <script>, on* event handlers, and javascript: URLs.',
      }
    }

    if (language === 'ja-JP') {
      return {
        formatWarning,
        optFullDoc: '完全な HTML 文書',
        optCodeClass: 'language-* クラス保持',
        optStyledTables: '表にスタイルクラス付与',
        optNewTab: 'リンクを新しいタブで開く',
        optBreaks: '改行を <br> に変換',
        docTitleLabel: '文書タイトル',
        docTitlePlaceholder: 'H1 から自動抽出 / デフォルト',
        samplesLabel: 'サンプル:',
        sampleBlog: 'ブログ記事',
        sampleProduct: '製品紹介ページ',
        importMd: '.md を読込',
        pasteBtn: '貼り付け',
        pasteError: 'クリップボードの読み取りが拒否されました。エディタ上で直接貼り付けてください（Ctrl+V）。',
        clear: 'クリア',
        copyHtml: 'HTML をコピー',
        downloadHtml: '.html をダウンロード',
        modeSource: 'HTML ソース',
        modePreview: 'プレビュー',
        inputTitle: 'Markdown 入力',
        outputTitle: 'HTML 出力',
        dropHint: '.md ファイルをドロップ',
        inputPlaceholder: 'Markdown を貼り付けるか、.md ファイルをドラッグ＆ドロップ...',
        outputPlaceholder: '変換された HTML ソースがここに表示されます...',
        previewPlaceholder: 'レンダリングされたプレビューがここに表示されます...',
        emptyNotice: '入力が空です。Markdown を貼り付けるか、.md ファイルをドロップ、または上のサンプルを選択してください。',
        fileTypeError: '.md / .markdown（または UTF-8 テキスト）ファイルを選択してください。',
        linesUnit: '行',
        charsUnit: '文字',
        statsSummary: (h: number, l: number, t: number, c: number) =>
          `見出し ${h} · リンク ${l} · 表 ${t} · コード ${c}`,
        featureHint:
          'ブラウザ完結の Markdown → HTML 変換ツール（GFM 対応）。見出し、リスト、タスクリスト、打ち消し線、表、言語付きコードブロック、引用、リンク、画像に対応。<script>・on* 属性・javascript: URL を自動除去して安全に出力します。',
      }
    }

    return {
      formatWarning,
      optFullDoc: '生成完整 HTML 文档',
      optCodeClass: '保留代码高亮类名',
      optStyledTables: '表格添加样式类',
      optNewTab: '链接新窗口打开',
      optBreaks: '单行换行转 <br>',
      docTitleLabel: '文档标题',
      docTitlePlaceholder: '自动提取 H1 或使用默认标题',
      samplesLabel: '示例模板:',
      sampleBlog: '博客文章',
      sampleProduct: '产品说明页',
      importMd: '导入 .md',
      pasteBtn: '粘贴',
      pasteError: '无法读取剪贴板，请直接在左侧编辑区按 Ctrl+V 粘贴。',
      clear: '清空',
      copyHtml: '复制 HTML',
      downloadHtml: '下载 .html',
      modeSource: 'HTML 源码',
      modePreview: '渲染预览',
      inputTitle: 'Markdown 输入',
      outputTitle: 'HTML 输出',
      dropHint: '松开以导入 .md 文件',
      inputPlaceholder: '在此粘贴 Markdown 文本，也支持拖入 .md 文件...',
      outputPlaceholder: '转换后的 HTML 源码将显示在这里...',
      previewPlaceholder: 'HTML 渲染预览将显示在这里...',
      emptyNotice: '当前输入为空，请粘贴 Markdown 文本、拖入 .md 文件或点击上方示例一键填入。',
      fileTypeError: '请上传或拖入 .md / .markdown 文件（或纯文本文件）。',
      linesUnit: '行',
      charsUnit: '字符',
      statsSummary: (h: number, l: number, t: number, c: number) =>
        `${h} 标题 · ${l} 链接 · ${t} 表格 · ${c} 代码块`,
      featureHint:
        '纯前端 Markdown → HTML 转换器（支持 GFM）：覆盖标题、无序/有序/任务列表、删除线、表格、代码高亮类名保留、引用、链接与图片；自动剥离 <script>、on* 事件与 javascript: 链接以防止 XSS，支持完整 HTML 文档导出与实时预览。',
    }
  }, [language])

  const result = useMemo(
    () =>
      markdownToHtml(input, {
        fullDocument,
        documentTitle,
        preserveCodeClass,
        styledTables,
        openLinksInNewTab,
        breaks,
      }),
    [input, fullDocument, documentTitle, preserveCodeClass, styledTables, openLinksInNewTab, breaks]
  )

  const isEmptyInput = input.trim().length === 0

  const handleDownload = () => {
    if (!result.html) return
    downloadFile(result.html, 'converted.html', 'text/html;charset=utf-8')
  }

  const handlePasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText()
      setDropError(null)
      setInput(text)
    } catch {
      setDropError(ui.pasteError)
    }
  }

  const loadMarkdownFile = async (file: File) => {
    const lower = file.name.toLowerCase()
    const isMarkdownOrText =
      lower.endsWith('.md') ||
      lower.endsWith('.markdown') ||
      lower.endsWith('.mdown') ||
      lower.endsWith('.mkd') ||
      lower.endsWith('.txt') ||
      file.type === 'text/markdown' ||
      file.type === 'text/x-markdown' ||
      file.type === 'text/plain'

    if (!isMarkdownOrText) {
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
    if (file) await loadMarkdownFile(file)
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
    if (file) await loadMarkdownFile(file)
  }

  const applySample = (index: number) => {
    setDropError(null)
    setInput(MARKDOWN_SAMPLES[index].markdown)
  }

  return (
    <ToolPage
      title="Markdown 转 HTML"
      description="纯前端将 Markdown 文档转换为干净安全的 HTML 源码或完整网页，支持 GFM 表格、任务列表、XSS 清洗与渲染预览"
    >
      <div className="card p-6 flex flex-col gap-6">
        {/* Options & Presets Bar */}
        <div className="p-4 bg-gray-50 dark:bg-gray-900/60 rounded-xl border flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 dark:text-gray-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={fullDocument}
                onChange={e => setFullDocument(e.target.checked)}
                className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
              />
              <span>{ui.optFullDoc}</span>
            </label>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 dark:text-gray-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={preserveCodeClass}
                onChange={e => setPreserveCodeClass(e.target.checked)}
                className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
              />
              <span>{ui.optCodeClass}</span>
            </label>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 dark:text-gray-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={styledTables}
                onChange={e => setStyledTables(e.target.checked)}
                className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
              />
              <span>{ui.optStyledTables}</span>
            </label>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 dark:text-gray-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={openLinksInNewTab}
                onChange={e => setOpenLinksInNewTab(e.target.checked)}
                className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
              />
              <span>{ui.optNewTab}</span>
            </label>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 dark:text-gray-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={breaks}
                onChange={e => setBreaks(e.target.checked)}
                className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
              />
              <span>{ui.optBreaks}</span>
            </label>

            {fullDocument && (
              <div className="flex items-center gap-2 min-w-[220px] flex-1 max-w-xs">
                <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 whitespace-nowrap">
                  {ui.docTitleLabel}
                </label>
                <input
                  type="text"
                  value={documentTitle}
                  onChange={e => setDocumentTitle(e.target.value)}
                  placeholder={ui.docTitlePlaceholder}
                  className="input-field py-1 text-xs"
                />
              </div>
            )}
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
                <span>{ui.sampleBlog}</span>
              </button>
              <button
                type="button"
                onClick={() => applySample(1)}
                className="btn-secondary btn-sm"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{ui.sampleProduct}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".md,.markdown,.mdown,.mkd,.txt,text/markdown,text/plain"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="btn-secondary btn-sm"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{ui.importMd}</span>
              </button>
              <button
                type="button"
                onClick={handlePasteFromClipboard}
                className="btn-secondary btn-sm"
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
                <span>{ui.pasteBtn}</span>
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
              <CopyButton text={result.html} label={ui.copyHtml} />
              <button
                type="button"
                onClick={handleDownload}
                disabled={!result.html}
                className="btn-primary btn-sm"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{ui.downloadHtml}</span>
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

        {/* File Drop / Clipboard Error */}
        {dropError && (
          <div className="p-3.5 rounded-xl border border-red-200 dark:border-red-900 bg-red-50/70 dark:bg-red-950/30 text-red-700 dark:text-red-300 flex items-center gap-2.5 text-sm">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{dropError}</span>
          </div>
        )}

        {/* Warnings (XSS stripped / unclosed code fence) */}
        {!isEmptyInput && result.warnings.length > 0 && (
          <div className="p-3.5 rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 flex flex-col gap-1.5 text-xs">
            {result.warnings.map(warning => (
              <div key={warning.code} className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 flex-shrink-0" />
                <span>{ui.formatWarning(warning, result.sanitizedCount)}</span>
              </div>
            ))}
          </div>
        )}

        {/* Responsive Dual Panels */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Markdown Input Panel */}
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
                <FileText className="w-4 h-4" />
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
              className="editor-area min-h-[460px] bg-white dark:bg-gray-950"
            />
            {isDragging && (
              <div className="pointer-events-none absolute inset-0 rounded-xl bg-brand-500/10 backdrop-blur-[1px] flex flex-col items-center justify-center gap-2 text-brand-700 dark:text-brand-300 font-medium text-sm">
                <Upload className="w-6 h-6" />
                <span>{ui.dropHint}</span>
              </div>
            )}
          </div>

          {/* HTML Source / Preview Output Panel */}
          <div className="p-4 bg-emerald-50/40 dark:bg-emerald-950/15 rounded-xl border border-emerald-200/80 dark:border-emerald-900 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <label className="font-semibold text-emerald-700 dark:text-emerald-300 text-sm flex items-center gap-1.5">
                  <FileCode2 className="w-4 h-4" />
                  <span>{ui.outputTitle}</span>
                </label>
                <div className="inline-flex rounded-md border border-emerald-200 dark:border-emerald-800 overflow-hidden bg-white dark:bg-gray-900">
                  <button
                    type="button"
                    onClick={() => setViewMode('source')}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium transition-colors ${
                      viewMode === 'source'
                        ? 'bg-emerald-600 text-white'
                        : 'text-gray-600 dark:text-gray-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                    }`}
                  >
                    <Code2 className="w-3 h-3" />
                    <span>{ui.modeSource}</span>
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
                <CopyButton text={result.html} />
              </div>
            </div>

            {viewMode === 'source' ? (
              <textarea
                value={result.html}
                readOnly
                placeholder={ui.outputPlaceholder}
                spellCheck={false}
                className="editor-area min-h-[460px] bg-white dark:bg-gray-950"
              />
            ) : (
              <div className="h-[460px] overflow-auto rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 px-5 py-4">
                {result.bodyHtml ? (
                  <div
                    className="md2html-preview text-sm text-gray-800 dark:text-gray-200 leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: result.bodyHtml }}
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
        .md2html-preview h1 { font-size: 1.6em; font-weight: 700; margin: 0.6em 0 0.4em; padding-bottom: 0.25em; border-bottom: 1px solid rgba(156,163,175,0.3); }
        .md2html-preview h2 { font-size: 1.35em; font-weight: 600; margin: 0.7em 0 0.35em; padding-bottom: 0.2em; border-bottom: 1px solid rgba(156,163,175,0.2); }
        .md2html-preview h3 { font-size: 1.15em; font-weight: 600; margin: 0.6em 0 0.3em; }
        .md2html-preview h4, .md2html-preview h5, .md2html-preview h6 { font-size: 1em; font-weight: 600; margin: 0.5em 0 0.25em; }
        .md2html-preview p { margin: 0.55em 0; }
        .md2html-preview ul { list-style-type: disc; padding-left: 1.5em; margin: 0.5em 0; }
        .md2html-preview ol { list-style-type: decimal; padding-left: 1.5em; margin: 0.5em 0; }
        .md2html-preview li { margin: 0.2em 0; }
        .md2html-preview input[type="checkbox"] { margin-right: 0.4em; accent-color: #10b981; }
        .md2html-preview code { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; background: rgba(148,163,184,0.18); padding: 0.12em 0.38em; border-radius: 4px; font-size: 0.88em; }
        .md2html-preview pre { background: #0f172a; color: #e2e8f0; border-radius: 8px; padding: 0.9em 1em; overflow-x: auto; margin: 0.75em 0; }
        .md2html-preview pre code { background: none; padding: 0; color: inherit; font-size: 0.85em; }
        .md2html-preview blockquote { border-left: 3px solid #10b981; padding-left: 0.9em; margin: 0.7em 0; opacity: 0.88; }
        .md2html-preview table, .md2html-preview .md-table { width: 100%; border-collapse: collapse; margin: 0.75em 0; font-size: 0.9em; }
        .md2html-preview th, .md2html-preview td { border: 1px solid rgba(156,163,175,0.35); padding: 0.45em 0.7em; }
        .md2html-preview th { background: rgba(148,163,184,0.12); font-weight: 600; }
        .md2html-preview hr { border: none; border-top: 1px solid rgba(156,163,175,0.35); margin: 1em 0; }
        .md2html-preview a { color: #059669; text-decoration: underline; }
        .dark .md2html-preview a { color: #34d399; }
        .md2html-preview img { max-width: 100%; border-radius: 8px; margin: 0.5em 0; }
      `}</style>
    </ToolPage>
  )
}
