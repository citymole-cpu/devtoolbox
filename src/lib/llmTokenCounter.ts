/**
 * Pure-frontend heuristic LLM Token Counter & Context Window Estimator.
 *
 * Zero external dependencies, zero network requests.
 *
 * IMPORTANT DISCLAIMER:
 * This module provides deterministic character-category heuristic estimates,
 * NOT exact outputs from proprietary BPE / SentencePiece tokenizers
 * (such as tiktoken o200k_base, Claude, Gemini, or DeepSeek tokenizers).
 * Actual token counts typically vary within ~±10%–20% depending on vocabulary,
 * formatting, rare characters, and special chat template tokens.
 *
 * ## Estimation Methodology (Mutually Exclusive Character Categories)
 *
 * Every Unicode code point in the input string is classified into exactly one
 * of six categories, then multiplied by its profile-specific coefficient
 * (tokens per character):
 *
 * 1. `latin`        — ASCII English letters `[A-Za-z]`
 *                     Default coefficient: 0.25 tokens/char (~4 chars/token)
 * 2. `digits`       — ASCII digits `[0-9]`
 *                     Default coefficient: 0.35 tokens/char (~2.86 digits/token)
 * 3. `cjk`          — CJK Unified Ideographs, Hiragana, Katakana, Hangul,
 *                     CJK punctuation & fullwidth forms
 *                     Default coefficient: 0.65 tokens/char
 * 4. `codeAndPunct` — ASCII punctuation & code symbols (`!@#$%^&*()_+-=[]{}|;:'",.<>?/\`~`)
 *                     Default coefficient: 0.50 tokens/char (~2 symbols/token)
 * 5. `whitespace`   — Spaces, tabs, CR/LF and other Unicode whitespace
 *                     Default coefficient: 0.25 tokens/char
 * 6. `other`        — Emoji, non-Latin scripts, and other Unicode symbols
 *                     Default coefficient: 1.50 tokens/char
 *
 * Raw token sum:
 *   rawTokens = sum(categoryCount[k] * coeff[k])
 * Estimated tokens (for non-empty input):
 *   estimatedTokens = Math.max(1, Math.ceil(rawTokens))
 * Reference range (±15%):
 *   minTokens = Math.max(1, Math.floor(rawTokens * 0.85))
 *   maxTokens = Math.max(1, Math.ceil(rawTokens * 1.15))
 */

export type TokenProfileId = 'general' | 'gpt4o' | 'claude' | 'gemini' | 'deepseek'

export type TokenCategoryKey =
  | 'latin'
  | 'digits'
  | 'cjk'
  | 'codeAndPunct'
  | 'whitespace'
  | 'other'

export type TokenCounterErrorCode =
  | 'EMPTY_INPUT'
  | 'INVALID_INPUT'
  | 'INVALID_PROFILE'

export interface TokenCategoryCoefficients {
  latin: number
  digits: number
  cjk: number
  codeAndPunct: number
  whitespace: number
  other: number
}

export interface TokenProfileInfo {
  id: TokenProfileId
  label: string
  coefficients: TokenCategoryCoefficients
}

export interface CategoryBreakdownItem {
  key: TokenCategoryKey
  charCount: number
  coefficient: number
  rawTokens: number
  sharePercent: number
}

export interface ContextWindowUsage {
  id: string
  label: string
  tokens: number
  modelsHint: string
  usagePercent: number
  clampedPercent: number
  remainingTokens: number
  isExceeded: boolean
  status: 'normal' | 'warning' | 'danger'
}

export interface ModelEstimateSummary {
  profileId: TokenProfileId
  label: string
  estimatedTokens: number
  minTokens: number
  maxTokens: number
}

export interface TextBasicStats {
  charCount: number
  charCountNoSpaces: number
  englishWordCount: number
  wordCount: number
  lineCount: number
  utf8Bytes: number
  isWhitespaceOnly: boolean
}

export interface TokenEstimateResult {
  ok: boolean
  errorCode?: TokenCounterErrorCode
  profileId: TokenProfileId
  rawTokens: number
  estimatedTokens: number
  minTokens: number
  maxTokens: number
  stats: TextBasicStats
  breakdown: CategoryBreakdownItem[]
  contextWindows: ContextWindowUsage[]
  modelComparison: ModelEstimateSummary[]
}

export interface TokenCounterExample {
  id: string
  text: string
}

export const TOKEN_PROFILES: Record<TokenProfileId, TokenProfileInfo> = {
  general: {
    id: 'general',
    label: 'General (Balanced)',
    coefficients: {
      latin: 0.25,
      digits: 0.35,
      cjk: 0.65,
      codeAndPunct: 0.50,
      whitespace: 0.25,
      other: 1.50,
    },
  },
  gpt4o: {
    id: 'gpt4o',
    label: 'GPT-4o / o-series',
    coefficients: {
      latin: 0.25,
      digits: 0.33,
      cjk: 0.60,
      codeAndPunct: 0.50,
      whitespace: 0.25,
      other: 1.50,
    },
  },
  claude: {
    id: 'claude',
    label: 'Claude 3.5 / 4',
    coefficients: {
      latin: 0.26,
      digits: 0.35,
      cjk: 0.70,
      codeAndPunct: 0.52,
      whitespace: 0.25,
      other: 1.50,
    },
  },
  gemini: {
    id: 'gemini',
    label: 'Gemini 2.5',
    coefficients: {
      latin: 0.25,
      digits: 0.35,
      cjk: 0.62,
      codeAndPunct: 0.48,
      whitespace: 0.25,
      other: 1.40,
    },
  },
  deepseek: {
    id: 'deepseek',
    label: 'DeepSeek / Qwen',
    coefficients: {
      latin: 0.26,
      digits: 0.35,
      cjk: 0.55,
      codeAndPunct: 0.50,
      whitespace: 0.25,
      other: 1.50,
    },
  },
}

export const TOKEN_PROFILE_LIST: TokenProfileInfo[] = [
  TOKEN_PROFILES.general,
  TOKEN_PROFILES.gpt4o,
  TOKEN_PROFILES.claude,
  TOKEN_PROFILES.gemini,
  TOKEN_PROFILES.deepseek,
]

export const CATEGORY_ORDER: TokenCategoryKey[] = [
  'latin',
  'digits',
  'cjk',
  'codeAndPunct',
  'whitespace',
  'other',
]

export interface ContextWindowPreset {
  id: string
  label: string
  tokens: number
  modelsHint: string
}

export const CONTEXT_WINDOW_PRESETS: ContextWindowPreset[] = [
  { id: '8k', label: '8K', tokens: 8_192, modelsHint: 'Llama 3 8K / Legacy' },
  { id: '32k', label: '32K', tokens: 32_768, modelsHint: 'Qwen / Mistral 32K' },
  { id: '128k', label: '128K', tokens: 131_072, modelsHint: 'GPT-4o / DeepSeek / Qwen' },
  { id: '200k', label: '200K', tokens: 200_000, modelsHint: 'Claude 3.5 / 4 / o3' },
  { id: '1m', label: '1M', tokens: 1_000_000, modelsHint: 'Gemini 2.5 / GPT-4.1' },
  { id: '2m', label: '2M', tokens: 2_000_000, modelsHint: 'Gemini Pro 2M' },
]

export const TOKEN_COUNTER_EXAMPLES: TokenCounterExample[] = [
  {
    id: 'zh-en-prompt',
    text: `You are a senior software architect. 请帮我评审下面的 API 设计，并给出改进建议：

1. 接口路径：POST /api/v2/orders/batch-sync
2. 请求体大小上限：5MB，单次最多 200 条记录
3. 要求：保证幂等性（Idempotency-Key）、返回逐条处理状态，并兼容旧版客户端。

请按「安全性 / 性能 / 可维护性」三个维度输出简洁清单。`,
  },
  {
    id: 'code-snippet',
    text: `interface CacheEntry<T> {
  value: T
  expiresAt: number
}

export class MemoryCache<T> {
  private store = new Map<string, CacheEntry<T>>()

  set(key: string, value: T, ttlMs = 60_000): void {
    this.store.set(key, { value, expiresAt: Date.now() + ttlMs })
  }

  get(key: string): T | undefined {
    const entry = this.store.get(key)
    if (!entry) return undefined
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key)
      return undefined
    }
    return entry.value
  }
}`,
  },
  {
    id: 'ja-doc',
    text: `大規模言語モデル（LLM）のプロンプト設計では、コンテキストウィンドウの上限を意識することが重要です。
入力テキストが長すぎる場合、以下の対策を検討してください：
- 不要なログや重複する説明を削減する
- 長文ドキュメントはチャンク分割して検索拡張生成（RAG）を活用する
- 出力フォーマットを JSON Schema で明確に指定する（例：最大 512 tokens）`,
  },
  {
    id: 'long-doc',
    text: Array.from(
      { length: 40 },
      (_, idx) =>
        `[Section ${idx + 1}] 分布式系统观测性日志片段：service=order-gateway, latency_ms=${12 + (idx % 9) * 7}, status=200, region=ap-northeast-1. Ensure retry backoff and circuit breaker thresholds stay within SLA budgets.`
    ).join('\n'),
  },
]

function isLatinLetter(cp: number): boolean {
  return (cp >= 0x41 && cp <= 0x5a) || (cp >= 0x61 && cp <= 0x7a)
}

function isAsciiDigit(cp: number): boolean {
  return cp >= 0x30 && cp <= 0x39
}

function isAsciiCodeOrPunct(cp: number): boolean {
  return (
    (cp >= 0x21 && cp <= 0x2f) ||
    (cp >= 0x3a && cp <= 0x40) ||
    (cp >= 0x5b && cp <= 0x60) ||
    (cp >= 0x7b && cp <= 0x7e)
  )
}

function isWhitespaceCodePoint(cp: number): boolean {
  return (
    cp === 0x20 ||
    cp === 0x09 ||
    cp === 0x0a ||
    cp === 0x0d ||
    cp === 0x0b ||
    cp === 0x0c ||
    cp === 0xa0 ||
    cp === 0x3000 ||
    (cp >= 0x2000 && cp <= 0x200b) ||
    cp === 0xfeff
  )
}

function isCjkOrKana(cp: number): boolean {
  return (
    (cp >= 0x4e00 && cp <= 0x9fff) || // CJK Unified Ideographs
    (cp >= 0x3400 && cp <= 0x4dbf) || // CJK Extension A
    (cp >= 0x3040 && cp <= 0x309f) || // Hiragana
    (cp >= 0x30a0 && cp <= 0x30ff) || // Katakana
    (cp >= 0x3001 && cp <= 0x303f) || // CJK Symbols & Punctuation (excluding U+3000 space)
    (cp >= 0xff00 && cp <= 0xffef) || // Halfwidth and Fullwidth Forms
    (cp >= 0xac00 && cp <= 0xd7af) || // Hangul Syllables
    (cp >= 0xf900 && cp <= 0xfaff) || // CJK Compatibility Ideographs
    (cp >= 0x20000 && cp <= 0x2a6df)  // CJK Extension B
  )
}

export function getUtf8ByteLength(text: string): number {
  return new TextEncoder().encode(text).length
}

function createEmptyResult(
  profileId: TokenProfileId,
  errorCode: TokenCounterErrorCode
): TokenEstimateResult {
  const profile = TOKEN_PROFILES[profileId] ?? TOKEN_PROFILES.general
  return {
    ok: false,
    errorCode,
    profileId: profile.id,
    rawTokens: 0,
    estimatedTokens: 0,
    minTokens: 0,
    maxTokens: 0,
    stats: {
      charCount: 0,
      charCountNoSpaces: 0,
      englishWordCount: 0,
      wordCount: 0,
      lineCount: 0,
      utf8Bytes: 0,
      isWhitespaceOnly: false,
    },
    breakdown: CATEGORY_ORDER.map(key => ({
      key,
      charCount: 0,
      coefficient: profile.coefficients[key],
      rawTokens: 0,
      sharePercent: 0,
    })),
    contextWindows: CONTEXT_WINDOW_PRESETS.map(w => ({
      id: w.id,
      label: w.label,
      tokens: w.tokens,
      modelsHint: w.modelsHint,
      usagePercent: 0,
      clampedPercent: 0,
      remainingTokens: w.tokens,
      isExceeded: false,
      status: 'normal',
    })),
    modelComparison: TOKEN_PROFILE_LIST.map(p => ({
      profileId: p.id,
      label: p.label,
      estimatedTokens: 0,
      minTokens: 0,
      maxTokens: 0,
    })),
  }
}

function computeRawTokens(
  counts: Record<TokenCategoryKey, number>,
  coefficients: TokenCategoryCoefficients
): number {
  return (
    counts.latin * coefficients.latin +
    counts.digits * coefficients.digits +
    counts.cjk * coefficients.cjk +
    counts.codeAndPunct * coefficients.codeAndPunct +
    counts.whitespace * coefficients.whitespace +
    counts.other * coefficients.other
  )
}

function computeRange(rawTokens: number): {
  estimatedTokens: number
  minTokens: number
  maxTokens: number
} {
  const estimatedTokens = Math.max(1, Math.ceil(rawTokens))
  const minTokens = Math.max(1, Math.floor(rawTokens * 0.85))
  const maxTokens = Math.max(1, Math.ceil(rawTokens * 1.15))
  return { estimatedTokens, minTokens, maxTokens }
}

/**
 * Estimate LLM tokens and context window utilization for input text.
 */
export function estimateLlmTokens(
  input: unknown,
  profileId: TokenProfileId = 'general'
): TokenEstimateResult {
  if (!(profileId in TOKEN_PROFILES)) {
    return createEmptyResult('general', 'INVALID_PROFILE')
  }
  if (typeof input !== 'string') {
    return createEmptyResult(profileId, 'INVALID_INPUT')
  }
  if (input.length === 0) {
    return createEmptyResult(profileId, 'EMPTY_INPUT')
  }

  const counts: Record<TokenCategoryKey, number> = {
    latin: 0,
    digits: 0,
    cjk: 0,
    codeAndPunct: 0,
    whitespace: 0,
    other: 0,
  }

  let charCount = 0
  let englishWordCount = 0
  let inLatinWord = false
  let cjkWordLikeCount = 0

  for (let i = 0; i < input.length; i++) {
    const cp = input.codePointAt(i)!
    if (cp > 0xffff) {
      i++
    }
    charCount++

    if (isLatinLetter(cp)) {
      counts.latin++
      if (!inLatinWord) {
        englishWordCount++
        inLatinWord = true
      }
      continue
    }

    // Allow apostrophe inside an English word (e.g. don't) only if surrounded by letters
    if (cp === 0x27 && inLatinWord) {
      const nextCp = i + 1 < input.length ? input.codePointAt(i + 1) : undefined
      if (nextCp !== undefined && isLatinLetter(nextCp)) {
        counts.codeAndPunct++
        continue
      }
    }

    inLatinWord = false

    if (isAsciiDigit(cp)) {
      counts.digits++
    } else if (isWhitespaceCodePoint(cp)) {
      counts.whitespace++
    } else if (isCjkOrKana(cp)) {
      counts.cjk++
      // Count CJK ideographs/kana/hangul (excluding CJK punctuation) as word-like units
      if (!(cp >= 0x3001 && cp <= 0x303f) && !(cp >= 0xff00 && cp <= 0xffef)) {
        cjkWordLikeCount++
      }
    } else if (isAsciiCodeOrPunct(cp)) {
      counts.codeAndPunct++
    } else {
      counts.other++
    }
  }

  const lineCount = input.split(/\r\n|\r|\n/).length
  const charCountNoSpaces = charCount - counts.whitespace
  const isWhitespaceOnly = charCountNoSpaces === 0
  const utf8Bytes = getUtf8ByteLength(input)
  const wordCount = englishWordCount + cjkWordLikeCount

  const activeProfile = TOKEN_PROFILES[profileId]
  const rawTokens = computeRawTokens(counts, activeProfile.coefficients)
  const { estimatedTokens, minTokens, maxTokens } = computeRange(rawTokens)

  const breakdown: CategoryBreakdownItem[] = CATEGORY_ORDER.map(key => {
    const c = counts[key]
    const coeff = activeProfile.coefficients[key]
    const catRaw = c * coeff
    const sharePercent = rawTokens > 0 ? (catRaw / rawTokens) * 100 : 0
    return {
      key,
      charCount: c,
      coefficient: coeff,
      rawTokens: catRaw,
      sharePercent,
    }
  })

  const contextWindows: ContextWindowUsage[] = CONTEXT_WINDOW_PRESETS.map(preset => {
    const usagePercent = (estimatedTokens / preset.tokens) * 100
    const clampedPercent = Math.min(100, usagePercent)
    const remainingTokens = preset.tokens - estimatedTokens
    const isExceeded = estimatedTokens > preset.tokens
    const status: ContextWindowUsage['status'] =
      isExceeded || usagePercent >= 90
        ? 'danger'
        : usagePercent >= 70
          ? 'warning'
          : 'normal'

    return {
      id: preset.id,
      label: preset.label,
      tokens: preset.tokens,
      modelsHint: preset.modelsHint,
      usagePercent,
      clampedPercent,
      remainingTokens,
      isExceeded,
      status,
    }
  })

  const modelComparison: ModelEstimateSummary[] = TOKEN_PROFILE_LIST.map(p => {
    const r = computeRawTokens(counts, p.coefficients)
    const range = computeRange(r)
    return {
      profileId: p.id,
      label: p.label,
      estimatedTokens: range.estimatedTokens,
      minTokens: range.minTokens,
      maxTokens: range.maxTokens,
    }
  })

  return {
    ok: true,
    profileId,
    rawTokens,
    estimatedTokens,
    minTokens,
    maxTokens,
    stats: {
      charCount,
      charCountNoSpaces,
      englishWordCount,
      wordCount,
      lineCount,
      utf8Bytes,
      isWhitespaceOnly,
    },
    breakdown,
    contextWindows,
    modelComparison,
  }
}
