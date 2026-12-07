export const FLAG_LIST = ['g', 'i', 'm', 's', 'u', 'y'] as const

export type RegexFlag = (typeof FLAG_LIST)[number]

export type FlagsState = Record<RegexFlag, boolean>

export type RegexPresetId =
  | 'email'
  | 'url'
  | 'mobile'
  | 'date'
  | 'ipv4'
  | 'chinese'
  | 'idCard'

export interface RegexPreset {
  id: RegexPresetId
  pattern: string
  flags: string
  sampleText: string
}

export interface CaptureGroupInfo {
  groupIndex: number
  value: string | undefined
  start: number | null
  end: number | null
}

export interface MatchResult {
  match: string
  index: number
  endIndex: number
  groups: (string | undefined)[]
  captureGroups: CaptureGroupInfo[]
}

export interface HighlightSegment {
  text: string
  isMatch: boolean
  matchIndex?: number
  groupIndex?: number
}

export interface RegexCompileResult {
  valid: boolean
  regex: RegExp | null
  scanRegex: RegExp | null
  error: string
}

export interface RegexEvaluationResult {
  valid: boolean
  error: string
  matches: MatchResult[]
  segments: HighlightSegment[]
  maxGroupCount: number
  usedGroups: number[]
  replaceResult: string
}

type RegExpExecWithIndices = RegExpExecArray & {
  indices?: Array<[number, number] | undefined>
}

const MAX_MATCHES = 5000

export const REGEX_PRESETS: readonly RegexPreset[] = [
  {
    id: 'email',
    pattern: '^[\\w.-]+@[\\w.-]+\\.\\w+$',
    flags: 'gm',
    sampleText:
      'alice@example.com\nbob.smith@dev-box.org\ninvalid-email@\nsupport@sub.domain.co',
  },
  {
    id: 'url',
    pattern: 'https?://[^\\s]+',
    flags: 'g',
    sampleText:
      'Docs: https://devtoolbox.example.com/docs\nLocal: http://localhost:3000/api?v=1&test=true',
  },
  {
    id: 'mobile',
    pattern: '^1[3-9]\\d{9}$',
    flags: 'gm',
    sampleText: '13800138000\n19912345678\n12345678901\n18611223344',
  },
  {
    id: 'date',
    pattern: '(\\d{4})[-/](\\d{2})[-/](\\d{2})',
    flags: 'g',
    sampleText: '2026-12-08\n2025/01/15\n2024-07-01',
  },
  {
    id: 'ipv4',
    pattern: '\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b',
    flags: 'g',
    sampleText:
      'Server 192.168.1.1 -> Gateway 10.0.0.254\nDNS: 8.8.8.8 / Invalid: 999.999',
  },
  {
    id: 'chinese',
    pattern: '[\\u4e00-\\u9fa5]+',
    flags: 'g',
    sampleText: 'Hello 世界！DevToolBox 正则表达式测试器 Regex 2026 年升级版。',
  },
  {
    id: 'idCard',
    pattern:
      '^([1-9]\\d{5})((?:19|20)\\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\\d|3[01]))(\\d{3}[\\dXx])$',
    flags: 'gm',
    sampleText:
      '110101199003072379\n31010119850615122X\n110101202013011234\n440106199512013456',
  },
]

export function createDefaultFlags(): FlagsState {
  return {
    g: true,
    i: false,
    m: false,
    s: false,
    u: false,
    y: false,
  }
}

export function flagsToString(flags: FlagsState): string {
  return FLAG_LIST.filter((flag) => flags[flag]).join('')
}

export function parseFlagsString(flagStr: string): FlagsState {
  const next: FlagsState = {
    g: false,
    i: false,
    m: false,
    s: false,
    u: false,
    y: false,
  }
  for (const ch of flagStr) {
    if (ch in next) {
      next[ch as RegexFlag] = true
    }
  }
  return next
}

export function compileRegex(pattern: string, flagString: string): RegexCompileResult {
  if (!pattern) {
    return { valid: true, regex: null, scanRegex: null, error: '' }
  }

  try {
    const regex = new RegExp(pattern, flagString)
    let scanRegex: RegExp = regex
    try {
      const withIndicesFlags = flagString.includes('d') ? flagString : `${flagString}d`
      scanRegex = new RegExp(pattern, withIndicesFlags)
    } catch {
      scanRegex = new RegExp(pattern, flagString)
    }
    return { valid: true, regex, scanRegex, error: '' }
  } catch (err) {
    return {
      valid: false,
      regex: null,
      scanRegex: null,
      error: err instanceof Error ? err.message : String(err),
    }
  }
}

function toMatchResult(execResult: RegExpExecWithIndices): MatchResult {
  const rawMatch = execResult[0]
  const startIndex = execResult.index
  const endIndex = startIndex + rawMatch.length
  const groups = execResult.slice(1)
  const indices = execResult.indices

  const captureGroups: CaptureGroupInfo[] = groups.map((value, idx) => {
    const span = indices?.[idx + 1]
    return {
      groupIndex: idx + 1,
      value,
      start: span ? span[0] : null,
      end: span ? span[1] : null,
    }
  })

  return {
    match: rawMatch,
    index: startIndex,
    endIndex,
    groups,
    captureGroups,
  }
}

export function buildHighlightSegments(
  testString: string,
  matches: MatchResult[]
): HighlightSegment[] {
  if (!testString) {
    return []
  }
  if (matches.length === 0) {
    return [{ text: testString, isMatch: false }]
  }

  const sorted = [...matches].sort((a, b) => a.index - b.index || a.endIndex - b.endIndex)
  const segments: HighlightSegment[] = []
  let cursor = 0

  sorted.forEach((m, mIdx) => {
    if (m.index < cursor) {
      return
    }
    if (m.index > cursor) {
      segments.push({
        text: testString.slice(cursor, m.index),
        isMatch: false,
      })
    }

    if (m.endIndex === m.index) {
      segments.push({
        text: '',
        isMatch: true,
        matchIndex: mIdx,
        groupIndex: 0,
      })
      cursor = m.endIndex
      return
    }

    let pos = m.index
    let currentGroup = resolveGroupAtPosition(m, pos)
    let segStart = pos

    for (pos = m.index + 1; pos < m.endIndex; pos++) {
      const nextGroup = resolveGroupAtPosition(m, pos)
      if (nextGroup !== currentGroup) {
        segments.push({
          text: testString.slice(segStart, pos),
          isMatch: true,
          matchIndex: mIdx,
          groupIndex: currentGroup,
        })
        segStart = pos
        currentGroup = nextGroup
      }
    }

    segments.push({
      text: testString.slice(segStart, m.endIndex),
      isMatch: true,
      matchIndex: mIdx,
      groupIndex: currentGroup,
    })

    cursor = m.endIndex
  })

  if (cursor < testString.length) {
    segments.push({
      text: testString.slice(cursor),
      isMatch: false,
    })
  }

  return segments
}

function resolveGroupAtPosition(match: MatchResult, pos: number): number {
  let bestGroup = 0
  let bestLength = Infinity

  for (const cg of match.captureGroups) {
    if (cg.start !== null && cg.end !== null && cg.start <= pos && pos < cg.end) {
      const spanLen = cg.end - cg.start
      if (spanLen < bestLength || (spanLen === bestLength && cg.groupIndex > bestGroup)) {
        bestLength = spanLen
        bestGroup = cg.groupIndex
      }
    }
  }

  return bestGroup
}

export function evaluateRegex(
  pattern: string,
  flagString: string,
  testString: string,
  replacement: string
): RegexEvaluationResult {
  if (!pattern) {
    return {
      valid: true,
      error: '',
      matches: [],
      segments: testString ? [{ text: testString, isMatch: false }] : [],
      maxGroupCount: 0,
      usedGroups: [],
      replaceResult: testString,
    }
  }

  const compiled = compileRegex(pattern, flagString)
  if (!compiled.valid || !compiled.regex || !compiled.scanRegex) {
    return {
      valid: false,
      error: compiled.error,
      matches: [],
      segments: [],
      maxGroupCount: 0,
      usedGroups: [],
      replaceResult: '',
    }
  }

  if (!testString) {
    return {
      valid: true,
      error: '',
      matches: [],
      segments: [],
      maxGroupCount: 0,
      usedGroups: [],
      replaceResult: '',
    }
  }

  const scanRegex = compiled.scanRegex
  const matches: MatchResult[] = []

  if (flagString.includes('g')) {
    let execResult: RegExpExecWithIndices | null
    while ((execResult = scanRegex.exec(testString) as RegExpExecWithIndices | null) !== null) {
      matches.push(toMatchResult(execResult))
      if (matches.length >= MAX_MATCHES) {
        break
      }
      if (execResult[0].length === 0) {
        if (scanRegex.lastIndex >= testString.length) {
          break
        }
        scanRegex.lastIndex++
      }
    }
  } else {
    const execResult = scanRegex.exec(testString) as RegExpExecWithIndices | null
    if (execResult) {
      matches.push(toMatchResult(execResult))
    }
  }

  const segments = buildHighlightSegments(testString, matches)
  const maxGroupCount = matches.reduce((max, m) => Math.max(max, m.groups.length), 0)
  const usedGroups: number[] = matches.length > 0 ? [0] : []
  for (let g = 1; g <= maxGroupCount; g++) {
    usedGroups.push(g)
  }

  const replaceResult = testString.replace(compiled.regex, replacement)

  return {
    valid: true,
    error: '',
    matches,
    segments,
    maxGroupCount,
    usedGroups,
    replaceResult,
  }
}
