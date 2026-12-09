export type WordCounterLanguage = 'zh-CN' | 'en-US' | 'ja-JP'

export interface FrequencyItem {
  item: string
  count: number
  percentage: number
}

export interface ReadingTimeEstimate {
  totalSeconds: number
  chineseSeconds: number
  englishSeconds: number
  totalMinutesExact: number
}

export interface WordCounterStats {
  charsWithSpaces: number
  charsWithoutSpaces: number
  chineseChars: number
  englishWords: number
  digits: number
  lines: number
  paragraphs: number
  sentences: number
  utf8Bytes: number
  readingTime: ReadingTimeEstimate
  topChineseChars: FrequencyItem[]
  topEnglishWords: FrequencyItem[]
}

export const CHINESE_CHARS_PER_MINUTE = 400
export const ENGLISH_WORDS_PER_MINUTE = 200

const CJK_CHAR_REGEX = /[\u4e00-\u9fff\u3400-\u4dbf\uf900-\ufaff]/g
const ENGLISH_WORD_REGEX = /[A-Za-z]+(?:['’-][A-Za-z]+)*/g
const DIGIT_REGEX = /\d/g
const SENTENCE_SPLIT_REGEX = /(?:\.{2,}|\.(?!\d)|[。！？!?])+/
const MEANINGFUL_CONTENT_REGEX = /[\p{L}\p{N}]/u

export const WORD_COUNTER_SAMPLES: Record<'zh' | 'en', string> = {
  zh: `晨光微露，城市在安静中逐渐苏醒。打开编辑器，写下今天的第一行文字与代码，把零散的灵感整理成清晰的逻辑。

高效的写作和编程一样，都需要克制而准确的表达。删去冗余的修饰，保留真正传递价值的句子，让阅读成为一种流畅的体验。

无论是撰写技术文档、产品说明，还是记录日常随笔，字数与节奏的把握都决定了信息传达的效率。`,
  en: `Good software writing is clear, concise, and respectful of the reader's time. Every paragraph should carry one focused idea, and every sentence should move that idea forward without unnecessary noise.

When teams document architecture decisions or release notes carefully, onboarding becomes faster and debugging gets simpler. Words are the interface between engineers, designers, and users.

Measure your text, trim redundant phrases, and aim for a natural rhythm that reads effortlessly from start to finish.`,
}

function buildTopFrequency(
  tokens: string[],
  total: number,
  limit = 10
): FrequencyItem[] {
  if (tokens.length === 0 || total === 0) return []

  const counts = new Map<string, number>()
  for (const token of tokens) {
    counts.set(token, (counts.get(token) ?? 0) + 1)
  }

  return Array.from(counts.entries())
    .sort((a, b) => {
      if (b[1] !== a[1]) return b[1] - a[1]
      return a[0].localeCompare(b[0])
    })
    .slice(0, limit)
    .map(([item, count]) => ({
      item,
      count,
      percentage: Number(((count / total) * 100).toFixed(1)),
    }))
}

export function countSentences(normalizedText: string): number {
  if (normalizedText.trim().length === 0) return 0
  const segments = normalizedText.split(SENTENCE_SPLIT_REGEX)
  let count = 0
  for (const segment of segments) {
    if (MEANINGFUL_CONTENT_REGEX.test(segment)) {
      count += 1
    }
  }
  return count
}

export function analyzeText(rawText: string): WordCounterStats {
  const normalized = rawText.replace(/\r\n?/g, '\n')
  const charsWithSpaces = Array.from(normalized).length
  const charsWithoutSpaces = Array.from(normalized.replace(/\s+/g, '')).length

  const chineseMatches = normalized.match(CJK_CHAR_REGEX) ?? []
  const chineseChars = chineseMatches.length

  const englishMatches = normalized.match(ENGLISH_WORD_REGEX) ?? []
  const englishWords = englishMatches.length

  const digits = (normalized.match(DIGIT_REGEX) ?? []).length
  const lines = normalized.length === 0 ? 0 : normalized.split('\n').length
  const paragraphs =
    normalized.trim().length === 0
      ? 0
      : normalized.split('\n').filter(line => line.trim().length > 0).length
  const sentences = countSentences(normalized)
  const utf8Bytes = new TextEncoder().encode(normalized).length

  const chineseMinutes = chineseChars / CHINESE_CHARS_PER_MINUTE
  const englishMinutes = englishWords / ENGLISH_WORDS_PER_MINUTE
  const totalMinutesExact = chineseMinutes + englishMinutes

  const chineseSeconds =
    chineseChars === 0 ? 0 : Math.max(1, Math.round(chineseMinutes * 60))
  const englishSeconds =
    englishWords === 0 ? 0 : Math.max(1, Math.round(englishMinutes * 60))
  const totalSeconds =
    chineseChars === 0 && englishWords === 0
      ? 0
      : Math.max(1, Math.round(totalMinutesExact * 60))

  const topChineseChars = buildTopFrequency(chineseMatches, chineseChars, 10)
  const topEnglishWords = buildTopFrequency(
    englishMatches.map(word => word.toLowerCase()),
    englishWords,
    10
  )

  return {
    charsWithSpaces,
    charsWithoutSpaces,
    chineseChars,
    englishWords,
    digits,
    lines,
    paragraphs,
    sentences,
    utf8Bytes,
    readingTime: {
      totalSeconds,
      chineseSeconds,
      englishSeconds,
      totalMinutesExact,
    },
    topChineseChars,
    topEnglishWords,
  }
}

export function formatReadingTime(
  totalSeconds: number,
  language: WordCounterLanguage
): string {
  if (totalSeconds <= 0) {
    if (language === 'en-US') return '0 sec'
    if (language === 'ja-JP') return '0 秒'
    return '0 秒'
  }

  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60

  if (language === 'en-US') {
    if (minutes === 0) return `${seconds} sec`
    if (seconds === 0) return `${minutes} min`
    return `${minutes} min ${seconds} sec`
  }

  if (language === 'ja-JP') {
    if (minutes === 0) return `${seconds} 秒`
    if (seconds === 0) return `${minutes} 分`
    return `${minutes} 分 ${seconds} 秒`
  }

  if (minutes === 0) return `${seconds} 秒`
  if (seconds === 0) return `${minutes} 分钟`
  return `${minutes} 分 ${seconds} 秒`
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function buildSummaryText(
  stats: WordCounterStats,
  language: WordCounterLanguage
): string {
  const readingDisplay = formatReadingTime(stats.readingTime.totalSeconds, language)

  if (language === 'en-US') {
    return [
      'Word Counter Summary',
      `- Characters (with spaces): ${stats.charsWithSpaces}`,
      `- Characters (no spaces): ${stats.charsWithoutSpaces}`,
      `- Chinese Characters: ${stats.chineseChars}`,
      `- English Words: ${stats.englishWords}`,
      `- Lines: ${stats.lines}`,
      `- Paragraphs: ${stats.paragraphs}`,
      `- Sentences: ${stats.sentences}`,
      `- Estimated Reading Time: ${readingDisplay} (400 CN chars/min, 200 EN words/min)`,
    ].join('\n')
  }

  if (language === 'ja-JP') {
    return [
      '文字数カウント概要',
      `- 文字数（スペース含む）: ${stats.charsWithSpaces}`,
      `- 文字数（スペース除く）: ${stats.charsWithoutSpaces}`,
      `- 漢字（中国語文字）数: ${stats.chineseChars}`,
      `- 英単語数: ${stats.englishWords}`,
      `- 行数: ${stats.lines}`,
      `- 段落数: ${stats.paragraphs}`,
      `- 文数: ${stats.sentences}`,
      `- 推定読了時間: ${readingDisplay}（中国語 400字/分・英語 200語/分）`,
    ].join('\n')
  }

  return [
    '字数统计摘要',
    `- 总字符数（含空格）: ${stats.charsWithSpaces}`,
    `- 总字符数（不含空格）: ${stats.charsWithoutSpaces}`,
    `- 中文字符数: ${stats.chineseChars}`,
    `- 英文单词数: ${stats.englishWords}`,
    `- 行数: ${stats.lines}`,
    `- 段落数: ${stats.paragraphs}`,
    `- 句子数: ${stats.sentences}`,
    `- 预计阅读时长: ${readingDisplay}（中文 400 字/分钟，英文 200 词/分钟）`,
  ].join('\n')
}
