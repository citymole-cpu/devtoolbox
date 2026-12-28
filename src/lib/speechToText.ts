/**
 * Pure-frontend core logic for the Speech to Text tool.
 *
 * Provides:
 * - Browser SpeechRecognition / webkitSpeechRecognition feature detection
 * - Immutable final/interim transcript segment merging and deduplication
 * - Safe punctuation cleanup and paragraph grouping
 * - Word / character / segment / duration statistics (mixed CJK + Latin)
 * - Plain-text (.txt) and SubRip (.srt) timestamp formatting and export
 * - Safe handling of invalid inputs (empty text, non-finite timestamps,
 *   negative durations, out-of-order segments) without mutating caller state
 *
 * Zero external dependencies, zero tool-owned network requests, zero persistence.
 * Note: actual audio transcription is performed by the user's browser speech
 * recognition service, which may transmit audio to the browser vendor's servers.
 */

export interface RecognitionLanguageOption {
  code: string
  nativeName: string
  labels: {
    'zh-CN': string
    'en-US': string
    'ja-JP': string
  }
}

export const RECOGNITION_LANGUAGES: readonly RecognitionLanguageOption[] = [
  {
    code: 'zh-CN',
    nativeName: '简体中文',
    labels: {
      'zh-CN': '中文（简体）',
      'en-US': 'Chinese (Simplified)',
      'ja-JP': '中国語（簡体字）',
    },
  },
  {
    code: 'zh-TW',
    nativeName: '繁體中文',
    labels: {
      'zh-CN': '中文（繁体）',
      'en-US': 'Chinese (Traditional)',
      'ja-JP': '中国語（繁体字）',
    },
  },
  {
    code: 'en-US',
    nativeName: 'English (US)',
    labels: {
      'zh-CN': '英语（美国）',
      'en-US': 'English (US)',
      'ja-JP': '英語（米国）',
    },
  },
  {
    code: 'en-GB',
    nativeName: 'English (UK)',
    labels: {
      'zh-CN': '英语（英国）',
      'en-US': 'English (UK)',
      'ja-JP': '英語（英国）',
    },
  },
  {
    code: 'ja-JP',
    nativeName: '日本語',
    labels: {
      'zh-CN': '日语',
      'en-US': 'Japanese',
      'ja-JP': '日本語',
    },
  },
] as const

export interface TranscriptSegment {
  readonly id: string
  readonly text: string
  readonly startMs: number
  readonly endMs: number
  readonly lang: string
  readonly isFinal: boolean
  readonly confidence?: number
}

export interface RawRecognitionResult {
  readonly text: string
  readonly isFinal: boolean
  readonly confidence?: number
}

export interface TranscriptMergeState {
  readonly finals: readonly TranscriptSegment[]
  readonly interim: string
  readonly interimStartMs: number | null
  readonly nextSeq: number
}

export interface DedupeOptions {
  /** Max gap (ms) to consider identical consecutive segments duplicates. */
  readonly dedupeWindowMs?: number
  /** When true, merge cumulative prefix re-emissions into the longer segment. */
  readonly mergePrefixExpansion?: boolean
}

export interface PunctuationOptions {
  readonly lang?: string
  readonly autoCapitalize?: boolean
  readonly appendEndPunctuation?: boolean
}

export interface ParagraphOptions {
  readonly lang?: string
  readonly paragraphGapMs?: number
  readonly applyPunctuation?: boolean
  readonly appendEndPunctuation?: boolean
}

export interface TranscriptStats {
  readonly chars: number
  readonly charsNoSpaces: number
  readonly words: number
  readonly segments: number
  readonly durationMs: number
  readonly durationFormatted: string
  readonly interimChars: number
}

export interface TxtExportOptions extends ParagraphOptions {
  readonly includeTimestamps?: boolean
  readonly interimText?: string
}

export interface SrtExportOptions {
  readonly lang?: string
  readonly applyPunctuation?: boolean
  readonly appendEndPunctuation?: boolean
  readonly minDurationMs?: number
}

export const DEFAULT_DEDUPE_WINDOW_MS = 1500
export const DEFAULT_PARAGRAPH_GAP_MS = 2500
export const DEFAULT_SRT_MIN_DURATION_MS = 1000

const CJK_CHAR_RE = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uac00-\ud7af]/
const CJK_GLOBAL_RE = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uac00-\ud7af]/g
const LATIN_WORD_RE = /[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g
const END_PUNCT_RE = /[.!?。！？…]$/

export interface SpeechRecognitionLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  onstart: (() => void) | null
  onend: (() => void) | null
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

export interface SpeechRecognitionErrorEventLike {
  readonly error?: string
  readonly message?: string
}

export interface SpeechRecognitionAlternativeLike {
  readonly transcript?: string
  readonly confidence?: number
}

export interface SpeechRecognitionResultLike {
  readonly isFinal?: boolean
  readonly length: number
  readonly [index: number]: SpeechRecognitionAlternativeLike | undefined
}

export interface SpeechRecognitionEventLike {
  readonly resultIndex?: number
  readonly results: {
    readonly length: number
    readonly [index: number]: SpeechRecognitionResultLike | undefined
  }
}

export type SpeechRecognitionCtor = new () => SpeechRecognitionLike

/**
 * Safely retrieve the browser's SpeechRecognition constructor, if available.
 */
export function getSpeechRecognitionConstructor(
  win: unknown = typeof window !== 'undefined' ? window : undefined
): SpeechRecognitionCtor | null {
  if (!win || typeof win !== 'object') return null
  const w = win as Record<string, unknown>
  const ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition
  return typeof ctor === 'function' ? (ctor as SpeechRecognitionCtor) : null
}

export function isSpeechRecognitionSupported(
  win: unknown = typeof window !== 'undefined' ? window : undefined
): boolean {
  return getSpeechRecognitionConstructor(win) !== null
}

export function getDefaultRecognitionLang(uiLanguage: string): string {
  if (uiLanguage === 'en-US') return 'en-US'
  if (uiLanguage === 'ja-JP') return 'ja-JP'
  return 'zh-CN'
}

export function createInitialMergeState(): TranscriptMergeState {
  return {
    finals: [],
    interim: '',
    interimStartMs: null,
    nextSeq: 1,
  }
}

export function sanitizeTimestampMs(value: unknown, fallback = 0): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback >= 0 && Number.isFinite(fallback) ? Math.round(fallback) : 0
  }
  return value < 0 ? 0 : Math.round(value)
}

export function normalizeSegmentText(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  return raw.replace(/[\r\n\t]+/g, ' ').replace(/ {2,}/g, ' ').trim()
}

function normalizeForComparison(text: string): string {
  return normalizeSegmentText(text)
    .toLowerCase()
    .replace(/[\s,.!?;:'"()[\]{}，。！？；：、（）「」『』“”‘’]/g, '')
}

function sanitizeConfidence(value: unknown): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined
  if (value < 0) return 0
  if (value > 1) return 1
  return Math.round(value * 1000) / 1000
}

function isCjkLang(lang: string): boolean {
  const lower = (lang || '').toLowerCase()
  return lower.startsWith('zh') || lower.startsWith('ja') || lower.startsWith('ko')
}

function joinAdjacentText(prev: string, next: string): string {
  if (!prev) return next
  if (!next) return prev
  const lastChar = prev[prev.length - 1]
  const firstChar = next[0]
  const prevEndsWithSpace = /\s/.test(lastChar)
  const nextStartsWithSpace = /\s/.test(firstChar)
  if (prevEndsWithSpace || nextStartsWithSpace) {
    return `${prev.trimEnd()} ${next.trimStart()}`
  }
  const prevIsCjk = CJK_CHAR_RE.test(lastChar)
  const nextIsCjk = CJK_CHAR_RE.test(firstChar)
  const nextIsPunct = /^[,.!?;:)，。！？；：、）]/.test(firstChar)
  if (prevIsCjk || nextIsCjk || nextIsPunct) {
    return `${prev}${next}`
  }
  return `${prev} ${next}`
}

/**
 * Validate, clone, sort, and deduplicate final transcript segments.
 * Never mutates the input array or segment objects.
 *
 * Invalid inputs handled safely:
 * - null / undefined / non-object entries
 * - empty or whitespace-only text
 * - segments explicitly marked isFinal: false (separated from final list)
 * - non-finite or negative startMs / endMs
 * - endMs < startMs (clamped so endMs >= startMs)
 * - out-of-order segments (stably sorted by startMs, then endMs)
 */
export function dedupeFinalSegments(
  segments: unknown,
  options: DedupeOptions = {}
): TranscriptSegment[] {
  if (!Array.isArray(segments) || segments.length === 0) return []

  const dedupeWindowMs =
    typeof options.dedupeWindowMs === 'number' && Number.isFinite(options.dedupeWindowMs) && options.dedupeWindowMs >= 0
      ? options.dedupeWindowMs
      : DEFAULT_DEDUPE_WINDOW_MS
  const mergePrefixExpansion = options.mergePrefixExpansion !== false

  const valid: Array<{ seg: TranscriptSegment; origIndex: number }> = []
  for (let i = 0; i < segments.length; i++) {
    const raw = segments[i]
    if (!raw || typeof raw !== 'object') continue
    const item = raw as Partial<TranscriptSegment>
    if (item.isFinal === false) continue

    const text = normalizeSegmentText(item.text)
    if (!text) continue

    const startMs = sanitizeTimestampMs(item.startMs, 0)
    const rawEnd = sanitizeTimestampMs(item.endMs, startMs)
    const endMs = rawEnd < startMs ? startMs : rawEnd
    const lang = typeof item.lang === 'string' && item.lang.trim() ? item.lang.trim() : 'zh-CN'
    const id = typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `seg-${i + 1}`
    const confidence = sanitizeConfidence(item.confidence)

    const clean: TranscriptSegment =
      confidence !== undefined
        ? { id, text, startMs, endMs, lang, isFinal: true, confidence }
        : { id, text, startMs, endMs, lang, isFinal: true }

    valid.push({ seg: clean, origIndex: i })
  }

  valid.sort((a, b) => {
    if (a.seg.startMs !== b.seg.startMs) return a.seg.startMs - b.seg.startMs
    if (a.seg.endMs !== b.seg.endMs) return a.seg.endMs - b.seg.endMs
    return a.origIndex - b.origIndex
  })

  const out: TranscriptSegment[] = []
  for (const { seg } of valid) {
    if (out.length === 0) {
      out.push(seg)
      continue
    }

    const prev = out[out.length - 1]
    const prevKey = normalizeForComparison(prev.text)
    const nextKey = normalizeForComparison(seg.text)
    const withinWindow = seg.startMs <= prev.endMs + dedupeWindowMs

    if (withinWindow && prevKey && nextKey) {
      // Exact duplicate consecutive segment within the dedupe window.
      if (prevKey === nextKey) {
        const mergedEnd = Math.max(prev.endMs, seg.endMs)
        const mergedText = seg.text.length > prev.text.length ? seg.text : prev.text
        const mergedConf =
          seg.confidence !== undefined && prev.confidence !== undefined
            ? Math.max(prev.confidence, seg.confidence)
            : seg.confidence ?? prev.confidence
        out[out.length - 1] =
          mergedConf !== undefined
            ? { ...prev, text: mergedText, endMs: mergedEnd, confidence: mergedConf }
            : { ...prev, text: mergedText, endMs: mergedEnd }
        continue
      }

      // Browser re-emitted an expanded prefix of the previous final segment.
      if (mergePrefixExpansion && nextKey.startsWith(prevKey) && seg.text.length > prev.text.length) {
        const mergedEnd = Math.max(prev.endMs, seg.endMs)
        out[out.length - 1] = {
          ...prev,
          text: seg.text,
          endMs: mergedEnd,
          ...(seg.confidence !== undefined ? { confidence: seg.confidence } : {}),
        }
        continue
      }

      // Incoming shorter segment is already fully contained at the start of prev.
      if (mergePrefixExpansion && prevKey.startsWith(nextKey) && seg.startMs <= prev.endMs) {
        out[out.length - 1] = {
          ...prev,
          endMs: Math.max(prev.endMs, seg.endMs),
        }
        continue
      }
    }

    out.push(seg)
  }

  return out
}

/**
 * Extract structured RawRecognitionResult entries from a Web Speech API event.
 */
export function extractRecognitionResults(
  event: SpeechRecognitionEventLike | null | undefined
): { resultIndex: number; items: RawRecognitionResult[] } {
  if (!event || !event.results || typeof event.results.length !== 'number') {
    return { resultIndex: 0, items: [] }
  }
  const len = Math.max(0, Math.floor(event.results.length))
  const rawIdx = typeof event.resultIndex === 'number' && Number.isFinite(event.resultIndex)
    ? Math.floor(event.resultIndex)
    : 0
  const resultIndex = Math.max(0, Math.min(rawIdx, len))

  const items: RawRecognitionResult[] = []
  for (let i = 0; i < len; i++) {
    const res = event.results[i]
    if (!res || typeof res.length !== 'number' || res.length <= 0) {
      items.push({ text: '', isFinal: Boolean(res?.isFinal) })
      continue
    }
    const alt = res[0]
    items.push({
      text: typeof alt?.transcript === 'string' ? alt.transcript : '',
      isFinal: Boolean(res.isFinal),
      confidence: sanitizeConfidence(alt?.confidence),
    })
  }

  return { resultIndex, items }
}

/**
 * Merge a batch of recognition results into an immutable TranscriptMergeState.
 * Separates final segments from live interim text and deduplicates finals.
 */
export function mergeTranscriptBatch(
  state: TranscriptMergeState | null | undefined,
  results: readonly RawRecognitionResult[],
  resultIndex: number,
  nowMs: number,
  lang: string,
  options: DedupeOptions = {}
): TranscriptMergeState {
  const baseState = state ?? createInitialMergeState()
  const safeNow = sanitizeTimestampMs(nowMs, 0)
  const safeLang = typeof lang === 'string' && lang.trim() ? lang.trim() : 'zh-CN'

  if (!Array.isArray(results) || results.length === 0) {
    return {
      finals: dedupeFinalSegments(baseState.finals, options),
      interim: baseState.interim,
      interimStartMs: baseState.interimStartMs,
      nextSeq: baseState.nextSeq,
    }
  }

  const safeStartIndex =
    typeof resultIndex === 'number' && Number.isFinite(resultIndex)
      ? Math.max(0, Math.min(Math.floor(resultIndex), results.length))
      : 0

  const appendedFinals: TranscriptSegment[] = []
  const interimParts: string[] = []
  let seq = typeof baseState.nextSeq === 'number' && Number.isFinite(baseState.nextSeq) && baseState.nextSeq > 0
    ? Math.floor(baseState.nextSeq)
    : baseState.finals.length + 1
  const prevEndMs =
    baseState.finals.length > 0
      ? sanitizeTimestampMs(baseState.finals[baseState.finals.length - 1].endMs, 0)
      : 0
  let nextInterimStartMs: number | null = baseState.interimStartMs

  for (let i = safeStartIndex; i < results.length; i++) {
    const item = results[i]
    if (!item || typeof item !== 'object') continue
    const text = normalizeSegmentText(item.text)
    if (!text) continue

    if (item.isFinal) {
      const candidateStart =
        nextInterimStartMs !== null ? sanitizeTimestampMs(nextInterimStartMs, prevEndMs) : Math.max(prevEndMs, safeNow)
      const startMs = Math.min(candidateStart, safeNow)
      const endMs = Math.max(startMs, safeNow)
      const confidence = sanitizeConfidence(item.confidence)
      appendedFinals.push(
        confidence !== undefined
          ? { id: `seg-${seq}`, text, startMs, endMs, lang: safeLang, isFinal: true, confidence }
          : { id: `seg-${seq}`, text, startMs, endMs, lang: safeLang, isFinal: true }
      )
      seq += 1
      nextInterimStartMs = null
    } else {
      interimParts.push(text)
      if (nextInterimStartMs === null) {
        nextInterimStartMs = Math.max(prevEndMs, safeNow)
      }
    }
  }

  const mergedFinals =
    appendedFinals.length > 0
      ? dedupeFinalSegments([...baseState.finals, ...appendedFinals], options)
      : dedupeFinalSegments(baseState.finals, options)

  const interim = interimParts.reduce((acc, part) => joinAdjacentText(acc, part), '')

  return {
    finals: mergedFinals,
    interim,
    interimStartMs: interim ? (nextInterimStartMs ?? safeNow) : null,
    nextSeq: seq,
  }
}

/**
 * Commit any lingering interim text as a final segment (e.g. when stopping).
 */
export function commitInterimSegment(
  state: TranscriptMergeState | null | undefined,
  nowMs: number,
  lang: string,
  options: DedupeOptions = {}
): TranscriptMergeState {
  const baseState = state ?? createInitialMergeState()
  const text = normalizeSegmentText(baseState.interim)
  if (!text) {
    return {
      ...baseState,
      finals: dedupeFinalSegments(baseState.finals, options),
      interim: '',
      interimStartMs: null,
    }
  }

  const safeNow = sanitizeTimestampMs(nowMs, 0)
  const startRaw = baseState.interimStartMs !== null ? sanitizeTimestampMs(baseState.interimStartMs, safeNow) : safeNow
  const startMs = Math.min(startRaw, safeNow)
  const endMs = Math.max(startMs, safeNow)
  const seq = typeof baseState.nextSeq === 'number' && Number.isFinite(baseState.nextSeq) && baseState.nextSeq > 0
    ? Math.floor(baseState.nextSeq)
    : baseState.finals.length + 1
  const safeLang = typeof lang === 'string' && lang.trim() ? lang.trim() : 'zh-CN'

  const nextSeg: TranscriptSegment = {
    id: `seg-${seq}`,
    text,
    startMs,
    endMs,
    lang: safeLang,
    isFinal: true,
  }

  return {
    finals: dedupeFinalSegments([...baseState.finals, nextSeg], options),
    interim: '',
    interimStartMs: null,
    nextSeq: seq + 1,
  }
}

/**
 * Pure punctuation & spacing cleanup helper.
 */
export function normalizePunctuation(raw: unknown, options: PunctuationOptions = {}): string {
  let text = normalizeSegmentText(raw)
  if (!text) return ''

  const lang = options.lang ?? 'zh-CN'
  const cjk = isCjkLang(lang)
  const autoCapitalize = options.autoCapitalize ?? !cjk
  const appendEndPunctuation = options.appendEndPunctuation ?? false

  // Remove spaces before punctuation marks.
  text = text.replace(/\s+([,.!?;:，。！？；：、])/g, '$1')

  // Remove spaces after full-width CJK punctuation.
  text = text.replace(/([，。！？；：、])\s+/g, '$1')

  // Collapse duplicate punctuation (while keeping ellipsis "...").
  text = text.replace(/\.{4,}/g, '...')
  text = text.replace(/([,!?;:，。！？；：、])\1+/g, '$1')

  // Ensure a single space after ASCII comma/semicolon/exclamation/question when followed by a letter.
  text = text.replace(/([,;:!?])([A-Za-z])/g, '$1 $2')

  // Ensure a single space after ASCII period when followed by an uppercase letter (avoid breaking 3.14 / foo.bar).
  text = text.replace(/\.([A-Z])/g, '. $1')

  // Trim again after spacing adjustments.
  text = text.trim()
  if (!text) return ''

  if (autoCapitalize && !cjk) {
    text = text.replace(/^([a-z])/, m => m.toUpperCase())
    text = text.replace(/([.!?]\s+)([a-z])/g, (_, prefix: string, ch: string) => `${prefix}${ch.toUpperCase()}`)
  }

  if (appendEndPunctuation && !END_PUNCT_RE.test(text)) {
    const endsWithCjk = CJK_CHAR_RE.test(text[text.length - 1])
    text += cjk || endsWithCjk ? '。' : '.'
  }

  return text
}

/**
 * Group final segments into clean paragraphs based on silence gap duration.
 */
export function formatParagraphs(
  segments: unknown,
  options: ParagraphOptions = {}
): string[] {
  const finals = dedupeFinalSegments(segments)
  if (finals.length === 0) return []

  const paragraphGapMs =
    typeof options.paragraphGapMs === 'number' && Number.isFinite(options.paragraphGapMs) && options.paragraphGapMs >= 0
      ? options.paragraphGapMs
      : DEFAULT_PARAGRAPH_GAP_MS
  const applyPunctuation = options.applyPunctuation !== false
  const appendEndPunctuation = options.appendEndPunctuation ?? false

  const groups: TranscriptSegment[][] = []
  let current: TranscriptSegment[] = []

  for (const seg of finals) {
    if (current.length === 0) {
      current.push(seg)
      continue
    }
    const prev = current[current.length - 1]
    const gap = seg.startMs - prev.endMs
    if (gap >= paragraphGapMs) {
      groups.push(current)
      current = [seg]
    } else {
      current.push(seg)
    }
  }
  if (current.length > 0) {
    groups.push(current)
  }

  return groups
    .map(group => {
      const lang = options.lang ?? group[0].lang
      const combined = group.reduce((acc, seg) => joinAdjacentText(acc, seg.text), '')
      if (!applyPunctuation) return combined.trim()
      return normalizePunctuation(combined, { lang, appendEndPunctuation })
    })
    .filter(p => p.length > 0)
}

/**
 * Format duration in milliseconds as MM:SS (or HH:MM:SS when >= 1 hour).
 */
export function formatDuration(ms: unknown): string {
  const safeMs = sanitizeTimestampMs(ms, 0)
  const totalSeconds = Math.floor(safeMs / 1000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  const pad2 = (n: number) => String(n).padStart(2, '0')
  if (hours > 0) {
    return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`
  }
  return `${pad2(minutes)}:${pad2(seconds)}`
}

/**
 * Format milliseconds into exact SRT timestamp format: HH:MM:SS,mmm
 * Handles negative and non-finite inputs safely and avoids 1000ms rollover bugs.
 */
export function formatSrtTimestamp(ms: unknown): string {
  const totalMs = sanitizeTimestampMs(ms, 0)
  const hours = Math.floor(totalMs / 3_600_000)
  const remAfterHours = totalMs % 3_600_000
  const minutes = Math.floor(remAfterHours / 60_000)
  const remAfterMinutes = remAfterHours % 60_000
  const seconds = Math.floor(remAfterMinutes / 1000)
  const millis = remAfterMinutes % 1000
  const pad2 = (n: number) => String(n).padStart(2, '0')
  const pad3 = (n: number) => String(n).padStart(3, '0')
  return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)},${pad3(millis)}`
}

/**
 * Count mixed CJK characters and Latin/numeric words in text.
 */
export function countWords(raw: unknown): number {
  const text = normalizeSegmentText(raw)
  if (!text) return 0
  const cjkMatches = text.match(CJK_GLOBAL_RE)
  const cjkCount = cjkMatches ? cjkMatches.length : 0
  const withoutCjk = text.replace(CJK_GLOBAL_RE, ' ')
  const latinMatches = withoutCjk.match(LATIN_WORD_RE)
  const latinCount = latinMatches ? latinMatches.length : 0
  return cjkCount + latinCount
}

/**
 * Compute character, word, segment, and duration statistics.
 */
export function computeTranscriptStats(
  segments: unknown,
  interimText: unknown = ''
): TranscriptStats {
  const finals = dedupeFinalSegments(segments)
  const interim = normalizeSegmentText(interimText)
  const combinedFinal = finals.reduce((acc, s) => joinAdjacentText(acc, s.text), '')
  const combinedAll = interim ? joinAdjacentText(combinedFinal, interim) : combinedFinal

  let minStart = Infinity
  let maxEnd = 0
  for (const s of finals) {
    if (s.startMs < minStart) minStart = s.startMs
    if (s.endMs > maxEnd) maxEnd = s.endMs
  }
  const durationMs = finals.length > 0 && Number.isFinite(minStart) ? Math.max(0, maxEnd - minStart) : 0

  return {
    chars: Array.from(combinedAll).length,
    charsNoSpaces: Array.from(combinedAll.replace(/\s+/g, '')).length,
    words: countWords(combinedAll),
    segments: finals.length,
    durationMs,
    durationFormatted: formatDuration(durationMs),
    interimChars: Array.from(interim).length,
  }
}

/**
 * Generate plain-text (.txt) transcript output.
 */
export function generateTxtExport(
  segments: unknown,
  options: TxtExportOptions = {}
): string {
  const finals = dedupeFinalSegments(segments)
  const interim = normalizeSegmentText(options.interimText)
  const includeTimestamps = options.includeTimestamps === true
  const applyPunctuation = options.applyPunctuation !== false
  const appendEndPunctuation = options.appendEndPunctuation ?? false

  if (includeTimestamps) {
    const lines = finals.map(seg => {
      const lang = options.lang ?? seg.lang
      const body = applyPunctuation
        ? normalizePunctuation(seg.text, { lang, appendEndPunctuation })
        : seg.text
      return `[${formatDuration(seg.startMs)} - ${formatDuration(seg.endMs)}] ${body}`
    })
    if (interim) {
      lines.push(`[...] ${interim}`)
    }
    return lines.join('\n')
  }

  const paragraphs = formatParagraphs(finals, {
    lang: options.lang,
    paragraphGapMs: options.paragraphGapMs,
    applyPunctuation,
    appendEndPunctuation,
  })
  if (interim) {
    paragraphs.push(interim)
  }
  return paragraphs.join('\n\n')
}

/**
 * Generate valid SubRip (.srt) subtitle content from final transcript segments.
 * Invalid/empty/interim entries are skipped; timestamps are clamped and ordered;
 * each cue is guaranteed to satisfy endMs >= startMs + minDurationMs.
 */
export function generateSrtExport(
  segments: unknown,
  options: SrtExportOptions = {}
): string {
  const finals = dedupeFinalSegments(segments)
  if (finals.length === 0) return ''

  const applyPunctuation = options.applyPunctuation !== false
  const appendEndPunctuation = options.appendEndPunctuation ?? false
  const minDurationMs =
    typeof options.minDurationMs === 'number' && Number.isFinite(options.minDurationMs) && options.minDurationMs > 0
      ? Math.round(options.minDurationMs)
      : DEFAULT_SRT_MIN_DURATION_MS

  const blocks: string[] = []
  for (let i = 0; i < finals.length; i++) {
    const seg = finals[i]
    const lang = options.lang ?? seg.lang
    const body = applyPunctuation
      ? normalizePunctuation(seg.text, { lang, appendEndPunctuation })
      : seg.text
    if (!body) continue

    const startMs = sanitizeTimestampMs(seg.startMs, 0)
    const rawEnd = sanitizeTimestampMs(seg.endMs, startMs + minDurationMs)
    const endMs = rawEnd >= startMs + minDurationMs ? rawEnd : startMs + minDurationMs

    blocks.push(
      `${blocks.length + 1}\n${formatSrtTimestamp(startMs)} --> ${formatSrtTimestamp(endMs)}\n${body}`
    )
  }

  return blocks.join('\n\n')
}

/**
 * Build a deterministic, filesystem-safe export filename.
 */
export function buildExportFilename(ext: 'txt' | 'srt', date: Date = new Date()): string {
  const d = date instanceof Date && Number.isFinite(date.getTime()) ? date : new Date(0)
  const pad2 = (n: number) => String(n).padStart(2, '0')
  const stamp = `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}-${pad2(d.getHours())}${pad2(d.getMinutes())}${pad2(d.getSeconds())}`
  return `speech-transcript-${stamp}.${ext}`
}
