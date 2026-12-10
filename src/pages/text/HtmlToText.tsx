import { useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import {
  AlertCircle,
  Download,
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
  HTML_TEXT_SAMPLES,
  htmlToText,
  type HtmlToTextErrorInfo,
} from '../../lib/htmlToText'

export default function HtmlToText() {
  const { language } = useI18n()
  const [input, setInput] = useState(HTML_TEXT_SAMPLES[0].html)
  const [appendLinkUrl, setAppendLinkUrl] = useState(false)
  const [collapseBlankLines, setCollapseBlankLines] = useState(true)
  const [trimLines, setTrimLines] = useState(true)
  const [preserveListBullets, setPreserveListBullets] = useState(true)
  const [isDragging, setIsDragging] = useState(false)
  const [dropError, setDropError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const ui = useMemo(() => {
    const formatErrorTitle = (err: HtmlToTextErrorInfo): string => {
      if (language === 'en-US') {
        switch (err.code) {
          case 'EMPTY_TAG':
            return 'Empty HTML Tag'
          case 'EMPTY_CONTENT':
            return 'No Extractable Text'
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
            return '抽出できるテキストがありません'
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
          return '无可供提取的纯文本'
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

    const formatErrorDesc = (err: HtmlToTextErrorInfo): string => {
      if (language === 'en-US') {
        switch (err.code) {
          case 'EMPTY_TAG':
            return `Found an empty tag (<> or </>) at line ${err.line}, column ${err.column}.`
          case 'EMPTY_CONTENT':
            return 'The HTML only contains empty tags or ignored elements (<script>/<style>/<head>/<noscript>/<template>/<svg>), producing no plain text.'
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
            return '空タグまたは除外対象（script / style / head / noscript / template / svg）のみのため、抽出できるテキストがありません。'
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
        appendLinkUrl: 'Append Link URLs',
        collapseBlankLines: 'Collapse Extra Blank Lines',
        trimLines: 'Trim Line Whitespace',
        preserveListBullets: 'Preserve List Markers',
        samplesLabel: 'Samples:',
        sampleArticle: 'Web Article',
        sampleRichText: 'Rich Text & Table',
        importFile: 'Import .html/.txt',
        clear: 'Clear',
        copy: 'Copy Text',
        download: 'Download .txt',
        inputTitle: 'HTML Input',
        outputTitle: 'Plain Text Output',
        dropHint: 'Drop .html / .htm / .txt file here',
        inputPlaceholder: 'Paste HTML source or rich-text markup here, or drag & drop a .html / .htm / .txt file...',
        outputPlaceholder: 'Extracted plain text will appear here...',
        emptyNotice: 'Input is empty. Paste HTML code, drop a .html / .htm / .txt file, or pick a sample above.',
        fileTypeError: 'Please select or drop an .html, .htm, or .txt file.',
        lineCol: (line: number, col: number) => `Line ${line}, Col ${col}`,
        linesUnit: 'lines',
        charsUnit: 'chars',
        statsSummary: (chars: number, lines: number, words: number, links: number) =>
          `${chars} chars · ${lines} lines · ${words} words · ${links} links`,
        featureHint:
          'Pure client-side HTML → Plain Text extractor: strips HTML tags, separates block elements (p, div, h1–h6, li, tr) with newlines, converts <br> to line breaks, preserves link text (optionally appending URLs), ignores <script>/<style>/<head>/<noscript>/<template>/<svg>, and decodes named & numeric HTML entities.',
      }
    }

    if (language === 'ja-JP') {
      return {
        formatErrorTitle,
        formatErrorDesc,
        appendLinkUrl: 'リンクに URL を追加',
        collapseBlankLines: '余分な空行を削除',
        trimLines: '行頭・行末の空白を削除',
        preserveListBullets: 'リスト記号を保持',
        samplesLabel: 'サンプル:',
        sampleArticle: 'Web 記事サンプル',
        sampleRichText: '表・リッチテキスト',
        importFile: '.html / .txt を読込',
        clear: 'クリア',
        copy: 'テキストをコピー',
        download: 'converted.txt を保存',
        inputTitle: 'HTML 入力',
        outputTitle: 'プレーンテキスト出力',
        dropHint: '.html / .htm / .txt ファイルをドロップ',
        inputPlaceholder: 'HTML コードを貼り付けるか、.html / .htm / .txt ファイルをドラッグ＆ドロップ...',
        outputPlaceholder: '抽出されたプレーンテキストがここに表示されます...',
        emptyNotice: '入力が空です。HTML を貼り付けるか、.html / .htm / .txt ファイルをドロップ、または上のサンプルを選択してください。',
        fileTypeError: '.html / .htm / .txt ファイルを選択してください。',
        lineCol: (line: number, col: number) => `${line} 行目、${col} 列目`,
        linesUnit: '行',
        charsUnit: '文字',
        statsSummary: (chars: number, lines: number, words: number, links: number) =>
          `${chars} 文字 · ${lines} 行 · ${words} 語 · リンク ${links}`,
        featureHint:
          'ブラウザ完結の HTML → プレーンテキスト抽出ツール。HTML タグを除去し、ブロック要素（p / div / h1–h6 / li / tr）ごとに改行、<br> 改行、リンク文字の保持（URL 追記可）、script / style / head / noscript / template / svg の除外、HTML 実体参照のデコードに対応しています。',
      }
    }

    return {
      formatErrorTitle,
      formatErrorDesc,
      appendLinkUrl: '链接追加 URL',
      collapseBlankLines: '去除多余空行',
      trimLines: '去除行首行尾空白',
      preserveListBullets: '保留列表符号',
      samplesLabel: '示例模板:',
      sampleArticle: '网页正文示例',
      sampleRichText: '表格与富文本',
      importFile: '导入 .html/.txt',
      clear: '清空',
      copy: '复制纯文本',
      download: '下载 converted.txt',
      inputTitle: 'HTML 输入',
      outputTitle: '纯文本输出',
      dropHint: '松开以导入 .html / .htm / .txt 文件',
      inputPlaceholder: '在此粘贴 HTML 源码或富文本片段，也支持拖入 .html / .htm / .txt 文件...',
      outputPlaceholder: '提取后的干净纯文本将显示在这里...',
      emptyNotice: '当前输入为空，请粘贴 HTML 代码、拖入 .html / .htm / .txt 文件或点击上方示例一键填入。',
      fileTypeError: '请上传或拖入 .html、.htm 或 .txt 文件。',
      lineCol: (line: number, col: number) => `第 ${line} 行，第 ${col} 列`,
      linesUnit: '行',
      charsUnit: '字符',
      statsSummary: (chars: number, lines: number, words: number, links: number) =>
        `${chars} 字符 · ${lines} 行 · ${words} 词 · ${links} 链接`,
      featureHint:
        '纯前端 HTML → 纯文本提取工具：剥离 HTML 标签输出干净纯文本，按块级元素（p / div / h1–h6 / li / tr 等）自动换行分隔，保留链接文字并支持可选追加 URL，自动忽略 script / style / head / noscript / template / svg，并解码常见命名与数字 HTML 实体。',
    }
  }, [language])

  const result = useMemo(
    () =>
      htmlToText(input, {
        appendLinkUrl,
        collapseBlankLines,
        trimLines,
        preserveListBullets,
      }),
    [input, appendLinkUrl, collapseBlankLines, trimLines, preserveListBullets]
  )

  const isEmptyInput = input.trim().length === 0

  const handleDownload = () => {
    if (!result.text) return
    downloadFile(result.text, 'converted.txt', 'text/plain;charset=utf-8')
  }

  const loadHtmlFile = async (file: File) => {
    const lower = file.name.toLowerCase()
    const isSupported =
      lower.endsWith('.html') ||
      lower.endsWith('.htm') ||
      lower.endsWith('.txt') ||
      file.type === 'text/html' ||
      file.type === 'text/plain'

    if (!isSupported) {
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
    setInput(HTML_TEXT_SAMPLES[index].html)
  }

  return (
    <ToolPage
      title="HTML 转纯文本"
      description="纯前端剥离 HTML 标签输出干净纯文本，支持块级换行、实体解码、链接 URL 附加与批量空白清理"
    >
      <div className="card p-6 flex flex-col gap-6">
        {/* Options & Presets Bar */}
        <div className="p-4 bg-gray-50 dark:bg-gray-900/60 rounded-xl border flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 dark:text-gray-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={appendLinkUrl}
                onChange={e => setAppendLinkUrl(e.target.checked)}
                className="rounded border-gray-300 dark:border-gray-700 text-brand-600 focus:ring-brand-500"
              />
              <span>{ui.appendLinkUrl}</span>
            </label>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 dark:text-gray-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={collapseBlankLines}
                onChange={e => setCollapseBlankLines(e.target.checked)}
                className="rounded border-gray-300 dark:border-gray-700 text-brand-600 focus:ring-brand-500"
              />
              <span>{ui.collapseBlankLines}</span>
            </label>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 dark:text-gray-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={trimLines}
                onChange={e => setTrimLines(e.target.checked)}
                className="rounded border-gray-300 dark:border-gray-700 text-brand-600 focus:ring-brand-500"
              />
              <span>{ui.trimLines}</span>
            </label>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 dark:text-gray-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={preserveListBullets}
                onChange={e => setPreserveListBullets(e.target.checked)}
                className="rounded border-gray-300 dark:border-gray-700 text-brand-600 focus:ring-brand-500"
              />
              <span>{ui.preserveListBullets}</span>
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
                <span>{ui.sampleArticle}</span>
              </button>
              <button
                type="button"
                onClick={() => applySample(1)}
                className="btn-secondary btn-sm"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{ui.sampleRichText}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".html,.htm,.txt,text/html,text/plain"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="btn-secondary btn-sm"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{ui.importFile}</span>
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
              <CopyButton text={result.text} label={ui.copy} />
              <button
                type="button"
                onClick={handleDownload}
                disabled={!result.text}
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

          {/* Plain Text Output Panel */}
          <div className="p-4 bg-emerald-50/40 dark:bg-emerald-950/15 rounded-xl border border-emerald-200/80 dark:border-emerald-900 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label className="font-semibold text-emerald-700 dark:text-emerald-300 text-sm flex items-center gap-1.5">
                <FileText className="w-4 h-4" />
                <span>{ui.outputTitle}</span>
              </label>

              <div className="flex items-center gap-2 flex-wrap">
                {result.stats && (
                  <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                    {ui.statsSummary(
                      result.stats.chars,
                      result.stats.lines,
                      result.stats.words,
                      result.stats.links
                    )}
                  </span>
                )}
                <CopyButton text={result.text} />
              </div>
            </div>

            <textarea
              value={result.text}
              readOnly
              placeholder={ui.outputPlaceholder}
              spellCheck={false}
              className="editor-area min-h-[440px] bg-white dark:bg-gray-950"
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
