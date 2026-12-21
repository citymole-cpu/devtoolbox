import { useCallback, useMemo, useState } from 'react'
import {
  AlertCircle,
  Code2,
  FileText,
  Languages,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  DEFAULT_LOREM_OPTIONS,
  LOREM_LIMITS,
  LOREM_PRESETS,
  generateLoremIpsum,
  type LoremLanguage,
  type LoremMode,
  type LoremOutputFormat,
  type LoremPreset,
  type LoremValidationError,
} from '../../lib/loremIpsumGenerator'

type UiLang = 'zh-CN' | 'en-US' | 'ja-JP'

function makeRandomSeed(): number {
  return Math.floor(Math.random() * 0x7fffffff) + 1
}

function parseNumberInput(raw: string): number {
  const trimmed = raw.trim()
  if (trimmed === '') return Number.NaN
  return Number(trimmed)
}

export default function LoremIpsum() {
  const { language: appLang } = useI18n()
  const lang: UiLang =
    appLang === 'en-US' || appLang === 'ja-JP' ? appLang : 'zh-CN'

  const [textLang, setTextLang] = useState<LoremLanguage>(DEFAULT_LOREM_OPTIONS.language)
  const [mode, setMode] = useState<LoremMode>(DEFAULT_LOREM_OPTIONS.mode)
  const [countRaw, setCountRaw] = useState<string>(String(DEFAULT_LOREM_OPTIONS.count))
  const [sppRaw, setSppRaw] = useState<string>(String(DEFAULT_LOREM_OPTIONS.sentencesPerParagraph))
  const [startWithClassic, setStartWithClassic] = useState<boolean>(
    DEFAULT_LOREM_OPTIONS.startWithClassic
  )
  const [wrapWithHtmlP, setWrapWithHtmlP] = useState<boolean>(DEFAULT_LOREM_OPTIONS.wrapWithHtmlP)
  const [activeTab, setActiveTab] = useState<LoremOutputFormat>('plain')
  const [seed, setSeed] = useState<number>(20261222)

  const ui = useMemo(() => {
    if (lang === 'en-US') {
      return {
        presetsLabel: 'Quick Presets',
        presetNames: {
          'en-standard': 'Standard 3 Paragraphs (EN)',
          'zh-article': 'Article 4 Paragraphs (CN)',
          'en-html': 'HTML <p> 3 Paragraphs (EN)',
          'en-headline': 'Headline 12 Words (EN)',
          'zh-card': 'Card Summary 2 Sentences (CN)',
          'zh-words': 'Body 120 Chinese Chars',
        } as Record<string, string>,
        langLabel: 'Text Language',
        langLatin: 'English Lorem Ipsum',
        langChinese: 'Chinese Placeholder',
        modeLabel: 'Generation Mode',
        modeParagraphs: 'Paragraphs',
        modeSentences: 'Sentences',
        modeWords: (isCn: boolean) => (isCn ? 'Characters (CN)' : 'Words'),
        countLabel: (m: LoremMode, isCn: boolean) =>
          m === 'paragraphs'
            ? 'Paragraph Count'
            : m === 'sentences'
              ? 'Sentence Count'
              : isCn
                ? 'Chinese Character Count'
                : 'Word Count',
        sppLabel: 'Sentences per Paragraph',
        rangeHint: (min: number, max: number) => `Range: ${min} – ${max}`,
        classicLabelLatin: 'Start with classic "Lorem ipsum dolor sit amet..."',
        classicLabelChinese: 'Start with classic Chinese placeholder opening sentence',
        htmlWrapLabel: 'Wrap paragraphs with HTML <p> tags (default output)',
        regenerate: 'Regenerate',
        reset: 'Reset',
        outputTitle: 'Generated Output',
        tabPlain: 'Plain Text',
        tabHtml: 'HTML (<p>)',
        copyPlain: 'Copy Plain Text',
        copyHtml: 'Copy HTML',
        statParagraphs: 'Paragraphs',
        statSentences: 'Sentences',
        statWords: (isCn: boolean) => (isCn ? 'Chinese Chars' : 'Words'),
        statChars: 'Total Chars',
        statCharsNoSpaces: 'Chars (No Spaces)',
        statBytes: 'UTF-8 Bytes',
        privacyNote:
          'Runs 100% locally in your browser with zero network requests and zero data persistence.',
        formatError: (err: LoremValidationError) => {
          const fieldName =
            err.field === 'sentencesPerParagraph' ? 'Sentences per paragraph' : 'Count'
          switch (err.code) {
            case 'NOT_A_NUMBER':
              return `${fieldName} must be a valid number.`
            case 'NOT_AN_INTEGER':
              return `${fieldName} must be a whole integer.`
            case 'TOO_SMALL':
              return `${fieldName} must be at least ${err.min ?? 1} (zero and negative values are not allowed).`
            case 'TOO_LARGE':
              return `${fieldName} cannot exceed ${err.max ?? ''}.`
            default:
              return err.message
          }
        },
      }
    }

    if (lang === 'ja-JP') {
      return {
        presetsLabel: 'クイックプリセット',
        presetNames: {
          'en-standard': '標準 3 段落（英語）',
          'zh-article': '記事 4 段落（中国語）',
          'en-html': 'HTML <p> 3 段落（英語）',
          'en-headline': '見出し 12 単語（英語）',
          'zh-card': 'カード要約 2 文（中国語）',
          'zh-words': '本文 120 文字（中国語）',
        } as Record<string, string>,
        langLabel: 'テキスト言語',
        langLatin: '英語 Lorem Ipsum',
        langChinese: '中国語ダミーテキスト',
        modeLabel: '生成単位',
        modeParagraphs: '段落数',
        modeSentences: '文数',
        modeWords: (isCn: boolean) => (isCn ? '文字数（中国語）' : '単語数'),
        countLabel: (m: LoremMode, isCn: boolean) =>
          m === 'paragraphs'
            ? '段落数'
            : m === 'sentences'
              ? '文数'
              : isCn
                ? '中国語文字数'
                : '単語数',
        sppLabel: '1 段落あたりの文数',
        rangeHint: (min: number, max: number) => `有効範囲: ${min} 〜 ${max}`,
        classicLabelLatin: '定番の「Lorem ipsum dolor sit amet...」で開始する',
        classicLabelChinese: '定番の中国語ダミー文で開始する',
        htmlWrapLabel: '各段落を HTML <p> タグで囲む（既定出力）',
        regenerate: '再生成',
        reset: 'リセット',
        outputTitle: '生成結果',
        tabPlain: 'プレーンテキスト',
        tabHtml: 'HTML (<p>)',
        copyPlain: 'テキストをコピー',
        copyHtml: 'HTML をコピー',
        statParagraphs: '段落数',
        statSentences: '文数',
        statWords: (isCn: boolean) => (isCn ? '漢字数' : '単語数'),
        statChars: '総文字数',
        statCharsNoSpaces: '空白除外文字数',
        statBytes: 'UTF-8 バイト',
        privacyNote:
          'すべてブラウザ内でローカル動作します。外部通信や入力データの保存は一切行いません。',
        formatError: (err: LoremValidationError) => {
          const fieldName =
            err.field === 'sentencesPerParagraph' ? '1 段落あたりの文数' : '数量'
          switch (err.code) {
            case 'NOT_A_NUMBER':
              return `${fieldName}には有効な数値を入力してください。`
            case 'NOT_AN_INTEGER':
              return `${fieldName}には整数を入力してください。`
            case 'TOO_SMALL':
              return `${fieldName}は ${err.min ?? 1} 以上を指定してください（0 や負の値は不可）。`
            case 'TOO_LARGE':
              return `${fieldName}は ${err.max ?? ''} 以下で指定してください。`
            default:
              return err.message
          }
        },
      }
    }

    return {
      presetsLabel: '快捷预设',
      presetNames: {
        'en-standard': '标准 3 段英文',
        'zh-article': '文章 4 段中文',
        'en-html': 'HTML <p> 3 段英文',
        'en-headline': '标题 12 词英文',
        'zh-card': '卡片简介 2 句中文',
        'zh-words': '正文 120 字中文',
      } as Record<string, string>,
      langLabel: '文本语言',
      langLatin: '英文 Lorem Ipsum',
      langChinese: '中文占位文本',
      modeLabel: '生成方式',
      modeParagraphs: '按段落数',
      modeSentences: '按总句数',
      modeWords: (isCn: boolean) => (isCn ? '按总字数' : '按总词数'),
      countLabel: (m: LoremMode, isCn: boolean) =>
        m === 'paragraphs'
          ? '段落数量'
          : m === 'sentences'
            ? '句子数量'
            : isCn
              ? '中文总字数'
              : '英文总词数',
      sppLabel: '每段句数',
      rangeHint: (min: number, max: number) => `允许范围：${min} – ${max}`,
      classicLabelLatin: '以经典 “Lorem ipsum dolor sit amet...” 开头',
      classicLabelChinese: '以经典中文排版占位句开头',
      htmlWrapLabel: '使用 HTML <p> 标签包裹段落（设为默认输出）',
      regenerate: '重新生成',
      reset: '重置',
      outputTitle: '生成结果',
      tabPlain: '纯文本',
      tabHtml: 'HTML (<p>)',
      copyPlain: '复制纯文本',
      copyHtml: '复制 HTML',
      statParagraphs: '段落数',
      statSentences: '句子数',
      statWords: (isCn: boolean) => (isCn ? '中文字数' : '英文词数'),
      statChars: '总字符数',
      statCharsNoSpaces: '字符数（不含空白）',
      statBytes: 'UTF-8 字节',
      privacyNote: '纯前端本地运行，零网络请求、零数据持久化，不上传也不保存任何输入内容。',
      formatError: (err: LoremValidationError) => {
        const fieldName = err.field === 'sentencesPerParagraph' ? '每段句数' : '数量'
        switch (err.code) {
          case 'NOT_A_NUMBER':
            return `${fieldName}必须为有效数字。`
          case 'NOT_AN_INTEGER':
            return `${fieldName}必须为整数。`
          case 'TOO_SMALL':
            return `${fieldName}不能小于 ${err.min ?? 1}（不支持 0 或负数）。`
          case 'TOO_LARGE':
            return `${fieldName}不能超过 ${err.max ?? ''}。`
          default:
            return err.message
        }
      },
    }
  }, [lang])

  const countLimit = LOREM_LIMITS[mode]
  const parsedCount = parseNumberInput(countRaw)
  const parsedSpp = parseNumberInput(sppRaw)

  const outcome = useMemo(
    () =>
      generateLoremIpsum({
        language: textLang,
        mode,
        count: parsedCount,
        sentencesPerParagraph: parsedSpp,
        startWithClassic,
        wrapWithHtmlP,
        seed,
      }),
    [textLang, mode, parsedCount, parsedSpp, startWithClassic, wrapWithHtmlP, seed]
  )

  const handleModeChange = useCallback((nextMode: LoremMode) => {
    setMode(nextMode)
    const defaultCount = nextMode === 'paragraphs' ? 3 : nextMode === 'sentences' ? 5 : 60
    setCountRaw(String(defaultCount))
  }, [])

  const handleWrapHtmlChange = useCallback((checked: boolean) => {
    setWrapWithHtmlP(checked)
    setActiveTab(checked ? 'html' : 'plain')
  }, [])

  const applyPreset = useCallback((preset: LoremPreset) => {
    setTextLang(preset.options.language)
    setMode(preset.options.mode)
    setCountRaw(String(preset.options.count))
    setSppRaw(String(preset.options.sentencesPerParagraph))
    setStartWithClassic(preset.options.startWithClassic)
    setWrapWithHtmlP(preset.options.wrapWithHtmlP)
    setActiveTab(preset.options.wrapWithHtmlP ? 'html' : 'plain')
  }, [])

  const handleReset = useCallback(() => {
    setTextLang(DEFAULT_LOREM_OPTIONS.language)
    setMode(DEFAULT_LOREM_OPTIONS.mode)
    setCountRaw(String(DEFAULT_LOREM_OPTIONS.count))
    setSppRaw(String(DEFAULT_LOREM_OPTIONS.sentencesPerParagraph))
    setStartWithClassic(DEFAULT_LOREM_OPTIONS.startWithClassic)
    setWrapWithHtmlP(DEFAULT_LOREM_OPTIONS.wrapWithHtmlP)
    setActiveTab('plain')
    setSeed(20261222)
  }, [])

  const handleRegenerate = useCallback(() => {
    setSeed(makeRandomSeed())
  }, [])

  const isChinese = textLang === 'chinese'
  const sliderCountValue = Number.isFinite(parsedCount)
    ? Math.min(countLimit.max, Math.max(countLimit.min, Math.trunc(parsedCount)))
    : countLimit.min
  const sliderSppValue = Number.isFinite(parsedSpp)
    ? Math.min(
        LOREM_LIMITS.sentencesPerParagraph.max,
        Math.max(LOREM_LIMITS.sentencesPerParagraph.min, Math.trunc(parsedSpp))
      )
    : LOREM_LIMITS.sentencesPerParagraph.min

  const resultData = outcome.ok ? outcome.data : null
  const resultError = 'error' in outcome ? outcome.error : null

  const displayedText = resultData
    ? activeTab === 'html'
      ? resultData.htmlText
      : resultData.plainText
    : ''

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Quick Presets */}
        <div className="card p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-brand-500" />
              {ui.presetsLabel}
            </span>
            {LOREM_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className="px-2.5 py-1 text-xs rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 text-gray-700 dark:text-gray-300 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
              >
                {ui.presetNames[preset.id] ?? preset.id}
              </button>
            ))}
          </div>
        </div>

        {/* Options Card */}
        <div className="card p-5 flex flex-col gap-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Language Selection */}
            <div>
              <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                <Languages className="w-4 h-4 text-brand-500" />
                {ui.langLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ['latin', ui.langLatin],
                    ['chinese', ui.langChinese],
                  ] as [LoremLanguage, string][]
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setTextLang(val)}
                    className={`px-3 py-2 text-sm rounded-lg font-medium transition-colors border ${
                      textLang === val
                        ? 'bg-brand-600 text-white border-brand-600'
                        : 'bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-brand-400'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Mode Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {ui.modeLabel}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['paragraphs', ui.modeParagraphs],
                    ['sentences', ui.modeSentences],
                    ['words', ui.modeWords(isChinese)],
                  ] as [LoremMode, string][]
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => handleModeChange(val)}
                    className={`px-3 py-2 text-sm rounded-lg font-medium transition-colors border ${
                      mode === val
                        ? 'bg-brand-600 text-white border-brand-600'
                        : 'bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-brand-400'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Numeric Inputs */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="lorem-count-input"
                  className="text-sm font-medium text-gray-700 dark:text-gray-300"
                >
                  {ui.countLabel(mode, isChinese)}
                </label>
                <span className="text-xs text-gray-400">
                  {ui.rangeHint(countLimit.min, countLimit.max)}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <input
                  id="lorem-count-input"
                  type="number"
                  value={countRaw}
                  onChange={(e) => setCountRaw(e.target.value)}
                  min={countLimit.min}
                  max={countLimit.max}
                  step={1}
                  className="input w-28 text-sm font-mono"
                />
                <input
                  type="range"
                  min={countLimit.min}
                  max={Math.min(countLimit.max, mode === 'words' ? 500 : mode === 'sentences' ? 50 : 30)}
                  value={Math.min(
                    sliderCountValue,
                    mode === 'words' ? 500 : mode === 'sentences' ? 50 : 30
                  )}
                  onChange={(e) => setCountRaw(e.target.value)}
                  className="flex-1 accent-brand-600 cursor-pointer"
                  aria-label={ui.countLabel(mode, isChinese)}
                />
              </div>
            </div>

            {mode === 'paragraphs' && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="lorem-spp-input"
                    className="text-sm font-medium text-gray-700 dark:text-gray-300"
                  >
                    {ui.sppLabel}
                  </label>
                  <span className="text-xs text-gray-400">
                    {ui.rangeHint(
                      LOREM_LIMITS.sentencesPerParagraph.min,
                      LOREM_LIMITS.sentencesPerParagraph.max
                    )}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    id="lorem-spp-input"
                    type="number"
                    value={sppRaw}
                    onChange={(e) => setSppRaw(e.target.value)}
                    min={LOREM_LIMITS.sentencesPerParagraph.min}
                    max={LOREM_LIMITS.sentencesPerParagraph.max}
                    step={1}
                    className="input w-28 text-sm font-mono"
                  />
                  <input
                    type="range"
                    min={LOREM_LIMITS.sentencesPerParagraph.min}
                    max={LOREM_LIMITS.sentencesPerParagraph.max}
                    value={sliderSppValue}
                    onChange={(e) => setSppRaw(e.target.value)}
                    className="flex-1 accent-brand-600 cursor-pointer"
                    aria-label={ui.sppLabel}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Toggles & Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-gray-100 dark:border-gray-800">
            <div className="flex flex-col gap-2.5">
              <label className="inline-flex items-center gap-2.5 text-sm text-gray-700 dark:text-gray-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={startWithClassic}
                  onChange={(e) => setStartWithClassic(e.target.checked)}
                  className="rounded text-brand-600 focus:ring-brand-500 w-4 h-4"
                />
                <span>{isChinese ? ui.classicLabelChinese : ui.classicLabelLatin}</span>
              </label>

              <label className="inline-flex items-center gap-2.5 text-sm text-gray-700 dark:text-gray-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={wrapWithHtmlP}
                  onChange={(e) => handleWrapHtmlChange(e.target.checked)}
                  className="rounded text-brand-600 focus:ring-brand-500 w-4 h-4"
                />
                <span>{ui.htmlWrapLabel}</span>
              </label>
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                type="button"
                onClick={handleRegenerate}
                className="btn-primary btn-sm inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {ui.regenerate}
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="btn-secondary btn-sm inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {ui.reset}
              </button>
            </div>
          </div>
        </div>

        {/* Error Alert */}
        {resultError && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-4 flex items-start gap-3 text-sm text-red-700 dark:text-red-300"
          >
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <span>{ui.formatError(resultError)}</span>
          </div>
        )}

        {/* Stats Grid */}
        {resultData && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: ui.statParagraphs, value: resultData.stats.paragraphs },
              { label: ui.statSentences, value: resultData.stats.sentences },
              { label: ui.statWords(isChinese), value: resultData.stats.words },
              { label: ui.statChars, value: resultData.stats.characters },
              { label: ui.statCharsNoSpaces, value: resultData.stats.charactersNoSpaces },
              { label: ui.statBytes, value: resultData.stats.bytes },
            ].map((item) => (
              <div
                key={item.label}
                className="card p-3 flex flex-col gap-0.5 text-center"
              >
                <span className="text-xs text-gray-500 dark:text-gray-400">{item.label}</span>
                <span className="text-lg font-semibold font-mono text-gray-900 dark:text-gray-100">
                  {item.value.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Dual Output Card (Plain Text & HTML <p>) */}
        {resultData && (
          <div className="card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-gray-50 dark:bg-gray-800/60 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('plain')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    activeTab === 'plain'
                      ? 'bg-white dark:bg-gray-900 text-brand-600 dark:text-brand-400 shadow-sm border border-gray-200 dark:border-gray-700'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  {ui.tabPlain}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('html')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    activeTab === 'html'
                      ? 'bg-white dark:bg-gray-900 text-brand-600 dark:text-brand-400 shadow-sm border border-gray-200 dark:border-gray-700'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                  }`}
                >
                  <Code2 className="w-3.5 h-3.5" />
                  {ui.tabHtml}
                </button>
              </div>

              <div className="flex items-center gap-2">
                <CopyButton text={resultData.plainText} label={ui.copyPlain} />
                <CopyButton text={resultData.htmlText} label={ui.copyHtml} />
              </div>
            </div>

            <textarea
              readOnly
              value={displayedText}
              rows={12}
              aria-label={ui.outputTitle}
              className={`w-full p-4 bg-white dark:bg-gray-900 text-sm leading-relaxed text-gray-800 dark:text-gray-200 resize-y focus:outline-none ${
                activeTab === 'html' ? 'font-mono text-xs sm:text-sm' : ''
              }`}
            />
          </div>
        )}

        {/* Privacy Notice */}
        <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 px-1">
          <ShieldCheck className="w-4 h-4 text-emerald-500 flex-shrink-0" />
          <span>{ui.privacyNote}</span>
        </div>
      </div>
    </ToolPage>
  )
}
