export const MIN_PARTICIPANTS = 3
export const MAX_PARTICIPANTS = 200
export const MAX_EXCLUSIONS = 500
export const DEFAULT_MAX_ATTEMPTS = 200
export const MIN_MAX_ATTEMPTS = 1
export const MAX_MAX_ATTEMPTS = 5000

export type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'

export type CopyFormat = 'reveal' | 'all'

export type SecretSantaErrorCode =
  | 'empty'
  | 'too_few_participants'
  | 'too_many_participants'
  | 'invalid_max_attempts'
  | 'too_many_exclusions'
  | 'no_solution'
  | 'max_attempts_exceeded'

export interface ParseParticipantsConfig {
  deduplicate?: boolean
  minParticipants?: number
  maxParticipants?: number
}

export interface ParseParticipantsResult {
  ok: boolean
  participants: string[]
  rawCount: number
  removedEmpty: number
  removedDuplicates: number
  duplicateItems: string[]
  minParticipants: number
  maxParticipants: number
  error: SecretSantaErrorCode | null
}

export interface ExclusionRule {
  id?: string
  giver: string
  receiver: string
  mutual?: boolean
}

export interface NormalizedEdge {
  giverIndex: number
  receiverIndex: number
  giver: string
  receiver: string
}

export interface IgnoredExclusion {
  rule: ExclusionRule
  reason: 'empty' | 'self' | 'unknown_participant' | 'duplicate'
}

export interface NormalizedExclusionsResult {
  activeEdges: NormalizedEdge[]
  forbiddenSet: Set<string>
  ignored: IgnoredExclusion[]
  tooManyExclusions: boolean
}

export interface SecretSantaPair {
  giver: string
  receiver: string
}

export interface GenerateOptions {
  exclusions?: readonly ExclusionRule[]
  maxAttempts?: number
  /** When random shuffles hit maxAttempts, fall back to randomized Kuhn's bipartite matching (which also proves unsolvability). Default true. */
  allowMatchingFallback?: boolean
  /** Optional deterministic RNG returning values in [0, 1). Defaults to Web Crypto API. */
  rng?: () => number
}

export interface SecretSantaResult {
  ok: boolean
  error: SecretSantaErrorCode | null
  pairs: SecretSantaPair[]
  participants: string[]
  activeExclusionCount: number
  ignoredExclusionCount: number
  attempts: number
  maxAttempts: number
  method: 'shuffle' | 'matching' | null
}

export interface SecretSantaPreset {
  id: string
  label: Record<SupportedLocale, string>
  eventTitle: Record<SupportedLocale, string>
  participants: Record<SupportedLocale, string[]>
  /** Index-based exclusions referencing participants array so all locales stay aligned. */
  exclusionPairs: ReadonlyArray<{ giverIdx: number; receiverIdx: number; mutual?: boolean }>
}

export const SECRET_SANTA_PRESETS: readonly SecretSantaPreset[] = [
  {
    id: 'office',
    label: {
      'zh-CN': '办公室交换（6人）',
      'en-US': 'Office Exchange (6)',
      'ja-JP': 'オフィス交換（6名）',
    },
    eventTitle: {
      'zh-CN': '圣诞礼物交换（预算 ¥100）',
      'en-US': 'Office Secret Santa ($25 limit)',
      'ja-JP': 'クリスマスプレゼント交換（予算 ¥2,000）',
    },
    participants: {
      'zh-CN': ['林晨', '陈思', '王宇', '张悦', '李明', '赵欣'],
      'en-US': ['Alice', 'Bob', 'Carol', 'David', 'Eve', 'Frank'],
      'ja-JP': ['佐藤', '鈴木', '高橋', '田中', '伊藤', '渡辺'],
    },
    exclusionPairs: [
      { giverIdx: 0, receiverIdx: 1, mutual: true },
      { giverIdx: 2, receiverIdx: 3, mutual: false },
    ],
  },
  {
    id: 'family',
    label: {
      'zh-CN': '家庭聚会（5人）',
      'en-US': 'Family Gathering (5)',
      'ja-JP': '家族の集まり（5名）',
    },
    eventTitle: {
      'zh-CN': '家庭新年礼物抽签',
      'en-US': 'Family Gift Exchange',
      'ja-JP': '家族プレゼント交換',
    },
    participants: {
      'zh-CN': ['爸爸', '妈妈', '姐姐', '弟弟', '外婆'],
      'en-US': ['Mom', 'Dad', 'Maya', 'Leo', 'Grandma'],
      'ja-JP': ['お父さん', 'お母さん', 'お姉ちゃん', '弟', 'おばあちゃん'],
    },
    exclusionPairs: [{ giverIdx: 0, receiverIdx: 1, mutual: true }],
  },
  {
    id: 'friends',
    label: {
      'zh-CN': '朋友派对（8人）',
      'en-US': 'Friends Party (8)',
      'ja-JP': '友人パーティー（8名）',
    },
    eventTitle: {
      'zh-CN': '周末派对秘密圣诞老人',
      'en-US': 'Weekend Party Secret Santa',
      'ja-JP': '週末パーティー シークレットサンタ',
    },
    participants: {
      'zh-CN': ['周凯', '吴桐', '郑浩', '孙琳', '徐航', '马婧', '韩磊', '宋薇'],
      'en-US': ['Grace', 'Henry', 'Ivy', 'Jack', 'Kate', 'Liam', 'Nora', 'Owen'],
      'ja-JP': ['山本', '中村', '小林', '加藤', '吉田', '山田', '佐々木', '山口'],
    },
    exclusionPairs: [
      { giverIdx: 0, receiverIdx: 1, mutual: true },
      { giverIdx: 4, receiverIdx: 5, mutual: true },
    ],
  },
]

function edgeKey(giverIndex: number, receiverIndex: number): string {
  return `${giverIndex}->${receiverIndex}`
}

function normalizeKey(name: string): string {
  return name.trim().toLowerCase()
}

/**
 * Returns a uniformly distributed floating point number in [0, 1).
 * Uses Web Crypto API when available, falling back to Math.random only in restricted environments.
 */
export function cryptoRandom(): number {
  const g = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined
  if (g && typeof g.getRandomValues === 'function') {
    const buf = new Uint32Array(1)
    g.getRandomValues(buf)
    return buf[0] / 0x100000000
  }
  return Math.random()
}

function randomInt(maxExclusive: number, rng: () => number): number {
  const raw = rng()
  const clamped = Number.isFinite(raw) ? Math.min(Math.max(raw, 0), 0.9999999999999999) : 0
  return Math.floor(clamped * maxExclusive)
}

function shuffleInPlace<T>(items: T[], rng: () => number): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = randomInt(i + 1, rng)
    const tmp = items[i]
    items[i] = items[j]
    items[j] = tmp
  }
  return items
}

/**
 * Parse a participant list separated by newlines, ASCII/full-width commas,
 * ASCII/full-width semicolons, or tabs.
 */
export function parseParticipants(
  raw: string,
  config: ParseParticipantsConfig = {}
): ParseParticipantsResult {
  const deduplicate = config.deduplicate ?? true
  const minParticipants = config.minParticipants ?? MIN_PARTICIPANTS
  const maxParticipants = config.maxParticipants ?? MAX_PARTICIPANTS

  if (!raw || !raw.trim()) {
    return {
      ok: false,
      participants: [],
      rawCount: 0,
      removedEmpty: 0,
      removedDuplicates: 0,
      duplicateItems: [],
      minParticipants,
      maxParticipants,
      error: 'empty',
    }
  }

  const parts = raw.replace(/\r\n?/g, '\n').split(/[\n,，;；\t]/)
  const rawCount = parts.length
  const trimmed: string[] = []
  let removedEmpty = 0

  for (const part of parts) {
    const item = part.trim()
    if (!item) {
      removedEmpty++
    } else {
      trimmed.push(item)
    }
  }

  if (trimmed.length === 0) {
    return {
      ok: false,
      participants: [],
      rawCount: 0,
      removedEmpty,
      removedDuplicates: 0,
      duplicateItems: [],
      minParticipants,
      maxParticipants,
      error: 'empty',
    }
  }

  const seen = new Set<string>()
  const dupSet = new Set<string>()
  const duplicateItems: string[] = []
  const participants: string[] = []
  let removedDuplicates = 0

  for (const item of trimmed) {
    const key = normalizeKey(item)
    if (seen.has(key)) {
      if (!dupSet.has(key)) {
        dupSet.add(key)
        duplicateItems.push(item)
      }
      if (deduplicate) {
        removedDuplicates++
        continue
      }
    } else {
      seen.add(key)
    }
    participants.push(item)
  }

  let error: SecretSantaErrorCode | null = null
  if (participants.length < minParticipants) {
    error = 'too_few_participants'
  } else if (participants.length > maxParticipants) {
    error = 'too_many_participants'
  }

  return {
    ok: error === null,
    participants,
    rawCount,
    removedEmpty,
    removedDuplicates,
    duplicateItems,
    minParticipants,
    maxParticipants,
    error,
  }
}

/**
 * Normalize exclusion rules against the parsed participant list.
 * Expands mutual exclusions into two directed edges and deduplicates them.
 */
export function normalizeExclusions(
  participants: readonly string[],
  exclusions: readonly ExclusionRule[] = []
): NormalizedExclusionsResult {
  const indexByName = new Map<string, number>()
  participants.forEach((name, idx) => {
    const key = normalizeKey(name)
    if (!indexByName.has(key)) {
      indexByName.set(key, idx)
    }
  })

  const forbiddenSet = new Set<string>()
  const activeEdges: NormalizedEdge[] = []
  const ignored: IgnoredExclusion[] = []
  const tooManyExclusions = exclusions.length > MAX_EXCLUSIONS

  for (const rule of exclusions) {
    const giverTrim = (rule.giver ?? '').trim()
    const receiverTrim = (rule.receiver ?? '').trim()
    if (!giverTrim || !receiverTrim) {
      ignored.push({ rule, reason: 'empty' })
      continue
    }

    const giverKey = normalizeKey(giverTrim)
    const receiverKey = normalizeKey(receiverTrim)
    if (giverKey === receiverKey) {
      ignored.push({ rule, reason: 'self' })
      continue
    }

    const giverIndex = indexByName.get(giverKey)
    const receiverIndex = indexByName.get(receiverKey)
    if (giverIndex === undefined || receiverIndex === undefined) {
      ignored.push({ rule, reason: 'unknown_participant' })
      continue
    }

    const forward = edgeKey(giverIndex, receiverIndex)
    let addedAny = false
    if (!forbiddenSet.has(forward)) {
      forbiddenSet.add(forward)
      activeEdges.push({
        giverIndex,
        receiverIndex,
        giver: participants[giverIndex],
        receiver: participants[receiverIndex],
      })
      addedAny = true
    }

    if (rule.mutual) {
      const backward = edgeKey(receiverIndex, giverIndex)
      if (!forbiddenSet.has(backward)) {
        forbiddenSet.add(backward)
        activeEdges.push({
          giverIndex: receiverIndex,
          receiverIndex: giverIndex,
          giver: participants[receiverIndex],
          receiver: participants[giverIndex],
        })
        addedAny = true
      }
    }

    if (!addedAny) {
      ignored.push({ rule, reason: 'duplicate' })
    }
  }

  return { activeEdges, forbiddenSet, ignored, tooManyExclusions }
}

/**
 * Verify that an assignment is a valid derangement respecting all exclusion rules.
 */
export function isValidAssignment(
  participants: readonly string[],
  pairs: readonly SecretSantaPair[],
  exclusions: readonly ExclusionRule[] = []
): boolean {
  const n = participants.length
  if (pairs.length !== n || n < 2) return false

  const indexByName = new Map<string, number>()
  for (let i = 0; i < n; i++) {
    const key = normalizeKey(participants[i])
    if (indexByName.has(key)) return false
    indexByName.set(key, i)
  }

  const { forbiddenSet } = normalizeExclusions(participants, exclusions)
  const giversSeen = new Set<number>()
  const receiversSeen = new Set<number>()

  for (const pair of pairs) {
    const gi = indexByName.get(normalizeKey(pair.giver))
    const ri = indexByName.get(normalizeKey(pair.receiver))
    if (gi === undefined || ri === undefined) return false
    if (gi === ri) return false
    if (giversSeen.has(gi) || receiversSeen.has(ri)) return false
    if (forbiddenSet.has(edgeKey(gi, ri))) return false
    giversSeen.add(gi)
    receiversSeen.add(ri)
  }

  return giversSeen.size === n && receiversSeen.size === n
}

/**
 * Randomized Kuhn's bipartite matching algorithm.
 * Returns a permutation receiverIndex[giverIndex] if a valid constrained derangement exists,
 * or null if mathematically proven unsolvable (Hall's marriage theorem).
 */
function findMatchingWithRng(allowed: number[][], n: number, rng: () => number): number[] | null {
  const matchReceiver = new Array<number>(n).fill(-1)
  const giverOrder = Array.from({ length: n }, (_, i) => i)
  shuffleInPlace(giverOrder, rng)

  const shuffledAdj = allowed.map(neighbors => shuffleInPlace([...neighbors], rng))

  function tryAugment(giver: number, visited: Uint8Array): boolean {
    const neighbors = shuffledAdj[giver]
    for (let k = 0; k < neighbors.length; k++) {
      const receiver = neighbors[k]
      if (visited[receiver]) continue
      visited[receiver] = 1
      if (matchReceiver[receiver] === -1 || tryAugment(matchReceiver[receiver], visited)) {
        matchReceiver[receiver] = giver
        return true
      }
    }
    return false
  }

  for (const giver of giverOrder) {
    const visited = new Uint8Array(n)
    if (!tryAugment(giver, visited)) {
      return null
    }
  }

  const assignment = new Array<number>(n).fill(-1)
  for (let receiver = 0; receiver < n; receiver++) {
    assignment[matchReceiver[receiver]] = receiver
  }
  return assignment
}

/**
 * Generate a valid constrained derangement directly from a deduplicated participant array.
 */
export function generateDerangement(
  participants: readonly string[],
  options: GenerateOptions = {}
): SecretSantaResult {
  const rng = options.rng ?? cryptoRandom
  const maxAttempts = options.maxAttempts ?? DEFAULT_MAX_ATTEMPTS
  const allowMatchingFallback = options.allowMatchingFallback ?? true
  const rawExclusions = options.exclusions ?? []

  if (!Number.isInteger(maxAttempts) || maxAttempts < MIN_MAX_ATTEMPTS || maxAttempts > MAX_MAX_ATTEMPTS) {
    return {
      ok: false,
      error: 'invalid_max_attempts',
      pairs: [],
      participants: [...participants],
      activeExclusionCount: 0,
      ignoredExclusionCount: 0,
      attempts: 0,
      maxAttempts,
      method: null,
    }
  }

  // Ensure uniqueness inside direct calls as well
  const deduped: string[] = []
  const seen = new Set<string>()
  for (const name of participants) {
    const trimmed = name.trim()
    if (!trimmed) continue
    const key = normalizeKey(trimmed)
    if (seen.has(key)) continue
    seen.add(key)
    deduped.push(trimmed)
  }

  const n = deduped.length
  if (n === 0) {
    return {
      ok: false,
      error: 'empty',
      pairs: [],
      participants: [],
      activeExclusionCount: 0,
      ignoredExclusionCount: 0,
      attempts: 0,
      maxAttempts,
      method: null,
    }
  }
  if (n < MIN_PARTICIPANTS) {
    return {
      ok: false,
      error: 'too_few_participants',
      pairs: [],
      participants: deduped,
      activeExclusionCount: 0,
      ignoredExclusionCount: 0,
      attempts: 0,
      maxAttempts,
      method: null,
    }
  }
  if (n > MAX_PARTICIPANTS) {
    return {
      ok: false,
      error: 'too_many_participants',
      pairs: [],
      participants: deduped,
      activeExclusionCount: 0,
      ignoredExclusionCount: 0,
      attempts: 0,
      maxAttempts,
      method: null,
    }
  }

  const norm = normalizeExclusions(deduped, rawExclusions)
  if (norm.tooManyExclusions) {
    return {
      ok: false,
      error: 'too_many_exclusions',
      pairs: [],
      participants: deduped,
      activeExclusionCount: norm.activeEdges.length,
      ignoredExclusionCount: norm.ignored.length,
      attempts: 0,
      maxAttempts,
      method: null,
    }
  }

  // Build allowed bipartite graph (excluding self-draws and active exclusion rules)
  const allowed: number[][] = Array.from({ length: n }, () => [])
  const inDegree = new Array<number>(n).fill(0)

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i === j) continue
      if (norm.forbiddenSet.has(edgeKey(i, j))) continue
      allowed[i].push(j)
      inDegree[j]++
    }
  }

  // Necessary condition: every giver must have >= 1 allowed receiver and every receiver >= 1 allowed giver
  for (let i = 0; i < n; i++) {
    if (allowed[i].length === 0 || inDegree[i] === 0) {
      return {
        ok: false,
        error: 'no_solution',
        pairs: [],
        participants: deduped,
        activeExclusionCount: norm.activeEdges.length,
        ignoredExclusionCount: norm.ignored.length,
        attempts: 0,
        maxAttempts,
        method: null,
      }
    }
  }

  // 1) Fast exact-uniform rejection sampling using Fisher-Yates shuffle
  const candidates = Array.from({ length: n }, (_, i) => i)
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    shuffleInPlace(candidates, rng)
    let valid = true
    for (let i = 0; i < n; i++) {
      const receiver = candidates[i]
      if (receiver === i || norm.forbiddenSet.has(edgeKey(i, receiver))) {
        valid = false
        break
      }
    }
    if (valid) {
      const pairs: SecretSantaPair[] = candidates.map((receiverIdx, giverIdx) => ({
        giver: deduped[giverIdx],
        receiver: deduped[receiverIdx],
      }))
      return {
        ok: true,
        error: null,
        pairs,
        participants: deduped,
        activeExclusionCount: norm.activeEdges.length,
        ignoredExclusionCount: norm.ignored.length,
        attempts: attempt,
        maxAttempts,
        method: 'shuffle',
      }
    }
  }

  // 2) Fallback: randomized bipartite matching (succeeds on tight graphs, proves impossibility otherwise)
  if (!allowMatchingFallback) {
    return {
      ok: false,
      error: 'max_attempts_exceeded',
      pairs: [],
      participants: deduped,
      activeExclusionCount: norm.activeEdges.length,
      ignoredExclusionCount: norm.ignored.length,
      attempts: maxAttempts,
      maxAttempts,
      method: null,
    }
  }

  const matched = findMatchingWithRng(allowed, n, rng)
  if (!matched) {
    return {
      ok: false,
      error: 'no_solution',
      pairs: [],
      participants: deduped,
      activeExclusionCount: norm.activeEdges.length,
      ignoredExclusionCount: norm.ignored.length,
      attempts: maxAttempts,
      maxAttempts,
      method: null,
    }
  }

  const pairs: SecretSantaPair[] = matched.map((receiverIdx, giverIdx) => ({
    giver: deduped[giverIdx],
    receiver: deduped[receiverIdx],
  }))

  return {
    ok: true,
    error: null,
    pairs,
    participants: deduped,
    activeExclusionCount: norm.activeEdges.length,
    ignoredExclusionCount: norm.ignored.length,
    attempts: maxAttempts,
    maxAttempts,
    method: 'matching',
  }
}

/**
 * Convenience wrapper combining raw list parsing (with auto-deduplication) and derangement generation.
 */
export function generateSecretSanta(
  rawParticipants: string,
  options: GenerateOptions = {}
): SecretSantaResult {
  const parsed = parseParticipants(rawParticipants, { deduplicate: true })
  if (!parsed.ok) {
    return {
      ok: false,
      error: parsed.error,
      pairs: [],
      participants: parsed.participants,
      activeExclusionCount: 0,
      ignoredExclusionCount: 0,
      attempts: 0,
      maxAttempts: options.maxAttempts ?? DEFAULT_MAX_ATTEMPTS,
      method: null,
    }
  }
  return generateDerangement(parsed.participants, options)
}

/**
 * Format a single participant's private reveal message suitable for pasting/sending individually.
 */
export function formatSingleRevealMessage(
  pair: SecretSantaPair,
  locale: SupportedLocale = 'zh-CN',
  eventTitle?: string
): string {
  const title = eventTitle?.trim()
  if (locale === 'en-US') {
    const header = title ? `[${title}] ` : ''
    return `${header}Hi ${pair.giver}, you are Secret Santa for: ${pair.receiver}! (Please keep it a secret.)`
  }
  if (locale === 'ja-JP') {
    const header = title ? `【${title}】` : ''
    return `${header}${pair.giver} さんへ：あなたがプレゼントを贈る相手は「${pair.receiver}」さんです！（当日まで内緒にしてね）`
  }
  const header = title ? `【${title}】` : ''
  return `${header}${pair.giver}，你的秘密圣诞老人送礼对象是：${pair.receiver}（请保密哦）`
}

/**
 * Serialize pairings for clipboard copy:
 * - 'reveal': per-person standalone messages separated by blank lines
 * - 'all': compact "Giver → Receiver" overview list
 */
export function formatPairsForCopy(
  pairs: readonly SecretSantaPair[],
  format: CopyFormat,
  locale: SupportedLocale = 'zh-CN',
  eventTitle?: string
): string {
  if (pairs.length === 0) return ''
  const title = eventTitle?.trim()

  if (format === 'reveal') {
    return pairs.map(pair => formatSingleRevealMessage(pair, locale, title)).join('\n\n')
  }

  const lines = pairs.map(pair => `${pair.giver} → ${pair.receiver}`)
  if (title) {
    return `${title}\n${lines.join('\n')}`
  }
  return lines.join('\n')
}
