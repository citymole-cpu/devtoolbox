export type WordFrequencyLanguage = 'zh-CN' | 'en-US' | 'ja-JP'
export type ChineseSegmentMode = 'word' | 'char'
export type LanguageFilter = 'all' | 'zh' | 'en'

export interface WordFrequencyOptions {
  chineseMode?: ChineseSegmentMode
  caseSensitive?: boolean
  excludeStopwords?: boolean
  minLength?: number
  maxLength?: number | null
  langFilter?: LanguageFilter
  topN?: number
}

export interface WordFrequencyItem {
  word: string
  count: number
  percentage: number
  lang: 'zh' | 'en'
}

export interface WordFrequencyResult {
  totalWords: number
  uniqueWords: number
  rawTotalWords: number
  filteredStopwordsCount: number
  topWord: WordFrequencyItem | null
  items: WordFrequencyItem[]
  allItemsCount: number
}

interface IntlSegmentData {
  segment: string
  isWordLike?: boolean
}

interface IntlSegmenterLike {
  segment(input: string): Iterable<IntlSegmentData>
}

interface IntlSegmenterConstructorLike {
  new (locale: string, options?: { granularity: 'word' | 'grapheme' | 'sentence' }): IntlSegmenterLike
}

const CJK_RUN_REGEX = /[\u4e00-\u9fff\u3400-\u4dbf\uf900-\ufaff]+/g
const CJK_CHAR_REGEX = /[\u4e00-\u9fff\u3400-\u4dbf\uf900-\ufaff]/g
const ENGLISH_WORD_REGEX = /[A-Za-z]+(?:['’-][A-Za-z]+)*/g

export const CHINESE_STOPWORDS = new Set<string>([
  '的', '了', '在', '是', '我', '有', '和', '就', '不', '人', '都', '一', '一个',
  '上', '也', '很', '到', '说', '要', '去', '你', '会', '着', '没有', '看', '好',
  '自己', '这', '那', '之', '与', '及', '或', '而', '等', '被', '把', '给', '让',
  '对', '为', '以', '从', '向', '但', '却', '并', '还', '更', '最', '能', '可',
  '可以', '将', '已', '已经', '因为', '所以', '如果', '虽然', '但是', '不过',
  '以及', '然后', '因此', '不仅', '而且', '它们', '他们', '她们', '我们', '你们',
  '这个', '那个', '这些', '那些', '这里', '那里', '什么', '怎么', '为什么',
  '吗', '呢', '吧', '啊', '呀', '哦', '嗯', '个', '中', '里', '来', '过', '地',
  '得', '于', '其', '只', '又', '再', '才', '正', '正在', '所', '各', '每', '某',
  '该', '此', '把', '由', '与', '同', '跟', '和', '即', '便', '若', '则', '使',
  '用', '做', '作', '进行', '通过', '方面', '其中', '之间', '时候', '这样', '那样',
])

export const ENGLISH_STOPWORDS = new Set<string>([
  'a', 'an', 'the', 'and', 'or', 'but', 'if', 'while', 'of', 'at', 'by', 'for',
  'with', 'about', 'against', 'between', 'into', 'through', 'during', 'before',
  'after', 'above', 'below', 'to', 'from', 'up', 'down', 'in', 'out', 'on', 'off',
  'over', 'under', 'again', 'further', 'then', 'once', 'here', 'there', 'when',
  'where', 'why', 'how', 'all', 'any', 'both', 'each', 'few', 'more', 'most',
  'other', 'some', 'such', 'no', 'nor', 'not', 'only', 'own', 'same', 'so',
  'than', 'too', 'very', 's', 't', 'can', 'will', 'just', 'don', "don't", 'should',
  'now', 'i', 'me', 'my', 'myself', 'we', 'our', 'ours', 'ourselves', 'you',
  'your', 'yours', 'yourself', 'yourselves', 'he', 'him', 'his', 'himself', 'she',
  'her', 'hers', 'herself', 'it', 'its', 'itself', 'they', 'them', 'their',
  'theirs', 'themselves', 'what', 'which', 'who', 'whom', 'this', 'that',
  'these', 'those', 'am', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'have', 'has', 'had', 'having', 'do', 'does', 'did', 'doing', 'would', 'could',
  'ought', 'as', 'until', 'also', 'may', 'might', 'must', 'shall',
])

export const WORD_FREQUENCY_SAMPLES: Record<'zh' | 'en', string> = {
  zh: `人工智能与软件工程正在深度融合。现代研发团队在日常开发中，越来越重视代码质量、自动化测试与系统可观测性。良好的架构设计能够让复杂系统保持清晰边界，而自动化测试则为持续交付提供稳定保障。

在内容创作与技术文档编写过程中，词频统计与文本分析同样具有实用价值。通过分析关键词分布，作者可以快速发现高频重复用词、检验核心主题是否突出，并结合 SEO 需求优化标题与正文结构。

无论是工程实践还是内容写作，清晰表达与数据洞察都密不可分。持续迭代、复盘总结与工具提效，让团队在快速变化的技术生态中保持长期竞争力。`,
  en: `Modern software engineering relies on clear architecture, reliable automation, and thoughtful observability. When teams build developer tools, performance and simplicity matter just as much as raw features. A fast local tool that runs directly in the browser respects user privacy and eliminates network latency.

In technical writing and SEO analysis, word frequency distribution reveals how concepts are emphasized across an article. Repeated keywords highlight core themes, while stopword filtering helps writers focus on meaningful terms rather than common connectors.

Great documentation and great code share the same principles: remove unnecessary noise, keep terminology consistent, and measure what matters so every iteration improves clarity.`,
}

let cachedSegmenter: IntlSegmenterLike | null | undefined

function getChineseWordSegmenter(): IntlSegmenterLike | null {
  if (cachedSegmenter !== undefined) return cachedSegmenter
  const SegmenterCtor = (
    Intl as unknown as { Segmenter?: IntlSegmenterConstructorLike }
  ).Segmenter
  if (typeof SegmenterCtor === 'function') {
    cachedSegmenter = new SegmenterCtor('zh-CN', { granularity: 'word' })
  } else {
    cachedSegmenter = null
  }
  return cachedSegmenter
}

export function segmentChineseText(
  text: string,
  mode: ChineseSegmentMode = 'word'
): string[] {
  if (!text) return []
  const runs = text.match(CJK_RUN_REGEX)
  if (!runs || runs.length === 0) return []

  if (mode === 'char') {
    const chars: string[] = []
    for (const run of runs) {
      const matched = run.match(CJK_CHAR_REGEX)
      if (matched) chars.push(...matched)
    }
    return chars
  }

  const segmenter = getChineseWordSegmenter()
  const words: string[] = []
  for (const run of runs) {
    if (segmenter) {
      for (const part of segmenter.segment(run)) {
        if (part.isWordLike !== false && CJK_CHAR_REGEX.test(part.segment)) {
          CJK_CHAR_REGEX.lastIndex = 0
          words.push(part.segment)
        }
        CJK_CHAR_REGEX.lastIndex = 0
      }
    } else {
      // Fallback if Intl.Segmenter is unavailable: split into 2-char shingles or single char
      if (run.length <= 2) {
        words.push(run)
      } else {
        for (let i = 0; i < run.length; i += 2) {
          words.push(run.slice(i, i + 2))
        }
      }
    }
  }
  return words
}

export function extractEnglishWords(
  text: string,
  caseSensitive = false
): string[] {
  if (!text) return []
  const matches = text.match(ENGLISH_WORD_REGEX) ?? []
  return caseSensitive ? matches : matches.map(word => word.toLowerCase())
}

export function isStopword(word: string, lang: 'zh' | 'en'): boolean {
  if (lang === 'zh') {
    return CHINESE_STOPWORDS.has(word)
  }
  return ENGLISH_STOPWORDS.has(word.toLowerCase())
}

interface RawToken {
  word: string
  lang: 'zh' | 'en'
}

export function analyzeWordFrequency(
  rawText: string,
  options: WordFrequencyOptions = {}
): WordFrequencyResult {
  const {
    chineseMode = 'word',
    caseSensitive = false,
    excludeStopwords = false,
    minLength = 1,
    maxLength = null,
    langFilter = 'all',
    topN = 50,
  } = options

  if (!rawText || rawText.trim().length === 0) {
    return {
      totalWords: 0,
      uniqueWords: 0,
      rawTotalWords: 0,
      filteredStopwordsCount: 0,
      topWord: null,
      items: [],
      allItemsCount: 0,
    }
  }

  const normalizedMinLen = Math.max(1, Math.floor(minLength))
  const normalizedMaxLen =
    maxLength !== null && maxLength !== undefined && maxLength >= normalizedMinLen
      ? Math.floor(maxLength)
      : null

  const tokens: RawToken[] = []
  if (langFilter === 'all' || langFilter === 'zh') {
    for (const w of segmentChineseText(rawText, chineseMode)) {
      tokens.push({ word: w, lang: 'zh' })
    }
  }
  if (langFilter === 'all' || langFilter === 'en') {
    for (const w of extractEnglishWords(rawText, caseSensitive)) {
      tokens.push({ word: w, lang: 'en' })
    }
  }

  const rawTotalWords = tokens.length
  let filteredStopwordsCount = 0
  const counts = new Map<string, { count: number; lang: 'zh' | 'en' }>()
  let totalWords = 0

  for (const token of tokens) {
    if (excludeStopwords && isStopword(token.word, token.lang)) {
      filteredStopwordsCount += 1
      continue
    }
    const len = Array.from(token.word).length
    if (len < normalizedMinLen) continue
    if (normalizedMaxLen !== null && len > normalizedMaxLen) continue

    totalWords += 1
    // When caseSensitive is true and same English word differs by case, keep exact key.
    const existing = counts.get(token.word)
    if (existing) {
      existing.count += 1
    } else {
      counts.set(token.word, { count: 1, lang: token.lang })
    }
  }

  if (totalWords === 0 || counts.size === 0) {
    return {
      totalWords: 0,
      uniqueWords: 0,
      rawTotalWords,
      filteredStopwordsCount,
      topWord: null,
      items: [],
      allItemsCount: 0,
    }
  }

  const sortedItems: WordFrequencyItem[] = Array.from(counts.entries())
    .sort((a, b) => {
      if (b[1].count !== a[1].count) return b[1].count - a[1].count
      return a[0].localeCompare(b[0])
    })
    .map(([word, info]) => ({
      word,
      count: info.count,
      percentage: Number(((info.count / totalWords) * 100).toFixed(2)),
      lang: info.lang,
    }))

  const limitedItems =
    topN > 0 ? sortedItems.slice(0, topN) : sortedItems

  return {
    totalWords,
    uniqueWords: sortedItems.length,
    rawTotalWords,
    filteredStopwordsCount,
    topWord: sortedItems[0] ?? null,
    items: limitedItems,
    allItemsCount: sortedItems.length,
  }
}

function escapeCsvCell(value: string | number): string {
  const str = String(value)
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export function formatFrequencyCsv(
  items: WordFrequencyItem[],
  language: WordFrequencyLanguage = 'zh-CN'
): string {
  const headers =
    language === 'en-US'
      ? ['Rank', 'Word', 'Language', 'Count', 'Percentage (%)']
      : language === 'ja-JP'
        ? ['順位', '単語', '言語', '出現回数', '割合 (%)']
        : ['排名', '词汇', '语言', '出现次数', '占比 (%)']

  const rows = items.map((item, idx) => [
    idx + 1,
    item.word,
    item.lang === 'zh'
      ? language === 'en-US'
        ? 'CN'
        : language === 'ja-JP'
          ? '中国語'
          : '中文'
      : language === 'en-US'
        ? 'EN'
        : language === 'ja-JP'
          ? '英語'
          : '英文',
    item.count,
    item.percentage.toFixed(2),
  ])

  const csvBody = [headers, ...rows]
    .map(row => row.map(escapeCsvCell).join(','))
    .join('\r\n')

  return `\uFEFF${csvBody}`
}

export function formatFrequencyTableText(
  result: WordFrequencyResult,
  language: WordFrequencyLanguage = 'zh-CN'
): string {
  const header =
    language === 'en-US'
      ? `Total Words: ${result.totalWords} | Unique Words: ${result.uniqueWords}${
          result.topWord
            ? ` | Top Word: ${result.topWord.word} (${result.topWord.count}, ${result.topWord.percentage.toFixed(2)}%)`
            : ''
        }`
      : language === 'ja-JP'
        ? `総単語数: ${result.totalWords} | ユニーク単語数: ${result.uniqueWords}${
            result.topWord
              ? ` | 最頻単語: ${result.topWord.word} (${result.topWord.count}回, ${result.topWord.percentage.toFixed(2)}%)`
              : ''
          }`
        : `总词数: ${result.totalWords} | 去重词数: ${result.uniqueWords}${
            result.topWord
              ? ` | 词频最高词: ${result.topWord.word} (${result.topWord.count}次, ${result.topWord.percentage.toFixed(2)}%)`
              : ''
          }`

  const colHeader =
    language === 'en-US'
      ? 'Rank\tWord\tCount\tPercentage'
      : language === 'ja-JP'
        ? '順位\t単語\t回数\t割合'
        : '排名\t词汇\t次数\t占比'

  const lines = result.items.map(
    (item, idx) => `${idx + 1}\t${item.word}\t${item.count}\t${item.percentage.toFixed(2)}%`
  )

  return [header, '', colHeader, ...lines].join('\n')
}
