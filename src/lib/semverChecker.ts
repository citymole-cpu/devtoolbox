/**
 * Pure frontend SemVer 2.0.0 parser, comparator, and range evaluator.
 * Strictly follows Semantic Versioning 2.0.0 (https://semver.org/) and
 * standard npm/node-semver range semantics with explicit error reporting.
 */

export type SemverSegment =
  | 'input'
  | 'core'
  | 'major'
  | 'minor'
  | 'patch'
  | 'prerelease'
  | 'build'

export type SemverErrorCode =
  | 'EMPTY_INPUT'
  | 'LEADING_V'
  | 'WHITESPACE_INSIDE'
  | 'CORE_PARTS_COUNT'
  | 'EMPTY_CORE_PART'
  | 'INVALID_CORE_DIGITS'
  | 'LEADING_ZERO_CORE'
  | 'CORE_OUT_OF_RANGE'
  | 'EMPTY_PRERELEASE'
  | 'EMPTY_PRERELEASE_ID'
  | 'INVALID_PRERELEASE_CHAR'
  | 'LEADING_ZERO_PRERELEASE_NUM'
  | 'EMPTY_BUILD'
  | 'EMPTY_BUILD_ID'
  | 'INVALID_BUILD_CHAR'

export interface SemverParseError {
  segment: SemverSegment
  code: SemverErrorCode
  token?: string
  index?: number
}

export interface PrereleaseIdentifier {
  raw: string
  isNumeric: boolean
  numericValue?: bigint
}

export interface ParsedSemver {
  raw: string
  normalized: string
  core: string
  major: number
  minor: number
  patch: number
  prerelease: string[]
  prereleaseIds: PrereleaseIdentifier[]
  build: string[]
}

export interface SemverParseResult {
  ok: boolean
  value?: ParsedSemver
  error?: SemverParseError
}

export type CompareStepRule =
  | 'major'
  | 'minor'
  | 'patch'
  | 'prerelease-presence'
  | 'prerelease-numeric'
  | 'prerelease-numeric-vs-alpha'
  | 'prerelease-lexical'
  | 'prerelease-length'
  | 'build-ignored'

export interface CompareStep {
  field: string
  rule: CompareStepRule
  leftValue: string
  rightValue: string
  result: -1 | 0 | 1 | 'ignored'
  prereleaseIndex?: number
}

export interface SemverCompareResult {
  ok: boolean
  left?: ParsedSemver
  right?: ParsedSemver
  order?: -1 | 0 | 1
  operator?: '<' | '=' | '>'
  buildMetadataPresent?: boolean
  buildMetadataDiffers?: boolean
  steps?: CompareStep[]
  leftError?: SemverParseError
  rightError?: SemverParseError
}

export type RangeErrorCode =
  | 'EMPTY_RANGE'
  | 'EMPTY_OR_BRANCH'
  | 'MALFORMED_HYPHEN_RANGE'
  | 'DANGLING_OPERATOR'
  | 'INVALID_OPERATOR'
  | 'INVALID_COMPARATOR_VERSION'
  | 'WILDCARD_FOLLOWED_BY_PART'
  | 'WILDCARD_WITH_PRERELEASE'

export interface RangeParseError {
  code: RangeErrorCode
  branchIndex: number
  branchRaw: string
  token?: string
  versionError?: SemverParseError
}

export type ComparatorOperator = '=' | '>' | '>=' | '<' | '<='

export interface PrimitiveComparator {
  raw: string
  operator: ComparatorOperator
  target: ParsedSemver
  /** Whether the original comparator explicitly wrote a prerelease tag (for npm prerelease tuple rule). */
  hasExplicitPrerelease: boolean
  /** True for synthetic upper bounds like <2.0.0-0 generated from ^, ~, x-ranges, or partial hyphen upper bounds. */
  isSyntheticPrereleaseBound: boolean
}

export interface ComparatorEvaluation {
  raw: string
  operator: ComparatorOperator
  target: string
  passed: boolean
}

export interface RangeBranchEvaluation {
  index: number
  raw: string
  expanded: string
  satisfied: boolean
  comparatorsPassed: boolean
  prereleaseBlocked: boolean
  comparators: ComparatorEvaluation[]
}

export interface SemverRangeResult {
  ok: boolean
  version?: ParsedSemver
  range?: string
  includePrerelease?: boolean
  satisfied?: boolean
  buildMetadataIgnored?: boolean
  matchedBranches?: RangeBranchEvaluation[]
  branches?: RangeBranchEvaluation[]
  versionError?: SemverParseError
  rangeError?: RangeParseError
}

const DIGITS_ONLY = /^[0-9]+$/
const IDENT_CHARS = /^[0-9A-Za-z-]+$/

function isWildcardPart(part: string): boolean {
  return part === '*' || part === 'x' || part === 'X'
}

function parseCoreNumber(
  part: string,
  segment: 'major' | 'minor' | 'patch'
): { ok: boolean; value?: number; error?: SemverParseError } {
  if (part.length === 0) {
    return { ok: false, error: { segment, code: 'EMPTY_CORE_PART', token: part } }
  }
  if (!DIGITS_ONLY.test(part)) {
    return { ok: false, error: { segment, code: 'INVALID_CORE_DIGITS', token: part } }
  }
  if (part.length > 1 && part.startsWith('0')) {
    return { ok: false, error: { segment, code: 'LEADING_ZERO_CORE', token: part } }
  }
  const num = Number(part)
  if (!Number.isSafeInteger(num)) {
    return { ok: false, error: { segment, code: 'CORE_OUT_OF_RANGE', token: part } }
  }
  return { ok: true, value: num }
}

/**
 * Strictly parse a single SemVer 2.0.0 version string.
 */
export function parseSemver(input: string): SemverParseResult {
  const trimmed = input.trim()
  if (!trimmed) {
    return { ok: false, error: { segment: 'input', code: 'EMPTY_INPUT' } }
  }
  if (/\s/.test(trimmed)) {
    return { ok: false, error: { segment: 'input', code: 'WHITESPACE_INSIDE', token: trimmed } }
  }
  if (trimmed.startsWith('v') || trimmed.startsWith('V')) {
    return { ok: false, error: { segment: 'input', code: 'LEADING_V', token: trimmed[0] } }
  }

  let mainAndPre = trimmed
  let buildRaw: string | null = null
  const plusIdx = trimmed.indexOf('+')
  if (plusIdx !== -1) {
    mainAndPre = trimmed.slice(0, plusIdx)
    buildRaw = trimmed.slice(plusIdx + 1)
  }

  let coreRaw = mainAndPre
  let preRaw: string | null = null
  const dashIdx = mainAndPre.indexOf('-')
  if (dashIdx !== -1) {
    coreRaw = mainAndPre.slice(0, dashIdx)
    preRaw = mainAndPre.slice(dashIdx + 1)
  }

  const coreParts = coreRaw.split('.')
  if (coreParts.length !== 3) {
    return {
      ok: false,
      error: { segment: 'core', code: 'CORE_PARTS_COUNT', token: coreRaw },
    }
  }

  const majorRes = parseCoreNumber(coreParts[0], 'major')
  if (!majorRes.ok) return { ok: false, error: majorRes.error }
  const minorRes = parseCoreNumber(coreParts[1], 'minor')
  if (!minorRes.ok) return { ok: false, error: minorRes.error }
  const patchRes = parseCoreNumber(coreParts[2], 'patch')
  if (!patchRes.ok) return { ok: false, error: patchRes.error }

  const prerelease: string[] = []
  const prereleaseIds: PrereleaseIdentifier[] = []
  if (preRaw !== null) {
    if (preRaw.length === 0) {
      return { ok: false, error: { segment: 'prerelease', code: 'EMPTY_PRERELEASE' } }
    }
    const parts = preRaw.split('.')
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i]
      if (part.length === 0) {
        return {
          ok: false,
          error: { segment: 'prerelease', code: 'EMPTY_PRERELEASE_ID', index: i, token: preRaw },
        }
      }
      if (!IDENT_CHARS.test(part)) {
        return {
          ok: false,
          error: { segment: 'prerelease', code: 'INVALID_PRERELEASE_CHAR', index: i, token: part },
        }
      }
      const isNumeric = DIGITS_ONLY.test(part)
      if (isNumeric && part.length > 1 && part.startsWith('0')) {
        return {
          ok: false,
          error: {
            segment: 'prerelease',
            code: 'LEADING_ZERO_PRERELEASE_NUM',
            index: i,
            token: part,
          },
        }
      }
      prerelease.push(part)
      prereleaseIds.push(
        isNumeric
          ? { raw: part, isNumeric: true, numericValue: BigInt(part) }
          : { raw: part, isNumeric: false }
      )
    }
  }

  const build: string[] = []
  if (buildRaw !== null) {
    if (buildRaw.length === 0) {
      return { ok: false, error: { segment: 'build', code: 'EMPTY_BUILD' } }
    }
    const parts = buildRaw.split('.')
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i]
      if (part.length === 0) {
        return {
          ok: false,
          error: { segment: 'build', code: 'EMPTY_BUILD_ID', index: i, token: buildRaw },
        }
      }
      if (!IDENT_CHARS.test(part)) {
        return {
          ok: false,
          error: { segment: 'build', code: 'INVALID_BUILD_CHAR', index: i, token: part },
        }
      }
      build.push(part)
    }
  }

  const core = `${majorRes.value}.${minorRes.value}.${patchRes.value}`
  const normalized =
    core +
    (prerelease.length > 0 ? `-${prerelease.join('.')}` : '') +
    (build.length > 0 ? `+${build.join('.')}` : '')

  return {
    ok: true,
    value: {
      raw: trimmed,
      normalized,
      core,
      major: majorRes.value,
      minor: minorRes.value,
      patch: patchRes.value,
      prerelease,
      prereleaseIds,
      build,
    },
  }
}

function makeParsedSemver(
  major: number,
  minor: number,
  patch: number,
  prerelease: string[] = []
): ParsedSemver {
  const prereleaseIds: PrereleaseIdentifier[] = prerelease.map(raw =>
    DIGITS_ONLY.test(raw)
      ? { raw, isNumeric: true, numericValue: BigInt(raw) }
      : { raw, isNumeric: false }
  )
  const core = `${major}.${minor}.${patch}`
  const normalized = core + (prerelease.length > 0 ? `-${prerelease.join('.')}` : '')
  return {
    raw: normalized,
    normalized,
    core,
    major,
    minor,
    patch,
    prerelease,
    prereleaseIds,
    build: [],
  }
}

/**
 * Low-level SemVer 2.0.0 precedence comparison returning -1, 0, or 1.
 * Build metadata is ignored per SemVer 2.0.0 §11.
 */
export function compareParsedSemver(a: ParsedSemver, b: ParsedSemver): -1 | 0 | 1 {
  if (a.major !== b.major) return a.major < b.major ? -1 : 1
  if (a.minor !== b.minor) return a.minor < b.minor ? -1 : 1
  if (a.patch !== b.patch) return a.patch < b.patch ? -1 : 1

  const aHasPre = a.prereleaseIds.length > 0
  const bHasPre = b.prereleaseIds.length > 0
  if (!aHasPre && !bHasPre) return 0
  if (!aHasPre && bHasPre) return 1
  if (aHasPre && !bHasPre) return -1

  const len = Math.min(a.prereleaseIds.length, b.prereleaseIds.length)
  for (let i = 0; i < len; i++) {
    const ai = a.prereleaseIds[i]
    const bi = b.prereleaseIds[i]
    if (ai.isNumeric && bi.isNumeric) {
      if (ai.numericValue! !== bi.numericValue!) {
        return ai.numericValue! < bi.numericValue! ? -1 : 1
      }
    } else if (ai.isNumeric && !bi.isNumeric) {
      return -1
    } else if (!ai.isNumeric && bi.isNumeric) {
      return 1
    } else if (ai.raw !== bi.raw) {
      return ai.raw < bi.raw ? -1 : 1
    }
  }

  if (a.prereleaseIds.length !== b.prereleaseIds.length) {
    return a.prereleaseIds.length < b.prereleaseIds.length ? -1 : 1
  }
  return 0
}

/**
 * Compare two SemVer strings and return a detailed segment-by-segment breakdown.
 */
export function compareSemver(leftStr: string, rightStr: string): SemverCompareResult {
  const leftRes = parseSemver(leftStr)
  const rightRes = parseSemver(rightStr)
  if (!leftRes.ok || !rightRes.ok) {
    return {
      ok: false,
      leftError: leftRes.ok ? undefined : leftRes.error,
      rightError: rightRes.ok ? undefined : rightRes.error,
    }
  }

  const a = leftRes.value
  const b = rightRes.value
  const steps: CompareStep[] = []
  let order: -1 | 0 | 1 = 0

  const majorCmp: -1 | 0 | 1 = a.major === b.major ? 0 : a.major < b.major ? -1 : 1
  steps.push({
    field: 'major',
    rule: 'major',
    leftValue: String(a.major),
    rightValue: String(b.major),
    result: majorCmp,
  })
  if (majorCmp !== 0) {
    order = majorCmp
  } else {
    const minorCmp: -1 | 0 | 1 = a.minor === b.minor ? 0 : a.minor < b.minor ? -1 : 1
    steps.push({
      field: 'minor',
      rule: 'minor',
      leftValue: String(a.minor),
      rightValue: String(b.minor),
      result: minorCmp,
    })
    if (minorCmp !== 0) {
      order = minorCmp
    } else {
      const patchCmp: -1 | 0 | 1 = a.patch === b.patch ? 0 : a.patch < b.patch ? -1 : 1
      steps.push({
        field: 'patch',
        rule: 'patch',
        leftValue: String(a.patch),
        rightValue: String(b.patch),
        result: patchCmp,
      })
      if (patchCmp !== 0) {
        order = patchCmp
      } else {
        const aHasPre = a.prereleaseIds.length > 0
        const bHasPre = b.prereleaseIds.length > 0

        if (aHasPre || bHasPre) {
          if (!aHasPre && bHasPre) {
            order = 1
            steps.push({
              field: 'prerelease',
              rule: 'prerelease-presence',
              leftValue: '(none)',
              rightValue: b.prerelease.join('.'),
              result: 1,
            })
          } else if (aHasPre && !bHasPre) {
            order = -1
            steps.push({
              field: 'prerelease',
              rule: 'prerelease-presence',
              leftValue: a.prerelease.join('.'),
              rightValue: '(none)',
              result: -1,
            })
          } else {
            const len = Math.min(a.prereleaseIds.length, b.prereleaseIds.length)
            for (let i = 0; i < len; i++) {
              const ai = a.prereleaseIds[i]
              const bi = b.prereleaseIds[i]
              let cmp: -1 | 0 | 1 = 0
              let rule: CompareStepRule = 'prerelease-lexical'
              if (ai.isNumeric && bi.isNumeric) {
                rule = 'prerelease-numeric'
                cmp =
                  ai.numericValue! === bi.numericValue!
                    ? 0
                    : ai.numericValue! < bi.numericValue!
                      ? -1
                      : 1
              } else if (ai.isNumeric && !bi.isNumeric) {
                rule = 'prerelease-numeric-vs-alpha'
                cmp = -1
              } else if (!ai.isNumeric && bi.isNumeric) {
                rule = 'prerelease-numeric-vs-alpha'
                cmp = 1
              } else {
                rule = 'prerelease-lexical'
                cmp = ai.raw === bi.raw ? 0 : ai.raw < bi.raw ? -1 : 1
              }
              steps.push({
                field: `prerelease[${i}]`,
                rule,
                leftValue: ai.raw,
                rightValue: bi.raw,
                result: cmp,
                prereleaseIndex: i,
              })
              if (cmp !== 0) {
                order = cmp
                break
              }
            }
            if (order === 0 && a.prereleaseIds.length !== b.prereleaseIds.length) {
              const lenCmp: -1 | 0 | 1 =
                a.prereleaseIds.length < b.prereleaseIds.length ? -1 : 1
              order = lenCmp
              steps.push({
                field: 'prerelease.length',
                rule: 'prerelease-length',
                leftValue: String(a.prereleaseIds.length),
                rightValue: String(b.prereleaseIds.length),
                result: lenCmp,
              })
            }
          }
        }
      }
    }
  }

  const buildMetadataPresent = a.build.length > 0 || b.build.length > 0
  const buildMetadataDiffers = a.build.join('.') !== b.build.join('.')
  if (buildMetadataPresent) {
    steps.push({
      field: 'build',
      rule: 'build-ignored',
      leftValue: a.build.length > 0 ? a.build.join('.') : '(none)',
      rightValue: b.build.length > 0 ? b.build.join('.') : '(none)',
      result: 'ignored',
    })
  }

  return {
    ok: true,
    left: a,
    right: b,
    order,
    operator: order < 0 ? '<' : order > 0 ? '>' : '=',
    buildMetadataPresent,
    buildMetadataDiffers,
    steps,
  }
}

interface PartialVersion {
  major: number | null
  minor: number | null
  patch: number | null
  prerelease: string[]
  build: string[]
}

function parsePartialVersion(
  token: string,
  branchIndex: number,
  branchRaw: string
): { ok: boolean; value?: PartialVersion; error?: RangeParseError } {
  if (!token) {
    return {
      ok: false,
      error: { code: 'INVALID_COMPARATOR_VERSION', branchIndex, branchRaw, token },
    }
  }
  if (token.startsWith('v') || token.startsWith('V')) {
    return {
      ok: false,
      error: {
        code: 'INVALID_COMPARATOR_VERSION',
        branchIndex,
        branchRaw,
        token,
        versionError: { segment: 'input', code: 'LEADING_V', token: token[0] },
      },
    }
  }

  let mainAndPre = token
  let buildRaw: string | null = null
  const plusIdx = token.indexOf('+')
  if (plusIdx !== -1) {
    mainAndPre = token.slice(0, plusIdx)
    buildRaw = token.slice(plusIdx + 1)
  }

  let coreRaw = mainAndPre
  let preRaw: string | null = null
  const dashIdx = mainAndPre.indexOf('-')
  if (dashIdx !== -1) {
    coreRaw = mainAndPre.slice(0, dashIdx)
    preRaw = mainAndPre.slice(dashIdx + 1)
  }

  const coreParts = coreRaw.split('.')
  if (coreParts.length < 1 || coreParts.length > 3) {
    return {
      ok: false,
      error: {
        code: 'INVALID_COMPARATOR_VERSION',
        branchIndex,
        branchRaw,
        token,
        versionError: { segment: 'core', code: 'CORE_PARTS_COUNT', token: coreRaw },
      },
    }
  }

  const nums: Array<number | null> = [null, null, null]
  const segments: Array<'major' | 'minor' | 'patch'> = ['major', 'minor', 'patch']
  let seenWildcard = false

  for (let i = 0; i < coreParts.length; i++) {
    const part = coreParts[i]
    if (isWildcardPart(part)) {
      seenWildcard = true
      nums[i] = null
    } else {
      if (seenWildcard) {
        return {
          ok: false,
          error: {
            code: 'WILDCARD_FOLLOWED_BY_PART',
            branchIndex,
            branchRaw,
            token,
          },
        }
      }
      const parsed = parseCoreNumber(part, segments[i])
      if (!parsed.ok) {
        return {
          ok: false,
          error: {
            code: 'INVALID_COMPARATOR_VERSION',
            branchIndex,
            branchRaw,
            token,
            versionError: parsed.error,
          },
        }
      }
      nums[i] = parsed.value
    }
  }

  const isPartial = nums[0] === null || nums[1] === null || nums[2] === null
  if (isPartial && (preRaw !== null || buildRaw !== null)) {
    return {
      ok: false,
      error: {
        code: 'WILDCARD_WITH_PRERELEASE',
        branchIndex,
        branchRaw,
        token,
      },
    }
  }

  let prerelease: string[] = []
  let build: string[] = []
  if (!isPartial) {
    const fullCheck = parseSemver(token)
    if (!fullCheck.ok) {
      return {
        ok: false,
        error: {
          code: 'INVALID_COMPARATOR_VERSION',
          branchIndex,
          branchRaw,
          token,
          versionError: fullCheck.error,
        },
      }
    }
    prerelease = fullCheck.value.prerelease
    build = fullCheck.value.build
  }

  return {
    ok: true,
    value: {
      major: nums[0],
      minor: nums[1],
      patch: nums[2],
      prerelease,
      build,
    },
  }
}

function makeComparator(
  operator: ComparatorOperator,
  target: ParsedSemver,
  hasExplicitPrerelease: boolean,
  isSyntheticPrereleaseBound = false
): PrimitiveComparator {
  const opPrefix = operator === '=' ? '=' : operator
  return {
    raw: `${opPrefix}${target.normalized}`,
    operator,
    target,
    hasExplicitPrerelease,
    isSyntheticPrereleaseBound,
  }
}

function expandCaret(pv: PartialVersion): PrimitiveComparator[] {
  if (pv.major === null) {
    // ^* or ^x -> >=0.0.0
    return [makeComparator('>=', makeParsedSemver(0, 0, 0), false)]
  }
  const major = pv.major
  const minor = pv.minor ?? 0
  const patch = pv.patch ?? 0
  const lower = makeParsedSemver(major, minor, patch, pv.prerelease)
  const hasPre = pv.prerelease.length > 0

  let upper: ParsedSemver
  if (pv.minor === null) {
    // ^1 or ^1.x or ^0 or ^0.x -> < (major+1).0.0-0
    upper = makeParsedSemver(major + 1, 0, 0, ['0'])
  } else if (major > 0) {
    upper = makeParsedSemver(major + 1, 0, 0, ['0'])
  } else if (pv.patch === null) {
    // ^0.2 or ^0.2.x or ^0.0 or ^0.0.x -> < 0.(minor+1).0-0
    upper = makeParsedSemver(0, minor + 1, 0, ['0'])
  } else if (minor > 0) {
    upper = makeParsedSemver(0, minor + 1, 0, ['0'])
  } else {
    // ^0.0.3 -> >=0.0.3 <0.0.4-0
    upper = makeParsedSemver(0, 0, patch + 1, ['0'])
  }

  return [
    makeComparator('>=', lower, hasPre),
    makeComparator('<', upper, false, true),
  ]
}

function expandTilde(pv: PartialVersion): PrimitiveComparator[] {
  if (pv.major === null) {
    return [makeComparator('>=', makeParsedSemver(0, 0, 0), false)]
  }
  const major = pv.major
  const minor = pv.minor ?? 0
  const patch = pv.patch ?? 0
  const lower = makeParsedSemver(major, minor, patch, pv.prerelease)
  const hasPre = pv.prerelease.length > 0

  const upper =
    pv.minor === null
      ? makeParsedSemver(major + 1, 0, 0, ['0'])
      : makeParsedSemver(major, minor + 1, 0, ['0'])

  return [
    makeComparator('>=', lower, hasPre),
    makeComparator('<', upper, false, true),
  ]
}

function expandPrimitiveOrWildcard(
  op: '' | ComparatorOperator,
  pv: PartialVersion
): PrimitiveComparator[] {
  const hasPre = pv.prerelease.length > 0

  if (pv.major === null) {
    // * / x
    if (op === '<' || op === '>') {
      // <* or >* matches nothing; represent as <0.0.0-0
      return [makeComparator('<', makeParsedSemver(0, 0, 0, ['0']), false, true)]
    }
    return [makeComparator('>=', makeParsedSemver(0, 0, 0), false)]
  }

  if (pv.minor === null) {
    const major = pv.major
    if (op === '' || op === '=') {
      return [
        makeComparator('>=', makeParsedSemver(major, 0, 0), false),
        makeComparator('<', makeParsedSemver(major + 1, 0, 0, ['0']), false, true),
      ]
    }
    if (op === '>=') return [makeComparator('>=', makeParsedSemver(major, 0, 0), false)]
    if (op === '<') return [makeComparator('<', makeParsedSemver(major, 0, 0, ['0']), false, true)]
    if (op === '<=') return [makeComparator('<', makeParsedSemver(major + 1, 0, 0, ['0']), false, true)]
    // op === '>'
    return [makeComparator('>=', makeParsedSemver(major + 1, 0, 0), false)]
  }

  if (pv.patch === null) {
    const major = pv.major
    const minor = pv.minor
    if (op === '' || op === '=') {
      return [
        makeComparator('>=', makeParsedSemver(major, minor, 0), false),
        makeComparator('<', makeParsedSemver(major, minor + 1, 0, ['0']), false, true),
      ]
    }
    if (op === '>=') return [makeComparator('>=', makeParsedSemver(major, minor, 0), false)]
    if (op === '<') return [makeComparator('<', makeParsedSemver(major, minor, 0, ['0']), false, true)]
    if (op === '<=') return [makeComparator('<', makeParsedSemver(major, minor + 1, 0, ['0']), false, true)]
    // op === '>'
    return [makeComparator('>=', makeParsedSemver(major, minor + 1, 0), false)]
  }

  const full = makeParsedSemver(pv.major, pv.minor, pv.patch, pv.prerelease)
  const effectiveOp: ComparatorOperator = op === '' ? '=' : op
  return [makeComparator(effectiveOp, full, hasPre)]
}

function expandHyphenRange(
  leftToken: string,
  rightToken: string,
  branchIndex: number,
  branchRaw: string
): { ok: boolean; comparators?: PrimitiveComparator[]; error?: RangeParseError } {
  const leftRes = parsePartialVersion(leftToken, branchIndex, branchRaw)
  if (!leftRes.ok) return { ok: false, error: leftRes.error }
  const rightRes = parsePartialVersion(rightToken, branchIndex, branchRaw)
  if (!rightRes.ok) return { ok: false, error: rightRes.error }

  const l = leftRes.value
  const r = rightRes.value
  const comparators: PrimitiveComparator[] = []

  // Left bound
  if (l.major === null) {
    comparators.push(makeComparator('>=', makeParsedSemver(0, 0, 0), false))
  } else {
    comparators.push(
      makeComparator(
        '>=',
        makeParsedSemver(l.major, l.minor ?? 0, l.patch ?? 0, l.prerelease),
        l.prerelease.length > 0
      )
    )
  }

  // Right bound
  if (r.major === null) {
    // Upper bound is wildcard: no upper restriction beyond >=0.0.0
  } else if (r.minor === null) {
    comparators.push(
      makeComparator('<', makeParsedSemver(r.major + 1, 0, 0, ['0']), false, true)
    )
  } else if (r.patch === null) {
    comparators.push(
      makeComparator('<', makeParsedSemver(r.major, r.minor + 1, 0, ['0']), false, true)
    )
  } else {
    comparators.push(
      makeComparator(
        '<=',
        makeParsedSemver(r.major, r.minor, r.patch, r.prerelease),
        r.prerelease.length > 0
      )
    )
  }

  return { ok: true, comparators }
}

const VALID_PREFIX_OPS = new Set(['>=', '<=', '>', '<', '=', '^', '~'])
const OPERATOR_PREFIX_REGEX = /^([<>^~=]+)(.*)$/

function parseBranch(
  branchRaw: string,
  branchIndex: number
): { ok: boolean; comparators?: PrimitiveComparator[]; error?: RangeParseError } {
  const trimmed = branchRaw.trim()
  if (!trimmed) {
    return {
      ok: false,
      error: { code: 'EMPTY_OR_BRANCH', branchIndex, branchRaw },
    }
  }

  const rawTokens = trimmed.split(/\s+/)

  // Step 1: Merge standalone operators followed by a version token (e.g. ">= 1.2.3" -> ">=1.2.3")
  const tokens: string[] = []
  for (let i = 0; i < rawTokens.length; i++) {
    const tok = rawTokens[i]
    if (VALID_PREFIX_OPS.has(tok)) {
      if (i + 1 >= rawTokens.length || rawTokens[i + 1] === '-') {
        return {
          ok: false,
          error: { code: 'DANGLING_OPERATOR', branchIndex, branchRaw: trimmed, token: tok },
        }
      }
      tokens.push(tok + rawTokens[i + 1])
      i++
    } else {
      tokens.push(tok)
    }
  }

  // Step 2: Check hyphen ranges ("A - B")
  if (tokens.includes('-')) {
    if (tokens.length === 3 && tokens[1] === '-') {
      // Disallow operators inside hyphen endpoints (e.g. "^1.0.0 - 2.0.0")
      if (OPERATOR_PREFIX_REGEX.test(tokens[0]) || OPERATOR_PREFIX_REGEX.test(tokens[2])) {
        return {
          ok: false,
          error: { code: 'MALFORMED_HYPHEN_RANGE', branchIndex, branchRaw: trimmed, token: trimmed },
        }
      }
      return expandHyphenRange(tokens[0], tokens[2], branchIndex, trimmed)
    }
    return {
      ok: false,
      error: { code: 'MALFORMED_HYPHEN_RANGE', branchIndex, branchRaw: trimmed, token: trimmed },
    }
  }

  // Step 3: Parse each space-separated comparator (AND)
  const comparators: PrimitiveComparator[] = []
  for (const tok of tokens) {
    const opMatch = OPERATOR_PREFIX_REGEX.exec(tok)
    if (opMatch) {
      const op = opMatch[1]
      const rest = opMatch[2]
      if (!VALID_PREFIX_OPS.has(op)) {
        return {
          ok: false,
          error: { code: 'INVALID_OPERATOR', branchIndex, branchRaw: trimmed, token: tok },
        }
      }
      if (!rest) {
        return {
          ok: false,
          error: { code: 'DANGLING_OPERATOR', branchIndex, branchRaw: trimmed, token: tok },
        }
      }
      const pv = parsePartialVersion(rest, branchIndex, trimmed)
      if (!pv.ok) return { ok: false, error: pv.error }
      if (op === '^') {
        comparators.push(...expandCaret(pv.value))
      } else if (op === '~') {
        comparators.push(...expandTilde(pv.value))
      } else {
        comparators.push(...expandPrimitiveOrWildcard(op as ComparatorOperator, pv.value))
      }
    } else {
      // Also catch invalid non-operator prefixes like "!=1.0.0"
      if (/^[!@#%&|]/.test(tok)) {
        return {
          ok: false,
          error: { code: 'INVALID_OPERATOR', branchIndex, branchRaw: trimmed, token: tok },
        }
      }
      const pv = parsePartialVersion(tok, branchIndex, trimmed)
      if (!pv.ok) return { ok: false, error: pv.error }
      comparators.push(...expandPrimitiveOrWildcard('', pv.value))
    }
  }

  return { ok: true, comparators }
}

function testComparator(version: ParsedSemver, comp: PrimitiveComparator): boolean {
  const cmp = compareParsedSemver(version, comp.target)
  switch (comp.operator) {
    case '=':
      return cmp === 0
    case '>':
      return cmp > 0
    case '>=':
      return cmp >= 0
    case '<':
      return cmp < 0
    case '<=':
      return cmp <= 0
  }
}

/**
 * Evaluate whether a SemVer version satisfies a SemVer range expression.
 * Supports: ^, ~, >=, <=, >, <, =, exact, x-ranges (1.2.x / 1.x / *),
 * || (OR), space (AND), and hyphen ranges (1.2.3 - 2.3.4).
 */
export function checkSemverRange(
  versionStr: string,
  rangeStr: string,
  options: { includePrerelease?: boolean } = {}
): SemverRangeResult {
  const includePrerelease = options.includePrerelease ?? false
  const versionRes = parseSemver(versionStr)
  const trimmedRange = rangeStr.trim()

  if (!trimmedRange) {
    return {
      ok: false,
      versionError: versionRes.ok ? undefined : versionRes.error,
      rangeError: { code: 'EMPTY_RANGE', branchIndex: 0, branchRaw: '' },
    }
  }

  const rawBranches = trimmedRange.split('||')
  const parsedBranches: Array<{ raw: string; comparators: PrimitiveComparator[] }> = []

  for (let i = 0; i < rawBranches.length; i++) {
    const branchRes = parseBranch(rawBranches[i], i)
    if (!branchRes.ok) {
      return {
        ok: false,
        versionError: versionRes.ok ? undefined : versionRes.error,
        rangeError: branchRes.error,
      }
    }
    parsedBranches.push({
      raw: rawBranches[i].trim(),
      comparators: branchRes.comparators,
    })
  }

  if (!versionRes.ok) {
    return {
      ok: false,
      versionError: versionRes.error,
    }
  }

  const version = versionRes.value
  const versionHasPre = version.prerelease.length > 0

  const branches: RangeBranchEvaluation[] = parsedBranches.map((branch, index) => {
    const comparatorEvals: ComparatorEvaluation[] = branch.comparators.map(comp => ({
      raw: comp.raw,
      operator: comp.operator,
      target: comp.target.normalized,
      passed: testComparator(version, comp),
    }))
    const comparatorsPassed = comparatorEvals.every(c => c.passed)

    let prereleaseBlocked = false
    if (comparatorsPassed && versionHasPre && !includePrerelease) {
      const hasMatchingTuplePre = branch.comparators.some(
        comp =>
          comp.hasExplicitPrerelease &&
          !comp.isSyntheticPrereleaseBound &&
          comp.target.major === version.major &&
          comp.target.minor === version.minor &&
          comp.target.patch === version.patch
      )
      if (!hasMatchingTuplePre) {
        prereleaseBlocked = true
      }
    }

    return {
      index,
      raw: branch.raw,
      expanded: branch.comparators.map(c => c.raw).join(' '),
      satisfied: comparatorsPassed && !prereleaseBlocked,
      comparatorsPassed,
      prereleaseBlocked,
      comparators: comparatorEvals,
    }
  })

  const matchedBranches = branches.filter(b => b.satisfied)

  return {
    ok: true,
    version,
    range: trimmedRange,
    includePrerelease,
    satisfied: matchedBranches.length > 0,
    buildMetadataIgnored: version.build.length > 0,
    matchedBranches,
    branches,
  }
}
