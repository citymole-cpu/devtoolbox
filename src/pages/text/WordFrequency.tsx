import { useMemo, useRef, useState, type DragEvent } from 'react'
import {
  Award,
  BarChart3,
  Check,
  Copy,
  Download,
  FileText,
  Filter,
  Hash,
  Info,
  Languages,
  Layers,
  Sparkles,
  Table as TableIcon,
  Trash2,
  Upload,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import { copyToClipboard, downloadFile } from '../../lib/utils'
import {
  WORD_FREQUENCY_SAMPLES,
  analyzeWordFrequency,
  formatFrequencyCsv,
  formatFrequencyTableText,
  type ChineseSegmentMode,
  type LanguageFilter,
  type WordFrequencyLanguage,
} from '../../lib/wordFrequency'

type ViewMode = 'both' | 'table' | 'bars'

const TOP_N_OPTIONS = [10, 20, 50, 100, 0] as const

export default function WordFrequency() {
  const { language } = useI18n()
  const lang = (
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  ) as WordFrequencyLanguage

  const [input, setInput] = useState('')
  const [chineseMode, setChineseMode] = useState<ChineseSegmentMode>('word')
  const [langFilter, setLangFilter] = useState<LanguageFilter>('all')
  const [caseSensitive, setCaseSensitive] = useState(false)
  const [excludeStopwords, setExcludeStopwords] = useState(false)
  const [minLength, setMinLength] = useState(1)
  const [maxLengthInput, setMaxLengthInput] = useState('')
  const [topN, setTopN] = useState<number>(20)
  const [viewMode, setViewMode] = useState<ViewMode>('both')

  const [copiedTable, setCopiedTable] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [dropError, setDropError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const ui = useMemo(() => {
    if (lang === 'en-US') {
      return {
        samplesLabel: 'Samples:',
        sampleZh: 'Chinese Article',
        sampleEn: 'English Article',
        importFile: 'Import Text File',
        copyTable: 'Copy Table',
        copiedTable: 'Copied',
        downloadCsv: 'Download CSV',
        clear: 'Clear',
        inputTitle: 'Input Text',
        inputPlaceholder:
          'Paste Chinese or English text, or drag & drop a .txt / .md / .csv file here to analyze word frequency...',
        dropHint: 'Release to import text file',
        fileTypeError: 'Please upload or drop a plain text file (.txt, .md, .csv, .log).',
        optionsTitle: 'Segmentation & Filter Options',
        chineseModeLabel: 'Chinese Split',
        chineseWord: 'By Word',
        chineseChar: 'By Character',
        langFilterLabel: 'Language',
        langAll: 'All',
        langZh: 'Chinese Only',
        langEn: 'English Only',
        caseLabel: 'English Case',
        caseIgnore: 'Ignore Case',
        caseKeep: 'Case Sensitive',
        stopwordsLabel: 'Stopwords',
        stopwordsOn: 'Filter Stopwords',
        stopwordsOff: 'Keep Stopwords',
        minLenLabel: 'Min Length',
        maxLenLabel: 'Max Length',
        maxLenPlaceholder: 'No limit',
        topNLabel: 'Display Top N',
        topAll: 'All',
        statTotalWords: 'Total Words',
        statUniqueWords: 'Unique Words',
        statTopWord: 'Top Word',
        statLexicalRichness: 'Lexical Diversity',
        statEmptyValue: '—',
        statTimes: (n: number, pct: number) => `${n} times · ${pct.toFixed(2)}%`,
        statFilteredNote: (n: number) => `${n} stopwords filtered`,
        statRawNote: (n: number) => `${n} raw tokens`,
        viewBoth: 'Combined View',
        viewTable: 'Frequency Table',
        viewBars: 'Word Cloud Bars',
        barsTitle: 'Word Frequency Bar Cloud',
        barsSubtitle: (shown: number, total: number) =>
          `Showing top ${shown} of ${total} unique words`,
        tableTitle: 'Word Frequency Table',
        colRank: 'Rank',
        colWord: 'Word',
        colLang: 'Lang',
        colCount: 'Count',
        colRatio: 'Share',
        langTagZh: 'CN',
        langTagEn: 'EN',
        emptyHint: 'Enter or paste text above, or load a sample template to see word frequency results.',
        noMatchHint: 'No words match the current filters (try relaxing length or stopword filters).',
        featureHint:
          'Pure client-side word frequency analyzer: supports Chinese word/character segmentation (Intl.Segmenter), English case-insensitive/sensitive counting, CN/EN stopword filtering, word-length & language filters, Top N ranking, bar cloud visualization, and CSV export.',
      }
    }
    if (lang === 'ja-JP') {
      return {
        samplesLabel: 'サンプル:',
        sampleZh: '中国語記事',
        sampleEn: '英語記事',
        importFile: 'ファイル読込',
        copyTable: '表をコピー',
        copiedTable: 'コピー済み',
        downloadCsv: 'CSV 出力',
        clear: 'クリア',
        inputTitle: 'テキスト入力',
        inputPlaceholder:
          '中国語・英語テキストを貼り付けるか .txt / .md / .csv ファイルをドロップして単語頻度を分析...',
        dropHint: 'ドロップしてファイルを読み込む',
        fileTypeError: '.txt / .md / .csv / .log などのテキストファイルを指定してください。',
        optionsTitle: '分割・フィルタ設定',
        chineseModeLabel: '中国語分割',
        chineseWord: '単語単位',
        chineseChar: '単字単位',
        langFilterLabel: '言語',
        langAll: 'すべて',
        langZh: '中国語のみ',
        langEn: '英語のみ',
        caseLabel: '英字大小文字',
        caseIgnore: '区別しない',
        caseKeep: '区別する',
        stopwordsLabel: 'ストップワード',
        stopwordsOn: '除外する',
        stopwordsOff: '含める',
        minLenLabel: '最小語長',
        maxLenLabel: '最大語長',
        maxLenPlaceholder: '制限なし',
        topNLabel: '表示 Top N',
        topAll: 'すべて',
        statTotalWords: '総単語数',
        statUniqueWords: 'ユニーク単語数',
        statTopWord: '最頻単語',
        statLexicalRichness: '語彙多様性',
        statEmptyValue: '—',
        statTimes: (n: number, pct: number) => `${n} 回 · ${pct.toFixed(2)}%`,
        statFilteredNote: (n: number) => `ストップワード ${n} 件除外`,
        statRawNote: (n: number) => `抽出語数 ${n}`,
        viewBoth: '両方表示',
        viewTable: '頻度テーブル',
        viewBars: 'ワードクラウド棒グラフ',
        barsTitle: 'ワードクラウド風棒グラフ',
        barsSubtitle: (shown: number, total: number) =>
          `全 ${total} 語中 上位 ${shown} 語を表示`,
        tableTitle: '単語頻度テーブル',
        colRank: '順位',
        colWord: '単語',
        colLang: '言語',
        colCount: '回数',
        colRatio: '割合',
        langTagZh: '中',
        langTagEn: '英',
        emptyHint: 'テキストを入力・貼り付けするか、サンプル記事を読み込むと頻度分析が表示されます。',
        noMatchHint: '現在のフィルタ条件に一致する単語がありません（語長やストップワード設定を調整してください）。',
        featureHint:
          'ブラウザ完結の単語頻度分析ツール：中国語単語/単字分割、英語の大文字・小文字切替、中英ストップワード除外、語長・言語フィルタ、Top N 表示、棒グラフ可視化、CSV エクスポートに対応。',
      }
    }
    return {
      samplesLabel: '示例模板:',
      sampleZh: '中文文章',
      sampleEn: '英文文章',
      importFile: '导入文本文件',
      copyTable: '复制词频表',
      copiedTable: '已复制',
      downloadCsv: '下载 CSV',
      clear: '清空',
      inputTitle: '文本输入',
      inputPlaceholder:
        '在此输入、粘贴文章或代码文本，也可拖入 .txt / .md / .csv 文件进行词频分布统计...',
      dropHint: '松开以导入文本文件',
      fileTypeError: '请上传或拖入纯文本文件（.txt / .md / .csv / .log）。',
      optionsTitle: '分词与筛选选项',
      chineseModeLabel: '中文分词',
      chineseWord: '按词切分',
      chineseChar: '按字切分',
      langFilterLabel: '语言范围',
      langAll: '全部语言',
      langZh: '只看中文',
      langEn: '只看英文',
      caseLabel: '英文大小写',
      caseIgnore: '忽略大小写',
      caseKeep: '保留大小写',
      stopwordsLabel: '停用词过滤',
      stopwordsOn: '已过滤停用词',
      stopwordsOff: '保留全部词',
      minLenLabel: '最小词长',
      maxLenLabel: '最大词长',
      maxLenPlaceholder: '不限',
      topNLabel: '显示 Top N',
      topAll: '全部',
      statTotalWords: '总词数',
      statUniqueWords: '去重词数',
      statTopWord: '词频最高词',
      statLexicalRichness: '词汇丰富度',
      statEmptyValue: '—',
      statTimes: (n: number, pct: number) => `${n} 次 · 占比 ${pct.toFixed(2)}%`,
      statFilteredNote: (n: number) => `已过滤停用词 ${n} 次`,
      statRawNote: (n: number) => `原始分词 ${n} 词`,
      viewBoth: '组合视图',
      viewTable: '词频表格',
      viewBars: '词云条形图',
      barsTitle: '词云式条形展示',
      barsSubtitle: (shown: number, total: number) =>
        `共 ${total} 个去重词，当前展示 Top ${shown}`,
      tableTitle: '词频分布表',
      colRank: '排名',
      colWord: '词汇',
      colLang: '语言',
      colCount: '出现次数',
      colRatio: '占比',
      langTagZh: '中文',
      langTagEn: '英文',
      emptyHint: '请输入、粘贴文本或点击上方示例模板，立即生成词频分布统计。',
      noMatchHint: '当前筛选条件下暂无匹配词汇，可尝试放宽词长或关闭停用词过滤。',
      featureHint:
        '纯前端词频统计工具：支持中文按词/按字切分、英文大小写合并或保留、中英文停用词一键过滤、按词长与语言筛选、Top N 排序、词云式条形展示及 CSV 导出。',
    }
  }, [lang])

  const parsedMaxLength = useMemo(() => {
    const trimmed = maxLengthInput.trim()
    if (!trimmed) return null
    const num = Number(trimmed)
    if (!Number.isFinite(num) || num < 1) return null
    return Math.floor(num)
  }, [maxLengthInput])

  const result = useMemo(
    () =>
      analyzeWordFrequency(input, {
        chineseMode,
        caseSensitive,
        excludeStopwords,
        minLength,
        maxLength: parsedMaxLength,
        langFilter,
        topN,
      }),
    [input, chineseMode, caseSensitive, excludeStopwords, minLength, parsedMaxLength, langFilter, topN]
  )

  const handleLoadFile = async (file: File) => {
    setDropError(null)
    const lowerName = file.name.toLowerCase()
    const isSupported =
      lowerName.endsWith('.txt') ||
      lowerName.endsWith('.md') ||
      lowerName.endsWith('.markdown') ||
      lowerName.endsWith('.csv') ||
      lowerName.endsWith('.log') ||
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

  const handleSelectSample = (key: 'zh' | 'en') => {
    setDropError(null)
    setInput(WORD_FREQUENCY_SAMPLES[key])
  }

  const handleCopyTable = async () => {
    if (result.items.length === 0) return
    const text = formatFrequencyTableText(result, lang)
    const ok = await copyToClipboard(text)
    if (ok) {
      setCopiedTable(true)
      setTimeout(() => setCopiedTable(false), 2000)
    }
  }

  const handleDownloadCsv = () => {
    if (result.items.length === 0) return
    const csv = formatFrequencyCsv(result.items, lang)
    downloadFile(csv, 'word-frequency.csv', 'text/csv;charset=utf-8')
  }

  const handleClear = () => {
    setDropError(null)
    setInput('')
  }

  const lexicalDiversity =
    result.totalWords > 0
      ? `${((result.uniqueWords / result.totalWords) * 100).toFixed(1)}%`
      : ui.statEmptyValue

  const maxCount = result.items.length > 0 ? result.items[0].count : 1
  const barItems = result.items.slice(0, 30)

  return (
    <ToolPage>
      <div className="card p-6 flex flex-col gap-6">
        {/* Top Toolbar */}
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
              accept=".txt,.md,.markdown,.csv,.log,text/plain,text/markdown,text/csv"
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
              onClick={handleCopyTable}
              disabled={result.items.length === 0}
              className="btn-primary btn-sm"
            >
              {copiedTable ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>{ui.copiedTable}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>{ui.copyTable}</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownloadCsv}
              disabled={result.items.length === 0}
              className="btn-secondary btn-sm"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{ui.downloadCsv}</span>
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

        {/* Text Input */}
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="word-frequency-input"
              className="text-sm font-semibold text-gray-700 dark:text-gray-200 flex items-center gap-2"
            >
              <FileText className="w-4 h-4 text-teal-500" />
              <span>{ui.inputTitle}</span>
            </label>
            <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
              <span>{ui.statRawNote(result.rawTotalWords)}</span>
              {excludeStopwords && result.filteredStopwordsCount > 0 && (
                <span className="text-amber-600 dark:text-amber-400">
                  {ui.statFilteredNote(result.filteredStopwordsCount)}
                </span>
              )}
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
              id="word-frequency-input"
              value={input}
              onChange={e => {
                setDropError(null)
                setInput(e.target.value)
              }}
              placeholder={ui.inputPlaceholder}
              className="editor-area min-h-[200px] font-sans text-sm leading-relaxed"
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

        {/* Segmentation & Filter Controls */}
        <div className="rounded-xl border bg-gray-50/70 dark:bg-gray-900/50 p-4 flex flex-col gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-gray-600 dark:text-gray-300">
            <Filter className="w-3.5 h-3.5 text-brand-500" />
            <span>{ui.optionsTitle}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {/* Chinese Mode */}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {ui.chineseModeLabel}
              </span>
              <div className="inline-flex rounded-lg border bg-white dark:bg-gray-900 p-1 gap-1">
                <button
                  type="button"
                  onClick={() => setChineseMode('word')}
                  className={`flex-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                    chineseMode === 'word'
                      ? 'bg-brand-600 text-white'
                      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                  }`}
                >
                  {ui.chineseWord}
                </button>
                <button
                  type="button"
                  onClick={() => setChineseMode('char')}
                  className={`flex-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                    chineseMode === 'char'
                      ? 'bg-brand-600 text-white'
                      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                  }`}
                >
                  {ui.chineseChar}
                </button>
              </div>
            </div>

            {/* Language Filter */}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {ui.langFilterLabel}
              </span>
              <div className="inline-flex rounded-lg border bg-white dark:bg-gray-900 p-1 gap-1">
                {(['all', 'zh', 'en'] as const).map(mode => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setLangFilter(mode)}
                    className={`flex-1 px-2 py-1 rounded-md text-xs font-medium transition-colors ${
                      langFilter === mode
                        ? 'bg-brand-600 text-white'
                        : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                    }`}
                  >
                    {mode === 'all' ? ui.langAll : mode === 'zh' ? ui.langZh : ui.langEn}
                  </button>
                ))}
              </div>
            </div>

            {/* English Case */}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {ui.caseLabel}
              </span>
              <div className="inline-flex rounded-lg border bg-white dark:bg-gray-900 p-1 gap-1">
                <button
                  type="button"
                  onClick={() => setCaseSensitive(false)}
                  className={`flex-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                    !caseSensitive
                      ? 'bg-brand-600 text-white'
                      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                  }`}
                >
                  {ui.caseIgnore}
                </button>
                <button
                  type="button"
                  onClick={() => setCaseSensitive(true)}
                  className={`flex-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                    caseSensitive
                      ? 'bg-brand-600 text-white'
                      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                  }`}
                >
                  {ui.caseKeep}
                </button>
              </div>
            </div>

            {/* Stopwords Toggle */}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {ui.stopwordsLabel}
              </span>
              <button
                type="button"
                onClick={() => setExcludeStopwords(prev => !prev)}
                aria-pressed={excludeStopwords}
                className={`h-[34px] px-3 rounded-lg border text-xs font-medium transition-colors flex items-center justify-center gap-1.5 ${
                  excludeStopwords
                    ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300'
                    : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>{excludeStopwords ? ui.stopwordsOn : ui.stopwordsOff}</span>
              </button>
            </div>

            {/* Word Length Filter */}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {ui.minLenLabel} / {ui.maxLenLabel}
              </span>
              <div className="flex items-center gap-2">
                <select
                  aria-label={ui.minLenLabel}
                  value={minLength}
                  onChange={e => setMinLength(Number(e.target.value))}
                  className="flex-1 h-[34px] rounded-lg border bg-white dark:bg-gray-900 px-2.5 text-xs text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  {[1, 2, 3, 4, 5, 6].map(n => (
                    <option key={n} value={n}>
                      &ge; {n}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  max={50}
                  aria-label={ui.maxLenLabel}
                  placeholder={ui.maxLenPlaceholder}
                  value={maxLengthInput}
                  onChange={e => setMaxLengthInput(e.target.value)}
                  className="w-24 h-[34px] rounded-lg border bg-white dark:bg-gray-900 px-2.5 text-xs text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>

            {/* Top N Selector */}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {ui.topNLabel}
              </span>
              <div className="inline-flex rounded-lg border bg-white dark:bg-gray-900 p-1 gap-1">
                {TOP_N_OPTIONS.map(n => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setTopN(n)}
                    className={`flex-1 px-2 py-1 rounded-md text-xs font-medium transition-colors ${
                      topN === n
                        ? 'bg-brand-600 text-white'
                        : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                    }`}
                  >
                    {n === 0 ? ui.topAll : n}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Summary Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl border bg-gray-50/70 dark:bg-gray-900/60 p-4 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {ui.statTotalWords}
              </span>
              <span className="p-1.5 rounded-lg text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40">
                <Hash className="w-4 h-4" />
              </span>
            </div>
            <div className="text-2xl font-bold tracking-tight text-gray-900 dark:text-gray-100">
              {result.totalWords.toLocaleString()}
            </div>
          </div>

          <div className="rounded-xl border bg-gray-50/70 dark:bg-gray-900/60 p-4 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {ui.statUniqueWords}
              </span>
              <span className="p-1.5 rounded-lg text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/40">
                <Languages className="w-4 h-4" />
              </span>
            </div>
            <div className="text-2xl font-bold tracking-tight text-gray-900 dark:text-gray-100">
              {result.uniqueWords.toLocaleString()}
            </div>
          </div>

          <div className="rounded-xl border bg-gray-50/70 dark:bg-gray-900/60 p-4 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {ui.statTopWord}
              </span>
              <span className="p-1.5 rounded-lg text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40">
                <Award className="w-4 h-4" />
              </span>
            </div>
            <div>
              <div
                className="text-2xl font-bold tracking-tight text-gray-900 dark:text-gray-100 truncate"
                title={result.topWord?.word}
              >
                {result.topWord ? result.topWord.word : ui.statEmptyValue}
              </div>
              {result.topWord && (
                <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.statTimes(result.topWord.count, result.topWord.percentage)}
                </div>
              )}
            </div>
          </div>

          <div className="rounded-xl border bg-gray-50/70 dark:bg-gray-900/60 p-4 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {ui.statLexicalRichness}
              </span>
              <span className="p-1.5 rounded-lg text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/40">
                <BarChart3 className="w-4 h-4" />
              </span>
            </div>
            <div className="text-2xl font-bold tracking-tight text-gray-900 dark:text-gray-100">
              {lexicalDiversity}
            </div>
          </div>
        </div>

        {/* View Mode Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-gray-500 dark:text-gray-400">
            {result.allItemsCount > 0
              ? ui.barsSubtitle(result.items.length, result.allItemsCount)
              : ''}
          </div>
          <div className="inline-flex rounded-lg border bg-gray-50 dark:bg-gray-900 p-1 gap-1">
            <button
              type="button"
              onClick={() => setViewMode('both')}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                viewMode === 'both'
                  ? 'bg-brand-600 text-white'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
            >
              {ui.viewBoth}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors flex items-center gap-1 ${
                viewMode === 'table'
                  ? 'bg-brand-600 text-white'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
            >
              <TableIcon className="w-3.5 h-3.5" />
              <span>{ui.viewTable}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('bars')}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors flex items-center gap-1 ${
                viewMode === 'bars'
                  ? 'bg-brand-600 text-white'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>{ui.viewBars}</span>
            </button>
          </div>
        </div>

        {/* Results Area */}
        {result.items.length === 0 ? (
          <div className="rounded-xl border border-dashed py-12 px-4 text-center text-sm text-gray-500 dark:text-gray-400">
            {input.trim().length === 0 ? ui.emptyHint : ui.noMatchHint}
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {/* Word-Cloud Style Horizontal Bar Chart */}
            {(viewMode === 'both' || viewMode === 'bars') && (
              <div className="rounded-xl border bg-gray-50/50 dark:bg-gray-900/40 p-4 flex flex-col gap-3">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-brand-500" />
                  <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                    {ui.barsTitle}
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {barItems.map((entry, idx) => {
                    const ratio = entry.count / maxCount
                    const barWidth = Math.max(8, Math.round(ratio * 100))
                    const wordSizeClass =
                      ratio >= 0.75
                        ? 'text-base font-bold'
                        : ratio >= 0.45
                          ? 'text-sm font-semibold'
                          : 'text-xs font-medium'
                    return (
                      <div
                        key={`${entry.lang}-${entry.word}`}
                        className="rounded-lg border bg-white dark:bg-gray-900 px-3.5 py-2.5 flex items-center gap-3"
                      >
                        <span className="w-6 h-6 rounded-full bg-gray-100 dark:bg-gray-800 text-xs font-semibold text-gray-600 dark:text-gray-300 flex items-center justify-center flex-shrink-0">
                          {idx + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span
                              className={`font-mono text-gray-900 dark:text-gray-100 truncate ${wordSizeClass}`}
                              title={entry.word}
                            >
                              {entry.word}
                            </span>
                            <span className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                              <strong className="text-gray-800 dark:text-gray-200">
                                {entry.count}
                              </strong>{' '}
                              ({entry.percentage.toFixed(2)}%)
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                entry.lang === 'zh'
                                  ? 'bg-teal-500'
                                  : 'bg-brand-500'
                              }`}
                              style={{ width: `${barWidth}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Frequency Table */}
            {(viewMode === 'both' || viewMode === 'table') && (
              <div className="rounded-xl border overflow-hidden">
                <div className="px-4 py-3 bg-gray-50/80 dark:bg-gray-900/70 border-b flex items-center gap-2">
                  <TableIcon className="w-4 h-4 text-teal-500" />
                  <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                    {ui.tableTitle}
                  </h2>
                </div>
                <div className="overflow-x-auto max-h-[480px]">
                  <table className="w-full text-sm text-left">
                    <thead className="sticky top-0 bg-gray-50 dark:bg-gray-900 text-xs uppercase text-gray-500 dark:text-gray-400 border-b">
                      <tr>
                        <th className="px-4 py-2.5 w-16">{ui.colRank}</th>
                        <th className="px-4 py-2.5">{ui.colWord}</th>
                        <th className="px-4 py-2.5 w-24">{ui.colLang}</th>
                        <th className="px-4 py-2.5 w-28 text-right">{ui.colCount}</th>
                        <th className="px-4 py-2.5 w-44 text-right">{ui.colRatio}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800 bg-white dark:bg-gray-950">
                      {result.items.map((entry, idx) => {
                        const barWidth = Math.max(4, Math.round((entry.count / maxCount) * 100))
                        return (
                          <tr
                            key={`${entry.lang}-${entry.word}`}
                            className="hover:bg-gray-50/80 dark:hover:bg-gray-900/50 transition-colors"
                          >
                            <td className="px-4 py-2.5 text-xs font-mono text-gray-500 dark:text-gray-400">
                              #{idx + 1}
                            </td>
                            <td className="px-4 py-2.5 font-mono font-medium text-gray-900 dark:text-gray-100">
                              {entry.word}
                            </td>
                            <td className="px-4 py-2.5">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${
                                  entry.lang === 'zh'
                                    ? 'bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300'
                                    : 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                                }`}
                              >
                                {entry.lang === 'zh' ? ui.langTagZh : ui.langTagEn}
                              </span>
                            </td>
                            <td className="px-4 py-2.5 text-right font-semibold text-gray-900 dark:text-gray-100 tabular-nums">
                              {entry.count}
                            </td>
                            <td className="px-4 py-2.5 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <div className="w-16 h-1.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden hidden sm:block">
                                  <div
                                    className="h-full rounded-full bg-brand-500"
                                    style={{ width: `${barWidth}%` }}
                                  />
                                </div>
                                <span className="text-xs text-gray-600 dark:text-gray-300 tabular-nums w-14 text-right">
                                  {entry.percentage.toFixed(2)}%
                                </span>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Footer Feature Hint */}
        <div className="flex items-start gap-2 rounded-lg bg-gray-50 dark:bg-gray-900/60 border px-3.5 py-2.5 text-xs text-gray-500 dark:text-gray-400">
          <Info className="w-4 h-4 flex-shrink-0 mt-0.5 text-brand-500" />
          <span>{ui.featureHint}</span>
        </div>
      </div>
    </ToolPage>
  )
}
