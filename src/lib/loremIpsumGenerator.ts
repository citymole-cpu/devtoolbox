export type LoremLanguage = 'latin' | 'chinese'
export type LoremMode = 'paragraphs' | 'sentences' | 'words'
export type LoremOutputFormat = 'plain' | 'html'

export interface LoremOptions {
  language: LoremLanguage
  mode: LoremMode
  count: number
  sentencesPerParagraph?: number
  startWithClassic?: boolean
  wrapWithHtmlP?: boolean
  seed?: number
}

export interface LoremStats {
  paragraphs: number
  sentences: number
  words: number
  characters: number
  charactersNoSpaces: number
  cjkCharacters: number
  latinWords: number
  bytes: number
}

export interface LoremResult {
  language: LoremLanguage
  mode: LoremMode
  paragraphs: string[]
  plainText: string
  htmlText: string
  output: string
  stats: LoremStats
  seed: number
}

export type LoremErrorCode =
  | 'INVALID_LANGUAGE'
  | 'INVALID_MODE'
  | 'NOT_A_NUMBER'
  | 'NOT_AN_INTEGER'
  | 'TOO_SMALL'
  | 'TOO_LARGE'
  | 'INVALID_SEED'

export type LoremErrorField =
  | 'language'
  | 'mode'
  | 'count'
  | 'sentencesPerParagraph'
  | 'seed'

export interface LoremValidationError {
  code: LoremErrorCode
  field: LoremErrorField
  min?: number
  max?: number
  message: string
}

export type LoremGenerateOutcome =
  | { ok: true; data: LoremResult }
  | { ok: false; error: LoremValidationError }

export interface LoremPreset {
  id: string
  options: Required<Pick<LoremOptions, 'language' | 'mode' | 'count' | 'sentencesPerParagraph' | 'startWithClassic' | 'wrapWithHtmlP'>>
}

export const LOREM_LIMITS = {
  paragraphs: { min: 1, max: 100 },
  sentencesPerParagraph: { min: 1, max: 30 },
  sentences: { min: 1, max: 500 },
  words: { min: 1, max: 5000 },
} as const

export const DEFAULT_LOREM_OPTIONS: Required<
  Pick<LoremOptions, 'language' | 'mode' | 'count' | 'sentencesPerParagraph' | 'startWithClassic' | 'wrapWithHtmlP'>
> = {
  language: 'latin',
  mode: 'paragraphs',
  count: 3,
  sentencesPerParagraph: 4,
  startWithClassic: true,
  wrapWithHtmlP: false,
}

export const LOREM_PRESETS: LoremPreset[] = [
  {
    id: 'en-standard',
    options: {
      language: 'latin',
      mode: 'paragraphs',
      count: 3,
      sentencesPerParagraph: 4,
      startWithClassic: true,
      wrapWithHtmlP: false,
    },
  },
  {
    id: 'zh-article',
    options: {
      language: 'chinese',
      mode: 'paragraphs',
      count: 4,
      sentencesPerParagraph: 4,
      startWithClassic: true,
      wrapWithHtmlP: false,
    },
  },
  {
    id: 'en-html',
    options: {
      language: 'latin',
      mode: 'paragraphs',
      count: 3,
      sentencesPerParagraph: 3,
      startWithClassic: true,
      wrapWithHtmlP: true,
    },
  },
  {
    id: 'en-headline',
    options: {
      language: 'latin',
      mode: 'words',
      count: 12,
      sentencesPerParagraph: 4,
      startWithClassic: true,
      wrapWithHtmlP: false,
    },
  },
  {
    id: 'zh-card',
    options: {
      language: 'chinese',
      mode: 'sentences',
      count: 2,
      sentencesPerParagraph: 4,
      startWithClassic: true,
      wrapWithHtmlP: false,
    },
  },
  {
    id: 'zh-words',
    options: {
      language: 'chinese',
      mode: 'words',
      count: 120,
      sentencesPerParagraph: 4,
      startWithClassic: true,
      wrapWithHtmlP: false,
    },
  },
]

export const CLASSIC_LATIN_SENTENCE =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.'

export const CLASSIC_LATIN_WORDS: readonly string[] = [
  'Lorem',
  'ipsum',
  'dolor',
  'sit',
  'amet',
  'consectetur',
  'adipiscing',
  'elit',
  'sed',
  'do',
  'eiusmod',
  'tempor',
  'incididunt',
  'ut',
  'labore',
  'et',
  'dolore',
  'magna',
  'aliqua',
]

export const LATIN_WORDS: readonly string[] = [
  'lorem', 'ipsum', 'dolor', 'sit', 'amet', 'consectetur', 'adipiscing', 'elit',
  'sed', 'do', 'eiusmod', 'tempor', 'incididunt', 'ut', 'labore', 'et', 'dolore',
  'magna', 'aliqua', 'enim', 'ad', 'minim', 'veniam', 'quis', 'nostrud',
  'exercitation', 'ullamco', 'laboris', 'nisi', 'aliquip', 'ex', 'ea', 'commodo',
  'consequat', 'duis', 'aute', 'irure', 'in', 'reprehenderit', 'voluptate',
  'velit', 'esse', 'cillum', 'eu', 'fugiat', 'nulla', 'pariatur', 'excepteur',
  'sint', 'occaecat', 'cupidatat', 'non', 'proident', 'sunt', 'culpa', 'qui',
  'officia', 'deserunt', 'mollit', 'anim', 'id', 'est', 'laborum', 'perspiciatis',
  'unde', 'omnis', 'iste', 'natus', 'error', 'voluptatem', 'accusantium',
  'doloremque', 'laudantium', 'totam', 'rem', 'aperiam', 'eaque', 'ipsa', 'quae',
  'ab', 'illo', 'inventore', 'veritatis', 'quasi', 'architecto', 'beatae',
  'vitae', 'dicta', 'explicabo', 'aspernatur', 'aut', 'odit', 'fugit', 'quia',
  'consequuntur', 'magni', 'dolores', 'eos', 'ratione', 'sequi', 'nesciunt',
  'neque', 'porro', 'quisquam', 'numquam', 'eius', 'modi', 'tempora', 'incidunt',
  'magnam', 'quaerat', 'adipisci', 'aliquam', 'minima', 'nostrum', 'corporis',
  'suscipit', 'laboriosam', 'aliquid', 'commodi', 'consequatur', 'autem', 'vel',
  'eum', 'iure', 'voluptates', 'quam', 'nihil', 'molestiae', 'illum', 'fuga',
  'harum', 'quidem', 'rerum', 'facilis', 'expedita', 'distinctio', 'nam',
  'libero', 'tempore', 'cum', 'soluta', 'nobis', 'eligendi', 'optio', 'cumque',
  'impedit', 'quo', 'minus', 'quod', 'maxime', 'placeat', 'facere', 'possimus',
  'assumenda', 'repellendus', 'temporibus', 'quibusdam', 'officiis', 'debitis',
  'necessitatibus', 'saepe', 'eveniet', 'repudiandae', 'recusandae', 'itaque',
  'earum', 'hic', 'tenetur', 'sapiente', 'delectus', 'reiciendis', 'voluptatibus',
  'maiores', 'alias', 'perferendis', 'doloribus', 'asperiores', 'repellat',
  'odio', 'dignissimos', 'ducimus', 'blanditiis', 'praesentium', 'voluptatum',
  'deleniti', 'atque', 'corrupti', 'quos', 'quas', 'molestias', 'excepturi',
  'obcaecati', 'cupiditate', 'provident', 'similique', 'mollitia', 'animi',
  'dolorum', 'accusamus', 'iusto', 'veritatis', 'praesentium', 'voluptate',
]

export const CLASSIC_CHINESE_SENTENCE =
  '这是一段用于页面排版与视觉设计预览的中文占位文本，用于检验字体、行高与段落间距效果。'

export const CHINESE_SENTENCES: readonly string[] = [
  '在产品原型与界面设计阶段，清晰的文字层级能够直观展现页面的阅读节奏与留白比例。',
  '合理的行宽与行距有助于减轻长时间阅读的视觉疲劳，让信息传达更加从容高效。',
  '当正文尚未定稿时，使用结构自然的占位内容可以提前验证卡片折行与响应式布局表现。',
  '标题与正文之间保持恰当的字号对比，能让读者在浏览页面时迅速锁定核心信息。',
  '在多端适配测试中，不同长度的句子有助于发现按钮挤压、文本截断与容器溢出问题。',
  '网格系统为复杂界面提供了稳定的对齐基准，使模块之间的视觉关系更加清晰有序。',
  '色彩对比度不仅影响整体美感，也直接关系到浅色与深色模式下的可读性与无障碍体验。',
  '适度控制单段文字的篇幅，配合明确的段落间距，可以显著提升长文页面的扫读效率。',
  '在设计数据仪表盘与列表视图时，真实感较强的中文示例文本往往比空白框架更具参考价值。',
  '微小的圆角、柔和的边框与克制的阴影组合在一起，能够营造出干净利落的现代界面质感。',
  '良好的组件复用规范可以降低维护成本，让设计语言在不同业务模块间保持高度一致。',
  '通过模拟短标题、中等摘要与完整段落三种长度，团队可以在上线前全面评估版面稳定性。',
  '中文字体在像素密度不同的屏幕上渲染表现各异，提前预览实际字形有助于选择合适字重。',
  '当内容区域支持动态伸缩时，占位文本能够快速呈现单列与多列切换时的视觉平衡状态。',
  '简洁直观的交互反馈配合恰当的文案提示，可以让用户在不阅读说明的情况下顺利完成操作。',
  '在编写前端模板与样式表时，借助确定性的测试文本可以方便地对比修改前后的渲染差异。',
  '优雅的排版并非堆砌装饰元素，而是通过比例、对齐与留白让内容本身成为画面焦点。',
  '针对新闻资讯、技术文档与营销落地页等不同场景，段落密度与视觉节奏也应有所区分。',
  '在移动端小屏环境中，优先展示关键摘要并合理折叠次要说明能够有效减少滚动负担。',
  '经过充分打磨的占位稿既能服务于视觉评审，也能帮助开发工程师快速校对样式细节。',
  '清晨的微风拂过窗台，光影在桌面缓缓移动，安静的环境让人更容易专注于细节打磨。',
  '从草图构想到交互原型，每一次迭代都在不断拉近创意设想与真实使用体验之间的距离。',
  '稳定的视觉锚点能引导视线自然流动，避免用户在信息密集的页面中迷失操作方向。',
  '清晰的标签命名与一致的图标风格相辅相成，使导航结构在初次访问时就一目了然。',
]

/**
 * Mulberry32 deterministic PRNG returning a float in [0, 1).
 */
export function createPrng(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function randomInt(rand: () => number, min: number, max: number): number {
  return min + Math.floor(rand() * (max - min + 1))
}

function capitalize(word: string): string {
  if (!word) return word
  return word.charAt(0).toUpperCase() + word.slice(1)
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function validateIntegerInRange(
  value: unknown,
  field: 'count' | 'sentencesPerParagraph',
  min: number,
  max: number
): LoremValidationError | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return {
      code: 'NOT_A_NUMBER',
      field,
      min,
      max,
      message: `${field} must be a finite number.`,
    }
  }
  if (!Number.isInteger(value)) {
    return {
      code: 'NOT_AN_INTEGER',
      field,
      min,
      max,
      message: `${field} must be an integer.`,
    }
  }
  if (value < min) {
    return {
      code: 'TOO_SMALL',
      field,
      min,
      max,
      message: `${field} must be at least ${min}.`,
    }
  }
  if (value > max) {
    return {
      code: 'TOO_LARGE',
      field,
      min,
      max,
      message: `${field} must not exceed ${max}.`,
    }
  }
  return null
}

function buildLatinSentence(rand: () => number): string {
  const wordCount = randomInt(rand, 7, 15)
  const words: string[] = []
  let prev = ''
  for (let i = 0; i < wordCount; i++) {
    let pick = LATIN_WORDS[Math.floor(rand() * LATIN_WORDS.length)]
    if (pick === prev) {
      pick = LATIN_WORDS[(LATIN_WORDS.indexOf(pick) + 1) % LATIN_WORDS.length]
    }
    words.push(pick)
    prev = pick
  }
  words[0] = capitalize(words[0])
  if (wordCount >= 11 && rand() < 0.45) {
    const commaIdx = randomInt(rand, 3, wordCount - 4)
    words[commaIdx] = `${words[commaIdx]},`
  }
  return `${words.join(' ')}.`
}

function buildLatinWordsParagraph(
  count: number,
  startWithClassic: boolean,
  rand: () => number
): string {
  const words: string[] = []
  if (startWithClassic) {
    const classicTake = Math.min(count, CLASSIC_LATIN_WORDS.length)
    for (let i = 0; i < classicTake; i++) {
      words.push(CLASSIC_LATIN_WORDS[i])
    }
  }
  let prev = words.length > 0 ? words[words.length - 1].toLowerCase() : ''
  while (words.length < count) {
    let pick = LATIN_WORDS[Math.floor(rand() * LATIN_WORDS.length)]
    if (pick === prev) {
      pick = LATIN_WORDS[(LATIN_WORDS.indexOf(pick) + 1) % LATIN_WORDS.length]
    }
    words.push(pick)
    prev = pick
  }

  words[0] = capitalize(words[0])

  if (count >= 12) {
    let cursor = startWithClassic && count > 8 ? 8 : randomInt(rand, 7, 12)
    while (cursor < count - 3) {
      words[cursor - 1] = `${words[cursor - 1]}.`
      words[cursor] = capitalize(words[cursor])
      cursor += randomInt(rand, 8, 13)
    }
  }

  return `${words.join(' ')}.`
}

function pickChineseSentence(rand: () => number, lastIndex: number): { sentence: string; index: number } {
  let index = Math.floor(rand() * CHINESE_SENTENCES.length)
  if (index === lastIndex) {
    index = (index + 1) % CHINESE_SENTENCES.length
  }
  return { sentence: CHINESE_SENTENCES[index], index }
}

function buildChineseWordsParagraph(
  count: number,
  startWithClassic: boolean,
  rand: () => number
): string {
  const chunks: string[] = []
  let remaining = count
  let lastIndex = -1
  let isFirst = true

  while (remaining > 0) {
    let source: string
    if (isFirst && startWithClassic) {
      source = CLASSIC_CHINESE_SENTENCE
    } else {
      const picked = pickChineseSentence(rand, lastIndex)
      source = picked.sentence
      lastIndex = picked.index
    }
    isFirst = false

    let collected = ''
    for (const ch of source) {
      if (/\p{Script=Han}/u.test(ch)) {
        if (remaining <= 0) break
        collected += ch
        remaining -= 1
      } else if (remaining > 0) {
        // Keep internal Chinese punctuation only while more characters follow
        collected += ch
      }
    }

    // Strip any trailing punctuation from partial slice before closing cleanly
    collected = collected.replace(/[，、；：。！？]+$/u, '')
    if (collected.length > 0) {
      chunks.push(collected)
    }
  }

  const joined = chunks.join('。')
  return count >= 4 ? `${joined}。` : joined
}

export function computeLoremStats(plainText: string, paragraphs: string[], language: LoremLanguage): LoremStats {
  const cjkMatches = plainText.match(/\p{Script=Han}/gu)
  const cjkCharacters = cjkMatches ? cjkMatches.length : 0

  const latinMatches = plainText.match(/[A-Za-z0-9]+(?:[-'][A-Za-z0-9]+)*/g)
  const latinWords = latinMatches ? latinMatches.length : 0

  const sentenceMatches =
    language === 'chinese'
      ? plainText.match(/[^。！？\n]+[。！？]?/gu)?.filter((s) => s.trim().length > 0) ?? []
      : plainText.match(/[^.!?\n]+[.!?]?/g)?.filter((s) => s.trim().length > 0) ?? []

  const characters = plainText.length
  const charactersNoSpaces = plainText.replace(/\s+/g, '').length
  const bytes = new TextEncoder().encode(plainText).length

  return {
    paragraphs: paragraphs.length,
    sentences: sentenceMatches.length,
    words: language === 'chinese' ? cjkCharacters : latinWords,
    characters,
    charactersNoSpaces,
    cjkCharacters,
    latinWords,
    bytes,
  }
}

export function generateLoremIpsum(options: LoremOptions): LoremGenerateOutcome {
  if (options.language !== 'latin' && options.language !== 'chinese') {
    return {
      ok: false,
      error: {
        code: 'INVALID_LANGUAGE',
        field: 'language',
        message: 'language must be "latin" or "chinese".',
      },
    }
  }

  if (options.mode !== 'paragraphs' && options.mode !== 'sentences' && options.mode !== 'words') {
    return {
      ok: false,
      error: {
        code: 'INVALID_MODE',
        field: 'mode',
        message: 'mode must be "paragraphs", "sentences", or "words".',
      },
    }
  }

  const countLimit = LOREM_LIMITS[options.mode]
  const countErr = validateIntegerInRange(options.count, 'count', countLimit.min, countLimit.max)
  if (countErr) {
    return { ok: false, error: countErr }
  }

  const sentencesPerParagraph =
    options.sentencesPerParagraph ?? DEFAULT_LOREM_OPTIONS.sentencesPerParagraph

  if (options.mode === 'paragraphs') {
    const sppErr = validateIntegerInRange(
      sentencesPerParagraph,
      'sentencesPerParagraph',
      LOREM_LIMITS.sentencesPerParagraph.min,
      LOREM_LIMITS.sentencesPerParagraph.max
    )
    if (sppErr) {
      return { ok: false, error: sppErr }
    }
  }

  if (options.seed !== undefined && (typeof options.seed !== 'number' || !Number.isFinite(options.seed))) {
    return {
      ok: false,
      error: {
        code: 'INVALID_SEED',
        field: 'seed',
        message: 'seed must be a finite number.',
      },
    }
  }

  const seed =
    options.seed !== undefined
      ? Math.trunc(options.seed) >>> 0
      : Math.floor(Math.random() * 0xffffffff) >>> 0
  const rand = createPrng(seed)
  const startWithClassic = options.startWithClassic ?? DEFAULT_LOREM_OPTIONS.startWithClassic
  const wrapWithHtmlP = options.wrapWithHtmlP ?? DEFAULT_LOREM_OPTIONS.wrapWithHtmlP

  const paragraphs: string[] = []

  if (options.language === 'latin') {
    if (options.mode === 'paragraphs') {
      for (let p = 0; p < options.count; p++) {
        const sentences: string[] = []
        for (let s = 0; s < sentencesPerParagraph; s++) {
          if (p === 0 && s === 0 && startWithClassic) {
            sentences.push(CLASSIC_LATIN_SENTENCE)
          } else {
            sentences.push(buildLatinSentence(rand))
          }
        }
        paragraphs.push(sentences.join(' '))
      }
    } else if (options.mode === 'sentences') {
      const sentences: string[] = []
      for (let s = 0; s < options.count; s++) {
        if (s === 0 && startWithClassic) {
          sentences.push(CLASSIC_LATIN_SENTENCE)
        } else {
          sentences.push(buildLatinSentence(rand))
        }
      }
      paragraphs.push(sentences.join(' '))
    } else {
      paragraphs.push(buildLatinWordsParagraph(options.count, startWithClassic, rand))
    }
  } else {
    let lastIndex = -1
    if (options.mode === 'paragraphs') {
      for (let p = 0; p < options.count; p++) {
        const sentences: string[] = []
        for (let s = 0; s < sentencesPerParagraph; s++) {
          if (p === 0 && s === 0 && startWithClassic) {
            sentences.push(CLASSIC_CHINESE_SENTENCE)
          } else {
            const picked = pickChineseSentence(rand, lastIndex)
            sentences.push(picked.sentence)
            lastIndex = picked.index
          }
        }
        paragraphs.push(sentences.join(''))
      }
    } else if (options.mode === 'sentences') {
      const sentences: string[] = []
      for (let s = 0; s < options.count; s++) {
        if (s === 0 && startWithClassic) {
          sentences.push(CLASSIC_CHINESE_SENTENCE)
        } else {
          const picked = pickChineseSentence(rand, lastIndex)
          sentences.push(picked.sentence)
          lastIndex = picked.index
        }
      }
      paragraphs.push(sentences.join(''))
    } else {
      paragraphs.push(buildChineseWordsParagraph(options.count, startWithClassic, rand))
    }
  }

  const plainText = paragraphs.join('\n\n')
  const htmlText = paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('\n')
  const output = wrapWithHtmlP ? htmlText : plainText
  const stats = computeLoremStats(plainText, paragraphs, options.language)

  return {
    ok: true,
    data: {
      language: options.language,
      mode: options.mode,
      paragraphs,
      plainText,
      htmlText,
      output,
      stats,
      seed,
    },
  }
}
