import { useEffect, useMemo, useRef, useState, type DragEvent } from 'react'
import {
  AlignLeft,
  BarChart3,
  BookOpen,
  Check,
  Clock,
  Copy,
  FileText,
  Hash,
  Info,
  Languages,
  LetterText,
  Pilcrow,
  Rows3,
  Space,
  Sparkles,
  Trash2,
  Type,
  Upload,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import { copyToClipboard } from '../../lib/utils'
import {
  CHINESE_CHARS_PER_MINUTE,
  ENGLISH_WORDS_PER_MINUTE,
  WORD_COUNTER_SAMPLES,
  analyzeText,
  buildSummaryText,
  formatBytes,
  formatReadingTime,
  type WordCounterLanguage,
} from '../../lib/wordCounter'

type FreqTab = 'zh' | 'en'

export default function WordCounter() {
  const { language } = useI18n()
  const lang = (
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  ) as WordCounterLanguage

  const [input, setInput] = useState('')
  const [freqTab, setFreqTab] = useState<FreqTab>('zh')
  const [copiedSummary, setCopiedSummary] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [dropError, setDropError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const ui = useMemo(() => {
    if (lang === 'en-US') {
      return {
        samplesLabel: 'Samples:',
        sampleZh: 'Chinese Essay',
        sampleEn: 'English Passage',
        importFile: 'Import .txt / .md',
        copySummary: 'Copy Summary',
        copiedSummary: 'Summary Copied',
        clear: 'Clear',
        inputTitle: 'Input Text',
        inputPlaceholder:
          'Paste text or drag & drop a .txt / .md file here for real-time word and reading time analysis...',
        dropHint: 'Release to load .txt / .md file',
        fileTypeError: 'Please upload or drop a .txt or .md text file.',
        statCharsWithSpaces: 'Characters (with spaces)',
        statCharsWithoutSpaces: 'Characters (no spaces)',
        statChineseChars: 'Chinese Characters',
        statEnglishWords: 'English Words',
        statLines: 'Lines',
        statParagraphs: 'Paragraphs',
        statSentences: 'Sentences',
        statReadingTime: 'Reading Time',
        readingBreakdown: (zhSec: number, enSec: number) =>
          `CN ${formatReadingTime(zhSec, 'en-US')} · EN ${formatReadingTime(enSec, 'en-US')}`,
        readingRuleNote: `Rate: ${CHINESE_CHARS_PER_MINUTE} CN chars/min · ${ENGLISH_WORDS_PER_MINUTE} EN words/min`,
        utf8BytesLabel: 'UTF-8 Size',
        digitsLabel: 'Digits',
        freqTitle: 'Frequency Top 10',
        freqTabZh: 'Chinese Characters',
        freqTabEn: 'English Words',
        freqEmptyZh: 'No Chinese characters detected in current text.',
        freqEmptyEn: 'No English words detected in current text.',
        freqColRank: 'Rank',
        freqColItemZh: 'Character',
        freqColItemEn: 'Word',
        freqColCount: 'Count',
        freqColRatio: 'Share',
        featureHint:
          'Pure client-side word counter: supports live counting of characters (with/without spaces), Chinese characters, English words, lines, paragraphs, sentences, CJK/EN weighted reading time, and Top 10 frequency distribution.',
      }
    }
    if (lang === 'ja-JP') {
      return {
        samplesLabel: 'サンプル:',
        sampleZh: '中国語エッセイ',
        sampleEn: '英語パッセージ',
        importFile: '.txt / .md を読込',
        copySummary: '統計概要をコピー',
        copiedSummary: 'コピーしました',
        clear: 'クリア',
        inputTitle: 'テキスト入力',
        inputPlaceholder:
          'テキストを貼り付けるか .txt / .md ファイルをドロップするとリアルタイムで集計します...',
        dropHint: 'ドロップして .txt / .md を読み込む',
        fileTypeError: '.txt または .md ファイルを指定してください。',
        statCharsWithSpaces: '文字数（空白含む）',
        statCharsWithoutSpaces: '文字数（空白除く）',
        statChineseChars: '中国語文字数',
        statEnglishWords: '英単語数',
        statLines: '行数',
        statParagraphs: '段落数',
        statSentences: '文数',
        statReadingTime: '推定読了時間',
        readingBreakdown: (zhSec: number, enSec: number) =>
          `中 ${formatReadingTime(zhSec, 'ja-JP')} · 英 ${formatReadingTime(enSec, 'ja-JP')}`,
        readingRuleNote: `基準: 中国語 ${CHINESE_CHARS_PER_MINUTE} 字/分 · 英語 ${ENGLISH_WORDS_PER_MINUTE} 語/分`,
        utf8BytesLabel: 'UTF-8 サイズ',
        digitsLabel: '数字',
        freqTitle: '出現頻度 Top 10',
        freqTabZh: '中国語単字',
        freqTabEn: '英単語',
        freqEmptyZh: '現在のテキストに中国語文字は含まれていません。',
        freqEmptyEn: '現在のテキストに英単語は含まれていません。',
        freqColRank: '順位',
        freqColItemZh: '文字',
        freqColItemEn: '単語',
        freqColCount: '回数',
        freqColRatio: '割合',
        featureHint:
          'ブラウザ上で動作するリアルタイム文字数カウンター：空白あり/なし文字数、中国語文字数、英単語数、行数、段落数、文数、推定読了時間、出現頻度 Top 10 に対応しています。',
      }
    }
    return {
      samplesLabel: '示例模板:',
      sampleZh: '中文短文',
      sampleEn: '英文段落',
      importFile: '导入 .txt / .md',
      copySummary: '复制统计摘要',
      copiedSummary: '已复制摘要',
      clear: '清空',
      inputTitle: '文本输入',
      inputPlaceholder:
        '在此输入、粘贴文本，或拖入 .txt / .md 文件，实时统计字数、词频与阅读时长...',
      dropHint: '松开以导入 .txt / .md 文件',
      fileTypeError: '请上传或拖入 .txt 或 .md 纯文本文件。',
      statCharsWithSpaces: '总字符数（含空格）',
      statCharsWithoutSpaces: '总字符数（不含空格）',
      statChineseChars: '中文字符数',
      statEnglishWords: '英文单词数',
      statLines: '行数',
      statParagraphs: '段落数',
      statSentences: '句子数',
      statReadingTime: '预计阅读时长',
      readingBreakdown: (zhSec: number, enSec: number) =>
        `中文 ${formatReadingTime(zhSec, 'zh-CN')} · 英文 ${formatReadingTime(enSec, 'zh-CN')}`,
      readingRuleNote: `按中文 ${CHINESE_CHARS_PER_MINUTE} 字/分钟、英文 ${ENGLISH_WORDS_PER_MINUTE} 词/分钟估算`,
      utf8BytesLabel: 'UTF-8 字节',
      digitsLabel: '数字字符',
      freqTitle: '字符 / 词频 Top 10',
      freqTabZh: '中文单字',
      freqTabEn: '英文单词',
      freqEmptyZh: '当前文本中未检测到中文字符。',
      freqEmptyEn: '当前文本中未检测到英文单词。',
      freqColRank: '排名',
      freqColItemZh: '单字',
      freqColItemEn: '单词',
      freqColCount: '出现次数',
      freqColRatio: '占比',
      featureHint:
        '纯前端实时字数统计器：支持计/不计空格字符数、中文字符、英文单词、行数、段落数、句子数，按中文 400 字/分钟与英文 200 词/分钟估算阅读时长，并支持中英文 Top 10 频率切换分析。',
    }
  }, [lang])

  const stats = useMemo(() => analyzeText(input), [input])

  // Auto-switch frequency tab only when active tab has 0 items and the other tab has items
  useEffect(() => {
    if (freqTab === 'zh' && stats.topChineseChars.length === 0 && stats.topEnglishWords.length > 0) {
      setFreqTab('en')
    } else if (freqTab === 'en' && stats.topEnglishWords.length === 0 && stats.topChineseChars.length > 0) {
      setFreqTab('zh')
    }
  }, [freqTab, stats.topChineseChars.length, stats.topEnglishWords.length])

  const handleLoadFile = async (file: File) => {
    setDropError(null)
    const lowerName = file.name.toLowerCase()
    const isSupported =
      lowerName.endsWith('.txt') ||
      lowerName.endsWith('.md') ||
      lowerName.endsWith('.markdown') ||
      file.type.startsWith('text/')

    if (!isSupported) {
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
    if (file) {
      await handleLoadFile(file)
    }
  }

  const handleCopySummary = async () => {
    const summary = buildSummaryText(stats, lang)
    const ok = await copyToClipboard(summary)
    if (ok) {
      setCopiedSummary(true)
      setTimeout(() => setCopiedSummary(false), 2000)
    }
  }

  const handleSelectSample = (key: 'zh' | 'en') => {
    setDropError(null)
    setInput(WORD_COUNTER_SAMPLES[key])
    setFreqTab(key)
  }

  const handleClear = () => {
    setDropError(null)
    setInput('')
  }

  const statCards = [
    {
      key: 'charsWithSpaces',
      label: ui.statCharsWithSpaces,
      value: stats.charsWithSpaces.toLocaleString(),
      icon: <Type className="w-4 h-4" />,
      accent: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40',
    },
    {
      key: 'charsWithoutSpaces',
      label: ui.statCharsWithoutSpaces,
      value: stats.charsWithoutSpaces.toLocaleString(),
      icon: <Space className="w-4 h-4" />,
      accent: 'text-cyan-600 dark:text-cyan-400 bg-cyan-50 dark:bg-cyan-950/40',
    },
    {
      key: 'chineseChars',
      label: ui.statChineseChars,
      value: stats.chineseChars.toLocaleString(),
      icon: <Languages className="w-4 h-4" />,
      accent: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40',
    },
    {
      key: 'englishWords',
      label: ui.statEnglishWords,
      value: stats.englishWords.toLocaleString(),
      icon: <LetterText className="w-4 h-4" />,
      accent: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40',
    },
    {
      key: 'lines',
      label: ui.statLines,
      value: stats.lines.toLocaleString(),
      icon: <Rows3 className="w-4 h-4" />,
      accent: 'text-pink-600 dark:text-pink-400 bg-pink-50 dark:bg-pink-950/40',
    },
    {
      key: 'paragraphs',
      label: ui.statParagraphs,
      value: stats.paragraphs.toLocaleString(),
      icon: <Pilcrow className="w-4 h-4" />,
      accent: 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40',
    },
    {
      key: 'sentences',
      label: ui.statSentences,
      value: stats.sentences.toLocaleString(),
      icon: <AlignLeft className="w-4 h-4" />,
      accent: 'text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/40',
    },
    {
      key: 'readingTime',
      label: ui.statReadingTime,
      value: formatReadingTime(stats.readingTime.totalSeconds, lang),
      sub:
        stats.readingTime.totalSeconds > 0
          ? ui.readingBreakdown(
              stats.readingTime.chineseSeconds,
              stats.readingTime.englishSeconds
            )
          : undefined,
      icon: <Clock className="w-4 h-4" />,
      accent: 'text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/40',
    },
  ]

  const activeFrequencyList =
    freqTab === 'zh' ? stats.topChineseChars : stats.topEnglishWords
  const maxFreqCount =
    activeFrequencyList.length > 0 ? activeFrequencyList[0].count : 1

  return (
    <ToolPage>
      <div className="card p-6 flex flex-col gap-6">
        {/* Toolbar: Samples, File Import, Copy Summary, Clear */}
        <div className="p-4 bg-gray-50 dark:bg-gray-900/60 rounded-xl border flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 flex items-center gap-1 mr-1">
              <Sparkles className="w-3.5 h-3.5" />
              {ui.samplesLabel}
            </span>
            <button
              type="button"
              onClick={() => handleSelectSample('zh')}
              className="btn-secondary btn-sm"
            >
              {ui.sampleZh}
            </button>
            <button
              type="button"
              onClick={() => handleSelectSample('en')}
              className="btn-secondary btn-sm"
            >
              {ui.sampleEn}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md,.markdown,text/plain,text/markdown"
              className="hidden"
              onChange={e => {
                const file = e.target.files?.[0]
                if (file) void handleLoadFile(file)
                e.target.value = ''
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="btn-secondary btn-sm"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{ui.importFile}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopySummary}
              className="btn-primary btn-sm"
            >
              {copiedSummary ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>{ui.copiedSummary}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>{ui.copySummary}</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleClear}
              disabled={!input}
              className="btn-ghost btn-sm"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{ui.clear}</span>
            </button>
          </div>
        </div>

        {/* Textarea with Drag & Drop */}
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="word-counter-input"
              className="text-sm font-semibold text-gray-700 dark:text-gray-200 flex items-center gap-2"
            >
              <FileText className="w-4 h-4 text-teal-500" />
              <span>{ui.inputTitle}</span>
            </label>
            <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
              <span className="inline-flex items-center gap-1">
                <Hash className="w-3.5 h-3.5" />
                {ui.digitsLabel}: <strong className="text-gray-700 dark:text-gray-200">{stats.digits}</strong>
              </span>
              <span>
                {ui.utf8BytesLabel}:{' '}
                <strong className="text-gray-700 dark:text-gray-200">
                  {formatBytes(stats.utf8Bytes)}
                </strong>
              </span>
            </div>
          </div>

          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`relative rounded-xl transition-all ${
              isDragging
                ? 'ring-2 ring-brand-500 ring-offset-2 dark:ring-offset-gray-900'
                : ''
            }`}
          >
            <textarea
              id="word-counter-input"
              value={input}
              onChange={e => {
                setDropError(null)
                setInput(e.target.value)
              }}
              placeholder={ui.inputPlaceholder}
              className="editor-area min-h-[240px] font-sans text-sm leading-relaxed"
              spellCheck={false}
            />
            {isDragging && (
              <div className="absolute inset-0 rounded-lg bg-brand-50/90 dark:bg-brand-950/85 border-2 border-dashed border-brand-500 flex flex-col items-center justify-center gap-2 pointer-events-none">
                <Upload className="w-7 h-7 text-brand-600 dark:text-brand-400" />
                <span className="text-sm font-medium text-brand-700 dark:text-brand-300">
                  {ui.dropHint}
                </span>
              </div>
            )}
          </div>

          {dropError && (
            <p className="text-xs text-red-600 dark:text-red-400">{dropError}</p>
          )}
        </div>

        {/* Stats Cards Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {statCards.map(card => (
            <div
              key={card.key}
              className="rounded-xl border bg-gray-50/70 dark:bg-gray-900/60 p-4 flex flex-col justify-between gap-2 hover:border-gray-300 dark:hover:border-gray-700 transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {card.label}
                </span>
                <span className={`p-1.5 rounded-lg ${card.accent}`}>{card.icon}</span>
              </div>
              <div>
                <div className="text-2xl font-bold tracking-tight text-gray-900 dark:text-gray-100">
                  {card.value}
                </div>
                {card.sub && (
                  <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 truncate" title={card.sub}>
                    {card.sub}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Reading speed info strip */}
        <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 px-1">
          <BookOpen className="w-3.5 h-3.5 flex-shrink-0 text-purple-500" />
          <span>{ui.readingRuleNote}</span>
        </div>

        {/* Top 10 Frequency Section */}
        <div className="rounded-xl border bg-gray-50/50 dark:bg-gray-900/40 p-4 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-brand-500" />
              <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                {ui.freqTitle}
              </h2>
            </div>

            <div className="inline-flex rounded-lg border bg-white dark:bg-gray-900 p-1 gap-1">
              <button
                type="button"
                onClick={() => setFreqTab('zh')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                  freqTab === 'zh'
                    ? 'bg-brand-600 text-white'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
              >
                {ui.freqTabZh} ({stats.topChineseChars.length})
              </button>
              <button
                type="button"
                onClick={() => setFreqTab('en')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                  freqTab === 'en'
                    ? 'bg-brand-600 text-white'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
              >
                {ui.freqTabEn} ({stats.topEnglishWords.length})
              </button>
            </div>
          </div>

          {activeFrequencyList.length === 0 ? (
            <div className="py-8 text-center text-sm text-gray-500 dark:text-gray-400">
              {freqTab === 'zh' ? ui.freqEmptyZh : ui.freqEmptyEn}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {activeFrequencyList.map((entry, idx) => {
                const barWidth = Math.max(6, Math.round((entry.count / maxFreqCount) * 100))
                return (
                  <div
                    key={entry.item}
                    className="rounded-lg border bg-white dark:bg-gray-900 px-3.5 py-2.5 flex items-center gap-3"
                  >
                    <span className="w-6 h-6 rounded-full bg-gray-100 dark:bg-gray-800 text-xs font-semibold text-gray-600 dark:text-gray-300 flex items-center justify-center flex-shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 text-sm mb-1">
                        <span
                          className="font-mono font-semibold text-gray-900 dark:text-gray-100 truncate"
                          title={entry.item}
                        >
                          {entry.item}
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                          <strong className="text-gray-800 dark:text-gray-200">
                            {entry.count}
                          </strong>{' '}
                          ({entry.percentage}%)
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-brand-500 transition-all duration-300"
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Footer Feature Hint */}
        <div className="flex items-start gap-2 rounded-lg bg-gray-50 dark:bg-gray-900/60 border px-3.5 py-2.5 text-xs text-gray-500 dark:text-gray-400">
          <Info className="w-4 h-4 flex-shrink-0 mt-0.5 text-brand-500" />
          <span>{ui.featureHint}</span>
        </div>
      </div>
    </ToolPage>
  )
}
