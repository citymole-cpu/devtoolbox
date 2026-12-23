export const MIN_MEMBERS = 2
export const MAX_MEMBERS = 1000
export const MIN_GROUPS = 2
export const MAX_GROUPS = 100
export const MIN_GROUP_SIZE = 2
export const MAX_GROUP_SIZE = 500

export type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'

export type SplitMode = 'by_groups' | 'by_size'

export type RemainderStrategy = 'spread' | 'merge'

export type TeamNameStyle = 'number' | 'letter'

export type CopyFormat = 'multiline' | 'compact'

export type TeamErrorCode =
  | 'empty'
  | 'too_few_members'
  | 'too_many_members'
  | 'invalid_group_count'
  | 'not_enough_for_groups'
  | 'invalid_group_size'
  | 'not_enough_for_size'

export interface ParseMembersConfig {
  deduplicate?: boolean
  minMembers?: number
  maxMembers?: number
}

export interface ParseMembersResult {
  ok: boolean
  members: string[]
  rawCount: number
  removedEmpty: number
  removedDuplicates: number
  duplicateItems: string[]
  minMembers: number
  maxMembers: number
  error: TeamErrorCode | null
}

export interface GenerateTeamsOptions {
  mode: SplitMode
  /** Target number of teams when mode === 'by_groups'. */
  groupCount?: number
  /** Target members per team when mode === 'by_size'. */
  groupSize?: number
  /** Remainder handling when mode === 'by_size'. Default 'spread' (ceil groups, max size <= groupSize). */
  remainderStrategy?: RemainderStrategy
  /** Team naming style. Default 'number'. */
  nameStyle?: TeamNameStyle
  /** Optional custom team name prefix. */
  namePrefix?: string
  /** Locale used for default team names. */
  locale?: SupportedLocale
  /** Optional deterministic RNG returning values in [0, 1). Defaults to Web Crypto API. */
  rng?: () => number
}

export interface GeneratedTeam {
  index: number
  name: string
  members: string[]
  color: string
}

export interface GenerateTeamsResult {
  ok: boolean
  error: TeamErrorCode | null
  mode: SplitMode
  remainderStrategy: RemainderStrategy
  teams: GeneratedTeam[]
  totalMembers: number
  teamCount: number
  minSize: number
  maxSize: number
  sizeDiff: number
  remainderCount: number
}

export interface TeamPreset {
  id: string
  label: Record<SupportedLocale, string>
  defaultGroups: number
  members: Record<SupportedLocale, string[]>
}

export const TEAM_COLORS: readonly string[] = [
  '#2563eb', // blue-600
  '#059669', // emerald-600
  '#7c3aed', // violet-600
  '#d97706', // amber-600
  '#e11d48', // rose-600
  '#0891b2', // cyan-600
  '#ea580c', // orange-600
  '#4f46e5', // indigo-600
  '#0d9488', // teal-600
  '#db2777', // pink-600
  '#65a30d', // lime-600
  '#c026d3', // fuchsia-600
]

export const TEAM_PRESETS: readonly TeamPreset[] = [
  {
    id: 'workshop',
    label: {
      'zh-CN': '团队破冰（12人）',
      'en-US': 'Workshop (12)',
      'ja-JP': 'ワークショップ（12名）',
    },
    defaultGroups: 3,
    members: {
      'zh-CN': ['林晨', '陈思', '王宇', '张悦', '李明', '赵欣', '周凯', '吴桐', '郑浩', '孙琳', '徐航', '马婧'],
      'en-US': ['Alice', 'Bob', 'Carol', 'David', 'Eve', 'Frank', 'Grace', 'Henry', 'Ivy', 'Jack', 'Kate', 'Leo'],
      'ja-JP': ['佐藤', '鈴木', '高橋', '田中', '伊藤', '渡辺', '山本', '中村', '小林', '加藤', '吉田', '山田'],
    },
  },
  {
    id: 'basketball',
    label: {
      'zh-CN': '球赛分队（10人）',
      'en-US': 'Pickup Game (10)',
      'ja-JP': '試合チーム（10名）',
    },
    defaultGroups: 2,
    members: {
      'zh-CN': ['阿杰', '大伟', '小乐', '老陈', '凯文', '浩然', '小鹏', '志明', '子轩', '阿坤'],
      'en-US': ['Alex', 'Ben', 'Chris', 'Dan', 'Eli', 'Finn', 'Gabe', 'Hugo', 'Ian', 'Jay'],
      'ja-JP': ['ユウタ', 'ケンジ', 'ショウタ', 'ハルト', 'リク', 'ソウタ', 'カイト', 'レン', 'タクミ', 'ダイキ'],
    },
  },
  {
    id: 'classroom',
    label: {
      'zh-CN': '课堂小组（14人）',
      'en-US': 'Study Group (14)',
      'ja-JP': '授業グループ（14名）',
    },
    defaultGroups: 4,
    members: {
      'zh-CN': ['安琪', '博远', '思齐', '嘉禾', '景行', '可馨', '明轩', '诺一', '清妍', '若水', '书恒', '天佑', '语桐', '致远'],
      'en-US': ['Maya', 'Noah', 'Olivia', 'Paul', 'Quinn', 'Ruby', 'Sam', 'Tara', 'Uma', 'Victor', 'Wendy', 'Xavier', 'Yara', 'Zane'],
      'ja-JP': ['葵', '陽翔', '結衣', '蓮', 'さくら', '湊', '凛', '樹', '芽依', '悠真', '紬', '颯太', '花音', '大和'],
    },
  },
]

const DEFAULT_PREFIX: Record<SupportedLocale, string> = {
  'zh-CN': '组',
  'en-US': 'Team',
  'ja-JP': 'チーム',
}

/**
 * Cryptographically strong RNG returning numbers in [0, 1).
 * Falls back to Math.random only when Web Crypto is unavailable.
 */
export function createCryptoRng(): () => number {
  const cryptoObj = globalThis.crypto
  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    const buffer = new Uint32Array(1)
    return () => {
      cryptoObj.getRandomValues(buffer)
      return buffer[0] / 0x100000000
    }
  }
  return () => Math.random()
}

function clampRngValue(value: number): number {
  if (!Number.isFinite(value)) return 0
  if (value <= 0) return 0
  if (value >= 1) return 1 - Number.EPSILON
  return value
}

/**
 * Parse raw member input separated by newlines, commas (EN/ZH), semicolons (EN/ZH), or tabs.
 * Preserves spaces inside names (e.g., "Alice Smith").
 */
export function parseMemberList(
  rawText: string,
  config: ParseMembersConfig = {}
): ParseMembersResult {
  const deduplicate = config.deduplicate ?? true
  const minMembers = config.minMembers ?? MIN_MEMBERS
  const maxMembers = config.maxMembers ?? MAX_MEMBERS

  const tokens = rawText.split(/[\r\n,，;；\t]+/)
  const seen = new Set<string>()
  const duplicateSet = new Set<string>()
  const members: string[] = []
  let rawCount = 0
  let removedEmpty = 0
  let removedDuplicates = 0

  for (const token of tokens) {
    const trimmed = token.trim()
    if (!trimmed) {
      if (rawText.trim().length > 0) {
        removedEmpty += 1
      }
      continue
    }
    rawCount += 1
    if (deduplicate) {
      if (seen.has(trimmed)) {
        removedDuplicates += 1
        duplicateSet.add(trimmed)
        continue
      }
      seen.add(trimmed)
    }
    members.push(trimmed)
  }

  let error: TeamErrorCode | null = null
  if (members.length === 0) {
    error = 'empty'
  } else if (members.length < minMembers) {
    error = 'too_few_members'
  } else if (members.length > maxMembers) {
    error = 'too_many_members'
  }

  return {
    ok: error === null,
    members,
    rawCount,
    removedEmpty,
    removedDuplicates,
    duplicateItems: Array.from(duplicateSet),
    minMembers,
    maxMembers,
    error,
  }
}

/**
 * Unbiased Fisher-Yates shuffle returning a new array without mutating the input.
 */
export function fisherYatesShuffle<T>(
  items: readonly T[],
  rng: () => number = createCryptoRng()
): T[] {
  const copy = items.slice()
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const r = clampRngValue(rng())
    const j = Math.floor(r * (i + 1))
    const tmp = copy[i]
    copy[i] = copy[j]
    copy[j] = tmp
  }
  return copy
}

/**
 * Convert 0-based index to Excel-style uppercase letters: 0 -> A, 25 -> Z, 26 -> AA.
 */
export function indexToLetters(index: number): string {
  let n = Math.max(0, Math.floor(index))
  let out = ''
  while (n >= 0) {
    out = String.fromCharCode(65 + (n % 26)) + out
    n = Math.floor(n / 26) - 1
  }
  return out
}

/**
 * Build a localized or custom-prefixed team name.
 */
export function formatTeamName(
  index: number,
  style: TeamNameStyle = 'number',
  locale: SupportedLocale = 'zh-CN',
  customPrefix?: string
): string {
  const label = style === 'letter' ? indexToLetters(index) : String(index + 1)
  const prefix = customPrefix?.trim()
  if (prefix) {
    return `${prefix} ${label}`
  }
  if (locale === 'zh-CN') {
    return style === 'letter' ? `${label} 组` : `第 ${label} 组`
  }
  return `${DEFAULT_PREFIX[locale]} ${label}`
}

function makeErrorResult(
  error: TeamErrorCode,
  mode: SplitMode,
  remainderStrategy: RemainderStrategy,
  totalMembers: number
): GenerateTeamsResult {
  return {
    ok: false,
    error,
    mode,
    remainderStrategy,
    teams: [],
    totalMembers,
    teamCount: 0,
    minSize: 0,
    maxSize: 0,
    sizeDiff: 0,
    remainderCount: 0,
  }
}

/**
 * Split members randomly into balanced teams (max size difference <= 1).
 * Supports two modes:
 * - by_groups: fixed number of teams, distributed round-robin.
 * - by_size: target members per team, remainder either spread across ceil(n/s) teams
 *   (no team exceeds groupSize) or merged into floor(n/s) teams (fewer teams, >= groupSize).
 */
export function generateTeams(
  members: readonly string[],
  options: GenerateTeamsOptions
): GenerateTeamsResult {
  const mode = options.mode
  const remainderStrategy: RemainderStrategy = options.remainderStrategy ?? 'spread'
  const nameStyle: TeamNameStyle = options.nameStyle ?? 'number'
  const locale: SupportedLocale = options.locale ?? 'zh-CN'
  const rng = options.rng ?? createCryptoRng()
  const total = members.length

  if (total === 0) {
    return makeErrorResult('empty', mode, remainderStrategy, total)
  }
  if (total < MIN_MEMBERS) {
    return makeErrorResult('too_few_members', mode, remainderStrategy, total)
  }
  if (total > MAX_MEMBERS) {
    return makeErrorResult('too_many_members', mode, remainderStrategy, total)
  }

  let teamCount = 0

  if (mode === 'by_groups') {
    const rawCount = options.groupCount
    if (
      rawCount === undefined ||
      !Number.isInteger(rawCount) ||
      rawCount < MIN_GROUPS ||
      rawCount > MAX_GROUPS
    ) {
      return makeErrorResult('invalid_group_count', mode, remainderStrategy, total)
    }
    if (total < rawCount) {
      return makeErrorResult('not_enough_for_groups', mode, remainderStrategy, total)
    }
    teamCount = rawCount
  } else {
    const rawSize = options.groupSize
    if (
      rawSize === undefined ||
      !Number.isInteger(rawSize) ||
      rawSize < MIN_GROUP_SIZE ||
      rawSize > MAX_GROUP_SIZE
    ) {
      return makeErrorResult('invalid_group_size', mode, remainderStrategy, total)
    }
    if (total < rawSize) {
      return makeErrorResult('not_enough_for_size', mode, remainderStrategy, total)
    }
    teamCount =
      remainderStrategy === 'merge'
        ? Math.max(1, Math.floor(total / rawSize))
        : Math.ceil(total / rawSize)
  }

  const shuffled = fisherYatesShuffle(members, rng)
  const buckets: string[][] = Array.from({ length: teamCount }, () => [])

  // Round-robin guarantees every team has floor(n / k) or ceil(n / k) members (diff <= 1).
  for (let i = 0; i < shuffled.length; i += 1) {
    buckets[i % teamCount].push(shuffled[i])
  }

  const teams: GeneratedTeam[] = buckets.map((teamMembers, index) => ({
    index,
    name: formatTeamName(index, nameStyle, locale, options.namePrefix),
    members: teamMembers,
    color: TEAM_COLORS[index % TEAM_COLORS.length],
  }))

  const sizes = teams.map(t => t.members.length)
  const minSize = Math.min(...sizes)
  const maxSize = Math.max(...sizes)
  const remainderCount = total % teamCount

  return {
    ok: true,
    error: null,
    mode,
    remainderStrategy,
    teams,
    totalMembers: total,
    teamCount,
    minSize,
    maxSize,
    sizeDiff: maxSize - minSize,
    remainderCount,
  }
}

/**
 * Format generated teams into copyable plain text.
 */
export function formatTeamsForCopy(
  teams: readonly GeneratedTeam[],
  options: {
    format?: CopyFormat
    locale?: SupportedLocale
    includeCount?: boolean
  } = {}
): string {
  if (teams.length === 0) return ''
  const format = options.format ?? 'multiline'
  const locale = options.locale ?? 'zh-CN'
  const includeCount = options.includeCount ?? true

  const listSeparator = locale === 'en-US' ? ', ' : '、'
  const countText = (n: number) => {
    if (locale === 'zh-CN') return `（${n} 人）`
    if (locale === 'ja-JP') return `（${n} 名）`
    return ` (${n})`
  }

  if (format === 'compact') {
    const colon = locale === 'en-US' ? ': ' : '：'
    return teams
      .map(team => {
        const header = includeCount ? `${team.name}${countText(team.members.length)}` : team.name
        return `${header}${colon}${team.members.join(listSeparator)}`
      })
      .join('\n')
  }

  return teams
    .map(team => {
      const header = includeCount ? `${team.name}${countText(team.members.length)}` : team.name
      return `${header}\n${team.members.join('\n')}`
    })
    .join('\n\n')
}
