import { useMemo, useState } from 'react'
import {
  AlertCircle,
  ArrowLeftRight,
  CheckCircle2,
  GitCompareArrows,
  Info,
  Layers,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  checkSemverRange,
  compareSemver,
  parseSemver,
  type CompareStep,
  type RangeParseError,
  type SemverParseError,
  type SemverSegment,
} from '../../lib/semverChecker'

type Mode = 'parse' | 'compare' | 'range'

interface ParsePreset {
  id: string
  label: Record<Language, string>
  version: string
}

interface ComparePreset {
  id: string
  label: Record<Language, string>
  left: string
  right: string
}

interface RangePreset {
  id: string
  label: Record<Language, string>
  version: string
  range: string
}

const PARSE_PRESETS: ParsePreset[] = [
  {
    id: 'full',
    label: { 'zh-CN': '完整版本（含预发布与构建）', 'en-US': 'Full (Pre + Build)', 'ja-JP': '完全形式（Pre + Build）' },
    version: '2.4.1-beta.2+exp.sha.5114f85',
  },
  {
    id: 'stable',
    label: { 'zh-CN': '标准正式版', 'en-US': 'Stable Release', 'ja-JP': '通常リリース' },
    version: '1.18.0',
  },
  {
    id: 'zero-major',
    label: { 'zh-CN': '0.x 初期开发版', 'en-US': '0.x Initial Dev', 'ja-JP': '0.x 初期開発版' },
    version: '0.9.3-rc.1',
  },
  {
    id: 'invalid-leading-zero',
    label: { 'zh-CN': '非法示例：前导零', 'en-US': 'Invalid: Leading Zero', 'ja-JP': '不正例：先頭ゼロ' },
    version: '1.02.3-alpha.01',
  },
]

const COMPARE_PRESETS: ComparePreset[] = [
  {
    id: 'pre-vs-stable',
    label: { 'zh-CN': '预发布 vs 正式版', 'en-US': 'Pre-release vs Stable', 'ja-JP': 'プレリリース vs 正式版' },
    left: '1.0.0-rc.1',
    right: '1.0.0',
  },
  {
    id: 'pre-numeric',
    label: { 'zh-CN': '预发布数字按数值比较', 'en-US': 'Numeric Pre-release', 'ja-JP': '数値プレリリース比較' },
    left: '1.0.0-alpha.2',
    right: '1.0.0-alpha.10',
  },
  {
    id: 'pre-fields',
    label: { 'zh-CN': '预发布字段数与 ASCII', 'en-US': 'Field Count & ASCII', 'ja-JP': '識別子数と ASCII' },
    left: '1.0.0-alpha.1',
    right: '1.0.0-alpha.beta',
  },
  {
    id: 'build-ignored',
    label: { 'zh-CN': 'Build 元数据不参与比较', 'en-US': 'Build Metadata Ignored', 'ja-JP': 'Build メタデータ無視' },
    left: '2.1.0+build.001',
    right: '2.1.0+20261220.sha',
  },
]

const RANGE_PRESETS: RangePreset[] = [
  {
    id: 'caret-or',
    label: { 'zh-CN': 'Caret + OR 分支', 'en-US': 'Caret + OR Branches', 'ja-JP': 'Caret + OR 分岐' },
    version: '2.3.1',
    range: '^1.4.0 || ^2.0.0',
  },
  {
    id: 'tilde-and',
    label: { 'zh-CN': '区间 AND 组合', 'en-US': 'Space AND Range', 'ja-JP': 'スペース AND 範囲' },
    version: '1.4.2',
    range: '>=1.2.0 <1.5.0',
  },
  {
    id: 'hyphen',
    label: { 'zh-CN': '连字符范围', 'en-US': 'Hyphen Range', 'ja-JP': 'ハイフン範囲' },
    version: '2.1.0',
    range: '1.2.3 - 2.3.4',
  },
  {
    id: 'wildcard',
    label: { 'zh-CN': 'x 通配符范围', 'en-US': 'x-Range Wildcard', 'ja-JP': 'x ワイルドカード' },
    version: '1.2.9',
    range: '1.2.x',
  },
  {
    id: 'zero-caret',
    label: { 'zh-CN': '0.x 下的 ^ 规则', 'en-US': 'Caret on 0.x', 'ja-JP': '0.x の ^ ルール' },
    version: '0.3.0',
    range: '^0.2.3',
  },
  {
    id: 'invalid-range',
    label: { 'zh-CN': '非法范围示例', 'en-US': 'Invalid Range Example', 'ja-JP': '不正範囲の例' },
    version: '1.2.3',
    range: '^1.0.0 || ',
  },
]

function getSegmentLabel(segment: SemverSegment, lang: Language): string {
  const map: Record<Language, Record<SemverSegment, string>> = {
    'zh-CN': {
      input: '整体输入',
      core: '核心版本段 (major.minor.patch)',
      major: '主版本号 (major)',
      minor: '次版本号 (minor)',
      patch: '修订号 (patch)',
      prerelease: '预发布段 (prerelease)',
      build: '构建元数据段 (build)',
    },
    'en-US': {
      input: 'Input',
      core: 'Version core (major.minor.patch)',
      major: 'Major version',
      minor: 'Minor version',
      patch: 'Patch version',
      prerelease: 'Pre-release section',
      build: 'Build metadata section',
    },
    'ja-JP': {
      input: '入力全体',
      core: 'コアバージョン部 (major.minor.patch)',
      major: 'メジャーバージョン (major)',
      minor: 'マイナーバージョン (minor)',
      patch: 'パッチバージョン (patch)',
      prerelease: 'プレリリース部 (prerelease)',
      build: 'ビルドメタデータ部 (build)',
    },
  }
  return map[lang][segment]
}

function formatParseError(err: SemverParseError, lang: Language): string {
  const seg = getSegmentLabel(err.segment, lang)
  const idx = err.index !== undefined ? err.index + 1 : undefined
  const tok = err.token ? ` "${err.token}"` : ''

  if (lang === 'en-US') {
    switch (err.code) {
      case 'EMPTY_INPUT':
        return `${seg}: Version string cannot be empty.`
      case 'LEADING_V':
        return `${seg}: SemVer 2.0.0 does not allow a leading "${err.token}" prefix (remove it, e.g. use 1.2.3).`
      case 'WHITESPACE_INSIDE':
        return `${seg}: Version string must not contain internal whitespace.`
      case 'CORE_PARTS_COUNT':
        return `${seg}: Must contain exactly 3 dot-separated numeric parts (MAJOR.MINOR.PATCH), got${tok}.`
      case 'EMPTY_CORE_PART':
        return `${seg}: Segment is empty.`
      case 'INVALID_CORE_DIGITS':
        return `${seg}: Must contain only ASCII digits 0-9, got${tok}.`
      case 'LEADING_ZERO_CORE':
        return `${seg}: Leading zeros are forbidden in SemVer 2.0.0 numeric identifiers, got${tok}.`
      case 'CORE_OUT_OF_RANGE':
        return `${seg}: Number exceeds safe integer range (${err.token}).`
      case 'EMPTY_PRERELEASE':
        return `${seg}: Trailing "-" found with empty pre-release section.`
      case 'EMPTY_PRERELEASE_ID':
        return `${seg}: Identifier #${idx} is empty (check consecutive or trailing dots).`
      case 'INVALID_PRERELEASE_CHAR':
        return `${seg}: Identifier #${idx}${tok} contains invalid characters (only [0-9A-Za-z-] allowed).`
      case 'LEADING_ZERO_PRERELEASE_NUM':
        return `${seg}: Numeric identifier #${idx}${tok} must not have leading zeros.`
      case 'EMPTY_BUILD':
        return `${seg}: Trailing "+" found with empty build metadata section.`
      case 'EMPTY_BUILD_ID':
        return `${seg}: Identifier #${idx} is empty (check consecutive or trailing dots).`
      case 'INVALID_BUILD_CHAR':
        return `${seg}: Identifier #${idx}${tok} contains invalid characters (only [0-9A-Za-z-] allowed).`
    }
  }

  if (lang === 'ja-JP') {
    switch (err.code) {
      case 'EMPTY_INPUT':
        return `${seg}: バージョン文字列が空です。`
      case 'LEADING_V':
        return `${seg}: SemVer 2.0.0 では先頭の "${err.token}" 接頭辞は許可されません（例: 1.2.3）。`
      case 'WHITESPACE_INSIDE':
        return `${seg}: バージョン文字列の途中に空白を含めることはできません。`
      case 'CORE_PARTS_COUNT':
        return `${seg}: MAJOR.MINOR.PATCH の 3 部構成が必要です（入力:${tok}）。`
      case 'EMPTY_CORE_PART':
        return `${seg}: 値が空です。`
      case 'INVALID_CORE_DIGITS':
        return `${seg}: 半角数字 0-9 のみ使用できます（入力:${tok}）。`
      case 'LEADING_ZERO_CORE':
        return `${seg}: SemVer 2.0.0 では数値部の先頭ゼロは禁止されています（入力:${tok}）。`
      case 'CORE_OUT_OF_RANGE':
        return `${seg}: 安全な整数範囲を超えています（${err.token}）。`
      case 'EMPTY_PRERELEASE':
        return `${seg}: "-" の後にプレリリース識別子がありません。`
      case 'EMPTY_PRERELEASE_ID':
        return `${seg}: ${idx} 番目の識別子が空です（連続するドットや末尾のドットを確認してください）。`
      case 'INVALID_PRERELEASE_CHAR':
        return `${seg}: ${idx} 番目の識別子${tok}に不正な文字が含まれています（[0-9A-Za-z-] のみ可）。`
      case 'LEADING_ZERO_PRERELEASE_NUM':
        return `${seg}: 数値のみの識別子 #${idx}${tok} に先頭ゼロは使えません。`
      case 'EMPTY_BUILD':
        return `${seg}: "+" の後にビルドメタデータがありません。`
      case 'EMPTY_BUILD_ID':
        return `${seg}: ${idx} 番目の識別子が空です（連続するドットや末尾のドットを確認してください）。`
      case 'INVALID_BUILD_CHAR':
        return `${seg}: ${idx} 番目の識別子${tok}に不正な文字が含まれています（[0-9A-Za-z-] のみ可）。`
    }
  }

  switch (err.code) {
    case 'EMPTY_INPUT':
      return `${seg}：版本号不能为空。`
    case 'LEADING_V':
      return `${seg}：SemVer 2.0.0 不允许前导 "${err.token}" 前缀（请去掉后使用，如 1.2.3）。`
    case 'WHITESPACE_INSIDE':
      return `${seg}：版本号中间不能包含空白字符。`
    case 'CORE_PARTS_COUNT':
      return `${seg}：必须为 3 段点分数字（MAJOR.MINOR.PATCH），当前为${tok}。`
    case 'EMPTY_CORE_PART':
      return `${seg}：该段为空。`
    case 'INVALID_CORE_DIGITS':
      return `${seg}：只能包含数字 0-9，当前为${tok}。`
    case 'LEADING_ZERO_CORE':
      return `${seg}：SemVer 2.0.0 禁止数字段出现前导零，当前为${tok}。`
    case 'CORE_OUT_OF_RANGE':
      return `${seg}：数值超出安全整数范围（${err.token}）。`
    case 'EMPTY_PRERELEASE':
      return `${seg}："-" 后面的预发布标识符不能为空。`
    case 'EMPTY_PRERELEASE_ID':
      return `${seg}：第 ${idx} 个标识符为空（请检查连续点号或首尾点号）。`
    case 'INVALID_PRERELEASE_CHAR':
      return `${seg}：第 ${idx} 个标识符${tok} 包含非法字符（仅允许 [0-9A-Za-z-]）。`
    case 'LEADING_ZERO_PRERELEASE_NUM':
      return `${seg}：第 ${idx} 个纯数字标识符${tok} 不能包含前导零。`
    case 'EMPTY_BUILD':
      return `${seg}："+" 后面的构建元数据不能为空。`
    case 'EMPTY_BUILD_ID':
      return `${seg}：第 ${idx} 个标识符为空（请检查连续点号或首尾点号）。`
    case 'INVALID_BUILD_CHAR':
      return `${seg}：第 ${idx} 个标识符${tok} 包含非法字符（仅允许 [0-9A-Za-z-]）。`
  }
}

function formatRangeError(err: RangeParseError, lang: Language): string {
  const bNum = err.branchIndex + 1
  const tok = err.token ? ` "${err.token}"` : ''
  const vDetail = err.versionError ? ` (${formatParseError(err.versionError, lang)})` : ''

  if (lang === 'en-US') {
    switch (err.code) {
      case 'EMPTY_RANGE':
        return 'Range expression cannot be empty.'
      case 'EMPTY_OR_BRANCH':
        return `OR branch #${bNum} is empty (check leading/trailing or consecutive "||").`
      case 'MALFORMED_HYPHEN_RANGE':
        return `OR branch #${bNum}: Malformed hyphen range${tok}. Expected "A - B" with two valid version endpoints.`
      case 'DANGLING_OPERATOR':
        return `OR branch #${bNum}: Operator${tok} is missing a version operand.`
      case 'INVALID_OPERATOR':
        return `OR branch #${bNum}: Unsupported operator in${tok}. Allowed operators: ^, ~, >=, <=, >, <, =.`
      case 'WILDCARD_FOLLOWED_BY_PART':
        return `OR branch #${bNum}: Wildcard cannot be followed by a numeric segment in${tok}.`
      case 'WILDCARD_WITH_PRERELEASE':
        return `OR branch #${bNum}: Partial/wildcard version${tok} cannot carry pre-release or build metadata.`
      case 'INVALID_COMPARATOR_VERSION':
        return `OR branch #${bNum}: Invalid comparator version${tok}${vDetail}.`
    }
  }

  if (lang === 'ja-JP') {
    switch (err.code) {
      case 'EMPTY_RANGE':
        return '範囲式が空です。'
      case 'EMPTY_OR_BRANCH':
        return `OR 分岐 #${bNum} が空です（先頭・末尾または連続する "||" を確認してください）。`
      case 'MALFORMED_HYPHEN_RANGE':
        return `OR 分岐 #${bNum}: ハイフン範囲${tok}の形式が不正です。"A - B" の形式で指定してください。`
      case 'DANGLING_OPERATOR':
        return `OR 分岐 #${bNum}: 演算子${tok}の後にバージョンが指定されていません。`
      case 'INVALID_OPERATOR':
        return `OR 分岐 #${bNum}: ${tok} に未対応の演算子が含まれています（対応: ^, ~, >=, <=, >, <, =）。`
      case 'WILDCARD_FOLLOWED_BY_PART':
        return `OR 分岐 #${bNum}: ${tok} でワイルドカードの後に数値セグメントは置けません。`
      case 'WILDCARD_WITH_PRERELEASE':
        return `OR 分岐 #${bNum}: ワイルドカード／省略バージョン${tok}にプレリリースやビルドメタデータは付けられません。`
      case 'INVALID_COMPARATOR_VERSION':
        return `OR 分岐 #${bNum}: 比較対象バージョン${tok}が不正です${vDetail}。`
    }
  }

  switch (err.code) {
    case 'EMPTY_RANGE':
      return '范围表达式不能为空。'
    case 'EMPTY_OR_BRANCH':
      return `第 ${bNum} 个 "||" 分支为空（请检查首尾或连续的 "||"）。`
    case 'MALFORMED_HYPHEN_RANGE':
      return `第 ${bNum} 个分支的连字符范围${tok} 格式不合法，应为 "A - B"（两端为合法版本号且不含比较运算符）。`
    case 'DANGLING_OPERATOR':
      return `第 ${bNum} 个分支中的运算符${tok} 缺少后续版本号。`
    case 'INVALID_OPERATOR':
      return `第 ${bNum} 个分支中${tok} 使用了不支持的运算符（仅支持 ^、~、>=、<=、>、<、=）。`
    case 'WILDCARD_FOLLOWED_BY_PART':
      return `第 ${bNum} 个分支中${tok} 通配符后面不能再跟数字段。`
    case 'WILDCARD_WITH_PRERELEASE':
      return `第 ${bNum} 个分支中不完整/通配版本号${tok} 不能附加预发布或构建元数据。`
    case 'INVALID_COMPARATOR_VERSION':
      return `第 ${bNum} 个分支中的版本号${tok} 不合法${vDetail}。`
  }
}

function formatCompareStepRule(step: CompareStep, lang: Language): string {
  const idx = step.prereleaseIndex !== undefined ? step.prereleaseIndex + 1 : 0
  if (lang === 'en-US') {
    switch (step.rule) {
      case 'major':
        return 'Compare Major numerically'
      case 'minor':
        return 'Compare Minor numerically'
      case 'patch':
        return 'Compare Patch numerically'
      case 'prerelease-presence':
        return 'Normal version has higher precedence than a pre-release version'
      case 'prerelease-numeric':
        return `Pre-release #${idx}: both numeric, compare numerically`
      case 'prerelease-numeric-vs-alpha':
        return `Pre-release #${idx}: numeric identifier has lower precedence than non-numeric`
      case 'prerelease-lexical':
        return `Pre-release #${idx}: compare lexically in ASCII sort order`
      case 'prerelease-length':
        return 'Larger set of pre-release fields has higher precedence'
      case 'build-ignored':
        return 'Build metadata is ignored for version precedence (SemVer 2.0.0 §10)'
    }
  }
  if (lang === 'ja-JP') {
    switch (step.rule) {
      case 'major':
        return 'Major を数値比較'
      case 'minor':
        return 'Minor を数値比較'
      case 'patch':
        return 'Patch を数値比較'
      case 'prerelease-presence':
        return 'プレリリース無し（正式版）の方がプレリリース有りより高い優先度'
      case 'prerelease-numeric':
        return `Pre-release #${idx}: 数値同士のため数値として比較`
      case 'prerelease-numeric-vs-alpha':
        return `Pre-release #${idx}: 数値識別子は英字含む識別子より優先度が低い`
      case 'prerelease-lexical':
        return `Pre-release #${idx}: ASCII 辞書順で比較`
      case 'prerelease-length':
        return 'ここまでの識別子が一致するため、識別子数が多い方が高い優先度'
      case 'build-ignored':
        return 'ビルドメタデータは優先順位比較の対象外（SemVer 2.0.0 §10）'
    }
  }
  switch (step.rule) {
    case 'major':
      return '按数值比较主版本号 (major)'
    case 'minor':
      return '按数值比较次版本号 (minor)'
    case 'patch':
      return '按数值比较修订号 (patch)'
    case 'prerelease-presence':
      return '无 prerelease 的正式版本优先级高于有 prerelease 的预发布版本'
    case 'prerelease-numeric':
      return `预发布第 ${idx} 段：均为纯数字，按数值大小比较`
    case 'prerelease-numeric-vs-alpha':
      return `预发布第 ${idx} 段：纯数字标识符优先级低于含字母/连字符的标识符`
    case 'prerelease-lexical':
      return `预发布第 ${idx} 段：按 ASCII 字典序比较`
    case 'prerelease-length':
      return '前缀标识符均相等，字段数更多者优先级更高'
    case 'build-ignored':
      return '构建元数据 (+build) 不参与版本优先级比较（SemVer 2.0.0 §10）'
  }
}

function getUiCopy(lang: Language) {
  if (lang === 'en-US') {
    return {
      tabs: {
        parse: 'Parse Single Version',
        compare: 'Compare Two Versions',
        range: 'Range Satisfaction',
      },
      presets: 'Quick Examples',
      reset: 'Reset',
      copyResult: 'Copy Result',
      localBadge: 'SemVer 2.0.0 · 100% Local',
      versionLabel: 'Version String',
      versionPlaceholder: 'e.g. 2.4.1-beta.2+exp.sha.5114f85',
      leftVersion: 'Version A',
      rightVersion: 'Version B',
      swap: 'Swap',
      rangeVersionLabel: 'Target Version',
      rangeExprLabel: 'Range Expression',
      rangeExprPlaceholder: 'e.g. ^1.4.0 || >=2.0.0 <3.0.0',
      includePrerelease: 'Include prereleases across tuples (non-default)',
      validBadge: 'Valid SemVer 2.0.0',
      invalidBadge: 'Invalid SemVer',
      normalized: 'Normalized',
      major: 'Major',
      minor: 'Minor',
      patch: 'Patch',
      prerelease: 'Pre-release',
      build: 'Build Metadata',
      none: '(none)',
      numericTag: 'num',
      alphaTag: 'ascii',
      compareConclusion: 'Comparison Conclusion',
      greaterThan: 'is greater than',
      lessThan: 'is less than',
      equalTo: 'has equal precedence to',
      buildDiffNote: 'Note: Build metadata differs, but SemVer 2.0.0 ignores build metadata when determining version precedence.',
      stepBreakdown: 'Segment-by-Segment Breakdown',
      colField: 'Segment',
      colLeft: 'Version A',
      colRight: 'Version B',
      colResult: 'Result',
      colRule: 'SemVer Rule',
      ignoredLabel: 'Ignored',
      satisfiedBadge: 'Satisfied',
      unsatisfiedBadge: 'Not Satisfied',
      matchedBranchesLabel: 'Matched OR Branch(es)',
      branchLabel: 'Branch',
      expandedLabel: 'Expanded',
      prereleaseBlockedNote:
        'All numeric comparators passed, but SemVer range rules exclude pre-release versions unless a comparator in the same branch targets the exact same major.minor.patch tuple with a pre-release tag.',
      rangeBuildNote: 'Build metadata on the target version is ignored during range evaluation.',
      specNoteTitle: 'SemVer 2.0.0 Rules & Range Notes',
      specNotes: [
        'Build metadata (+build) NEVER participates in version precedence comparison or range satisfaction.',
        'Pre-release precedence: normal > pre-release; numeric identifiers compare as integers; alphanumeric compare in ASCII order; numeric < non-numeric; more fields > fewer fields.',
        'Supported range syntax: ^ (caret), ~ (tilde), >=, <=, >, <, =, exact version, x-ranges (1.2.x / 1.x / *), || (OR), space (AND), and hyphen ranges (1.2.3 - 2.3.4).',
        'Invalid versions or invalid range syntax always report an explicit error instead of silently returning "Not Satisfied".',
      ],
    }
  }

  if (lang === 'ja-JP') {
    return {
      tabs: {
        parse: '単一バージョン解析',
        compare: '2バージョン比較',
        range: '範囲式チェック',
      },
      presets: 'サンプル例',
      reset: 'リセット',
      copyResult: '結果をコピー',
      localBadge: 'SemVer 2.0.0・完全ローカル',
      versionLabel: 'バージョン文字列',
      versionPlaceholder: '例: 2.4.1-beta.2+exp.sha.5114f85',
      leftVersion: 'バージョン A',
      rightVersion: 'バージョン B',
      swap: '入れ替え',
      rangeVersionLabel: '検証対象バージョン',
      rangeExprLabel: '範囲式',
      rangeExprPlaceholder: '例: ^1.4.0 || >=2.0.0 <3.0.0',
      includePrerelease: '異なるタプルのプレリリースも許可（非標準）',
      validBadge: '有効な SemVer 2.0.0',
      invalidBadge: '不正な SemVer',
      normalized: '正規化表記',
      major: 'Major',
      minor: 'Minor',
      patch: 'Patch',
      prerelease: 'Pre-release',
      build: 'Build メタデータ',
      none: '（なし）',
      numericTag: '数値',
      alphaTag: 'ASCII',
      compareConclusion: '比較結果',
      greaterThan: 'の方が新しい（大きい）',
      lessThan: 'の方が古い（小さい）',
      equalTo: 'と同じ優先順位',
      buildDiffNote: '注記：ビルドメタデータは異なりますが、SemVer 2.0.0 では優先順位比較に含めません。',
      stepBreakdown: 'セグメント別比較内訳',
      colField: '比較項目',
      colLeft: 'バージョン A',
      colRight: 'バージョン B',
      colResult: '判定',
      colRule: '適用ルール',
      ignoredLabel: '対象外',
      satisfiedBadge: '条件を満たす',
      unsatisfiedBadge: '条件を満たさない',
      matchedBranchesLabel: '一致した OR 分岐',
      branchLabel: '分岐',
      expandedLabel: '展開形',
      prereleaseBlockedNote:
        '数値比較はすべて通過しましたが、標準の SemVer 範囲仕様では同一 major.minor.patch にプレリリース指定がある分岐のみプレリリース版を許可します。',
      rangeBuildNote: '対象バージョンのビルドメタデータ（+build）は範囲判定では無視されます。',
      specNoteTitle: 'SemVer 2.0.0 口径・範囲仕様メモ',
      specNotes: [
        'ビルドメタデータ（+build）はバージョン比較および範囲判定には一切関与しません。',
        'プレリリース優先順位：正式版 > プレリリース版、数値識別子は数値比較、英字含む識別子は ASCII 順、数値 < 非数値、識別子数が多い方が大。',
        '対応範囲構文：^、~、>=、<=、>、<、=、完全一致、x ワイルドカード（1.2.x / 1.x / *）、||（OR）、空白（AND）、ハイフン範囲（1.2.3 - 2.3.4）。',
        '不正なバージョンや構文エラーの範囲式は「不一致」として黙殺せず、明示的なエラーを返します。',
      ],
    }
  }

  return {
    tabs: {
      parse: '单版本解析',
      compare: '两版本比较',
      range: '范围满足校验',
    },
    presets: '快捷示例',
    reset: '重置',
    copyResult: '复制结果',
    localBadge: 'SemVer 2.0.0 · 纯本地计算',
    versionLabel: '版本号',
    versionPlaceholder: '例如 2.4.1-beta.2+exp.sha.5114f85',
    leftVersion: '版本 A',
    rightVersion: '版本 B',
    swap: '对调',
    rangeVersionLabel: '待校验版本号',
    rangeExprLabel: '范围表达式',
    rangeExprPlaceholder: '例如 ^1.4.0 || >=2.0.0 <3.0.0',
    includePrerelease: '允许跨版本段匹配预发布版（非默认严格模式）',
    validBadge: '合法 SemVer 2.0.0',
    invalidBadge: '版本号不合法',
    normalized: '规范化表示',
    major: '主版本 (Major)',
    minor: '次版本 (Minor)',
    patch: '修订号 (Patch)',
    prerelease: '预发布 (Prerelease)',
    build: '构建元数据 (Build)',
    none: '（无）',
    numericTag: '数值',
    alphaTag: 'ASCII',
    compareConclusion: '比较结论',
    greaterThan: '大于',
    lessThan: '小于',
    equalTo: '优先级等于',
    buildDiffNote: '注意：两者的构建元数据（+build）不同，但依据 SemVer 2.0.0 规范，构建元数据不参与版本优先级比较。',
    stepBreakdown: '逐段比较说明',
    colField: '比较字段',
    colLeft: '版本 A',
    colRight: '版本 B',
    colResult: '结果',
    colRule: '依据规则',
    ignoredLabel: '不参与',
    satisfiedBadge: '满足范围',
    unsatisfiedBadge: '不满足范围',
    matchedBranchesLabel: '命中的 OR 分支',
    branchLabel: '分支',
    expandedLabel: '等价展开',
    prereleaseBlockedNote:
      '所有数值比较器均已通过，但按 SemVer 范围默认规则：预发布版本仅在同分支存在相同 major.minor.patch 且显式带预发布标签的比较器时才被匹配。',
    rangeBuildNote: '待校验版本中的构建元数据（+build）不参与范围比较。',
    specNoteTitle: 'SemVer 2.0.0 口径说明',
    specNotes: [
      '构建元数据（+build）不参与版本大小比较与范围满足判定。',
      '预发布优先级规则：无 prerelease 正式版 > 有 prerelease 预发布版；纯数字标识符按数值比较；含字母/连字符按 ASCII 字典序比较；纯数字 < 非纯数字；前缀相等时字段数多者更大。',
      '范围表达式支持：^、~、>=、<=、>、<、=、精确版本、x 通配（1.2.x / 1.x / *）、|| 或、空格与（AND）以及连字符范围（1.2.3 - 2.3.4）。',
      '非法版本号或非法范围语法会明确指出错误位置与原因，绝不静默当作“不满足”。',
    ],
  }
}

export default function SemverChecker() {
  const { language } = useI18n()
  const ui = useMemo(() => getUiCopy(language), [language])

  const [mode, setMode] = useState<Mode>('parse')

  // Mode 1: Parse
  const [singleVersion, setSingleVersion] = useState('2.4.1-beta.2+exp.sha.5114f85')

  // Mode 2: Compare
  const [leftVersion, setLeftVersion] = useState('1.0.0-alpha.2')
  const [rightVersion, setRightVersion] = useState('1.0.0-alpha.10')

  // Mode 3: Range
  const [rangeVersion, setRangeVersion] = useState('2.3.1')
  const [rangeExpr, setRangeExpr] = useState('^1.4.0 || ^2.0.0')
  const [includePrerelease, setIncludePrerelease] = useState(false)

  const parseResult = useMemo(() => parseSemver(singleVersion), [singleVersion])
  const compareResult = useMemo(
    () => compareSemver(leftVersion, rightVersion),
    [leftVersion, rightVersion]
  )
  const rangeResult = useMemo(
    () => checkSemverRange(rangeVersion, rangeExpr, { includePrerelease }),
    [rangeVersion, rangeExpr, includePrerelease]
  )

  const handleReset = () => {
    if (mode === 'parse') {
      setSingleVersion('2.4.1-beta.2+exp.sha.5114f85')
    } else if (mode === 'compare') {
      setLeftVersion('1.0.0-alpha.2')
      setRightVersion('1.0.0-alpha.10')
    } else {
      setRangeVersion('2.3.1')
      setRangeExpr('^1.4.0 || ^2.0.0')
      setIncludePrerelease(false)
    }
  }

  const copySummary = useMemo(() => {
    if (mode === 'parse') {
      if (!parseResult.ok) {
        return `Invalid SemVer (${singleVersion.trim()}): ${formatParseError(parseResult.error, language)}`
      }
      const v = parseResult.value
      return [
        `SemVer: ${v.normalized}`,
        `Major: ${v.major}`,
        `Minor: ${v.minor}`,
        `Patch: ${v.patch}`,
        `Prerelease: ${v.prerelease.length > 0 ? v.prerelease.join('.') : '(none)'}`,
        `Build: ${v.build.length > 0 ? v.build.join('.') : '(none)'}`,
      ].join('\n')
    }

    if (mode === 'compare') {
      if (!compareResult.ok) return ''
      const lines = [
        `${compareResult.left.normalized} ${compareResult.operator} ${compareResult.right.normalized}`,
        ...compareResult.steps.map(
          s => `- ${s.field}: ${s.leftValue} vs ${s.rightValue} -> ${s.result === 'ignored' ? 'ignored' : s.result < 0 ? '<' : s.result > 0 ? '>' : '='} (${formatCompareStepRule(s, language)})`
        ),
      ]
      return lines.join('\n')
    }

    if (!rangeResult.ok) return ''
    const matched = rangeResult.matchedBranches.map(b => `#${b.index + 1} (${b.raw})`).join(', ')
    return [
      `Version: ${rangeResult.version.normalized}`,
      `Range: ${rangeResult.range}`,
      `Satisfied: ${rangeResult.satisfied ? 'YES' : 'NO'}`,
      ...(rangeResult.satisfied ? [`Matched Branch(es): ${matched}`] : []),
    ].join('\n')
  }, [mode, parseResult, singleVersion, compareResult, rangeResult, language])

  return (
    <ToolPage>
      <div className="space-y-5">
        {/* Top bar: mode tabs + reset + copy */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'parse', icon: Layers, label: ui.tabs.parse },
                { id: 'compare', icon: GitCompareArrows, label: ui.tabs.compare },
                { id: 'range', icon: ShieldCheck, label: ui.tabs.range },
              ] as const
            ).map(tab => {
              const Icon = tab.icon
              const active = mode === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMode(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
              <Sparkles className="w-3.5 h-3.5" />
              {ui.localBadge}
            </span>
            <button
              type="button"
              onClick={handleReset}
              className="btn-ghost btn-sm inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{ui.reset}</span>
            </button>
            <CopyButton text={copySummary} label={ui.copyResult} />
          </div>
        </div>

        {/* Mode 1: Parse single version */}
        {mode === 'parse' && (
          <div className="space-y-4">
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.presets}:
                </span>
                {PARSE_PRESETS.map(p => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSingleVersion(p.version)}
                    className="text-xs px-2.5 py-1 rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 text-gray-700 dark:text-gray-200 hover:border-brand-500 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
                  >
                    {p.label[language]}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  {ui.versionLabel}
                </label>
                <input
                  type="text"
                  value={singleVersion}
                  onChange={e => setSingleVersion(e.target.value)}
                  placeholder={ui.versionPlaceholder}
                  spellCheck={false}
                  className="w-full font-mono text-base px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>

            {parseResult.ok ? (
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-white dark:bg-gray-900 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-semibold">
                    <CheckCircle2 className="w-5 h-5" />
                    <span>{ui.validBadge}</span>
                  </div>
                  <div className="text-sm font-mono text-gray-600 dark:text-gray-300">
                    {ui.normalized}: <span className="font-semibold text-gray-900 dark:text-gray-100">{parseResult.value.normalized}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950/60 p-3.5">
                    <div className="text-xs text-gray-500 dark:text-gray-400">{ui.major}</div>
                    <div className="mt-1 font-mono text-xl font-bold text-gray-900 dark:text-gray-100">
                      {parseResult.value.major}
                    </div>
                  </div>
                  <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950/60 p-3.5">
                    <div className="text-xs text-gray-500 dark:text-gray-400">{ui.minor}</div>
                    <div className="mt-1 font-mono text-xl font-bold text-gray-900 dark:text-gray-100">
                      {parseResult.value.minor}
                    </div>
                  </div>
                  <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950/60 p-3.5">
                    <div className="text-xs text-gray-500 dark:text-gray-400">{ui.patch}</div>
                    <div className="mt-1 font-mono text-xl font-bold text-gray-900 dark:text-gray-100">
                      {parseResult.value.patch}
                    </div>
                  </div>
                  <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950/60 p-3.5">
                    <div className="text-xs text-gray-500 dark:text-gray-400">{ui.prerelease}</div>
                    {parseResult.value.prereleaseIds.length > 0 ? (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {parseResult.value.prereleaseIds.map((id, i) => (
                          <span
                            key={i}
                            className="inline-flex items-center gap-1 font-mono text-xs px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                          >
                            {id.raw}
                            <span className="text-[10px] opacity-75">
                              ({id.isNumeric ? ui.numericTag : ui.alphaTag})
                            </span>
                          </span>
                        ))}
                      </div>
                    ) : (
                      <div className="mt-1 text-sm text-gray-400">{ui.none}</div>
                    )}
                  </div>
                  <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950/60 p-3.5">
                    <div className="text-xs text-gray-500 dark:text-gray-400">{ui.build}</div>
                    {parseResult.value.build.length > 0 ? (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {parseResult.value.build.map((b, i) => (
                          <span
                            key={i}
                            className="font-mono text-xs px-2 py-0.5 rounded bg-sky-100 dark:bg-sky-950/70 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-800"
                          >
                            {b}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <div className="mt-1 text-sm text-gray-400">{ui.none}</div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-red-200 dark:border-red-800/70 bg-red-50/70 dark:bg-red-950/30 p-4 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-red-700 dark:text-red-300">
                    {ui.invalidBadge}
                  </div>
                  <p className="mt-1 text-sm text-red-700/90 dark:text-red-300/90">
                    {formatParseError(parseResult.error, language)}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Mode 2: Compare two versions */}
        {mode === 'compare' && (
          <div className="space-y-4">
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.presets}:
                </span>
                {COMPARE_PRESETS.map(p => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setLeftVersion(p.left)
                      setRightVersion(p.right)
                    }}
                    className="text-xs px-2.5 py-1 rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 text-gray-700 dark:text-gray-200 hover:border-brand-500 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
                  >
                    {p.label[language]}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-3 items-end">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                    {ui.leftVersion}
                  </label>
                  <input
                    type="text"
                    value={leftVersion}
                    onChange={e => setLeftVersion(e.target.value)}
                    spellCheck={false}
                    className="w-full font-mono text-base px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const prevLeft = leftVersion
                    setLeftVersion(rightVersion)
                    setRightVersion(prevLeft)
                  }}
                  title={ui.swap}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-sm text-gray-700 dark:text-gray-200 transition-colors"
                >
                  <ArrowLeftRight className="w-4 h-4" />
                  <span className="md:hidden">{ui.swap}</span>
                </button>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                    {ui.rightVersion}
                  </label>
                  <input
                    type="text"
                    value={rightVersion}
                    onChange={e => setRightVersion(e.target.value)}
                    spellCheck={false}
                    className="w-full font-mono text-base px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
              </div>
            </div>

            {compareResult.ok ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-3">
                  <div className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                    {ui.compareConclusion}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 font-mono text-xl font-bold">
                    <span className="px-3 py-1 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100">
                      {compareResult.left.normalized}
                    </span>
                    <span
                      className={`px-3 py-1 rounded-lg ${
                        compareResult.order === 0
                          ? 'bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300'
                          : 'bg-brand-100 dark:bg-brand-950 text-brand-700 dark:text-brand-300'
                      }`}
                    >
                      {compareResult.operator}
                    </span>
                    <span className="px-3 py-1 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100">
                      {compareResult.right.normalized}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    <span className="font-mono font-medium">{compareResult.left.normalized}</span>{' '}
                    {compareResult.order > 0
                      ? ui.greaterThan
                      : compareResult.order < 0
                        ? ui.lessThan
                        : ui.equalTo}{' '}
                    <span className="font-mono font-medium">{compareResult.right.normalized}</span>
                  </p>
                  {compareResult.buildMetadataDiffers && (
                    <div className="flex items-start gap-2 text-xs rounded-lg bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/70 text-sky-800 dark:text-sky-200 p-3">
                      <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
                      <span>{ui.buildDiffNote}</span>
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-3">
                  <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {ui.stepBreakdown}
                  </h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left border-collapse">
                      <thead>
                        <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                          <th className="py-2 pr-3 font-medium">{ui.colField}</th>
                          <th className="py-2 px-3 font-medium">{ui.colLeft}</th>
                          <th className="py-2 px-3 font-medium">{ui.colRight}</th>
                          <th className="py-2 px-3 font-medium">{ui.colResult}</th>
                          <th className="py-2 pl-3 font-medium">{ui.colRule}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                        {compareResult.steps.map((step, idx) => (
                          <tr
                            key={idx}
                            className={
                              step.result !== 0 && step.result !== 'ignored'
                                ? 'bg-brand-50/50 dark:bg-brand-950/20'
                                : ''
                            }
                          >
                            <td className="py-2.5 pr-3 font-mono text-xs font-medium text-gray-800 dark:text-gray-200">
                              {step.field}
                            </td>
                            <td className="py-2.5 px-3 font-mono text-gray-900 dark:text-gray-100">
                              {step.leftValue}
                            </td>
                            <td className="py-2.5 px-3 font-mono text-gray-900 dark:text-gray-100">
                              {step.rightValue}
                            </td>
                            <td className="py-2.5 px-3 font-mono font-semibold">
                              {step.result === 'ignored' ? (
                                <span className="text-xs px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-500">
                                  {ui.ignoredLabel}
                                </span>
                              ) : step.result === 0 ? (
                                <span className="text-gray-500">=</span>
                              ) : step.result > 0 ? (
                                <span className="text-emerald-600 dark:text-emerald-400">&gt;</span>
                              ) : (
                                <span className="text-amber-600 dark:text-amber-400">&lt;</span>
                              )}
                            </td>
                            <td className="py-2.5 pl-3 text-xs text-gray-600 dark:text-gray-300">
                              {formatCompareStepRule(step, language)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-red-200 dark:border-red-800/70 bg-red-50/70 dark:bg-red-950/30 p-4 space-y-2">
                {compareResult.leftError && (
                  <div className="flex items-start gap-2.5 text-sm text-red-700 dark:text-red-300">
                    <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span>
                      <strong>{ui.leftVersion}:</strong>{' '}
                      {formatParseError(compareResult.leftError, language)}
                    </span>
                  </div>
                )}
                {compareResult.rightError && (
                  <div className="flex items-start gap-2.5 text-sm text-red-700 dark:text-red-300">
                    <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span>
                      <strong>{ui.rightVersion}:</strong>{' '}
                      {formatParseError(compareResult.rightError, language)}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Mode 3: Range satisfaction */}
        {mode === 'range' && (
          <div className="space-y-4">
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.presets}:
                </span>
                {RANGE_PRESETS.map(p => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setRangeVersion(p.version)
                      setRangeExpr(p.range)
                    }}
                    className="text-xs px-2.5 py-1 rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 text-gray-700 dark:text-gray-200 hover:border-brand-500 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
                  >
                    {p.label[language]}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                    {ui.rangeVersionLabel}
                  </label>
                  <input
                    type="text"
                    value={rangeVersion}
                    onChange={e => setRangeVersion(e.target.value)}
                    placeholder={ui.versionPlaceholder}
                    spellCheck={false}
                    className="w-full font-mono text-base px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                    {ui.rangeExprLabel}
                  </label>
                  <input
                    type="text"
                    value={rangeExpr}
                    onChange={e => setRangeExpr(e.target.value)}
                    placeholder={ui.rangeExprPlaceholder}
                    spellCheck={false}
                    className="w-full font-mono text-base px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includePrerelease}
                  onChange={e => setIncludePrerelease(e.target.checked)}
                  className="rounded border-gray-300 dark:border-gray-700 text-brand-600 focus:ring-brand-500"
                />
                <span>{ui.includePrerelease}</span>
              </label>
            </div>

            {rangeResult.ok ? (
              <div className="space-y-4">
                <div
                  className={`rounded-xl border p-5 space-y-3 ${
                    rangeResult.satisfied
                      ? 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/40 dark:bg-emerald-950/20'
                      : 'border-amber-200 dark:border-amber-800/70 bg-amber-50/40 dark:bg-amber-950/20'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div
                      className={`inline-flex items-center gap-2 text-lg font-bold ${
                        rangeResult.satisfied
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {rangeResult.satisfied ? (
                        <CheckCircle2 className="w-5 h-5" />
                      ) : (
                        <XCircle className="w-5 h-5" />
                      )}
                      <span>
                        {rangeResult.satisfied ? ui.satisfiedBadge : ui.unsatisfiedBadge}
                      </span>
                    </div>
                    <div className="font-mono text-sm text-gray-700 dark:text-gray-300">
                      {rangeResult.version.normalized}{' '}
                      <span className="text-gray-400">∈</span> {rangeResult.range}
                    </div>
                  </div>

                  {rangeResult.matchedBranches.length > 0 && (
                    <div className="text-sm text-emerald-800 dark:text-emerald-300">
                      <span className="font-medium">{ui.matchedBranchesLabel}: </span>
                      {rangeResult.matchedBranches.map((b, i) => (
                        <span
                          key={b.index}
                          className="inline-flex items-center font-mono text-xs px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/60 mr-1.5"
                        >
                          {ui.branchLabel} #{b.index + 1}: {b.raw}
                          {i < rangeResult.matchedBranches.length - 1 ? '' : ''}
                        </span>
                      ))}
                    </div>
                  )}

                  {rangeResult.buildMetadataIgnored && (
                    <div className="flex items-start gap-2 text-xs text-sky-800 dark:text-sky-200 bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/70 rounded-lg p-2.5">
                      <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
                      <span>{ui.rangeBuildNote}</span>
                    </div>
                  )}
                </div>

                {/* Branch-by-branch breakdown */}
                <div className="grid grid-cols-1 gap-3">
                  {rangeResult.branches.map(branch => (
                    <div
                      key={branch.index}
                      className={`rounded-xl border p-4 space-y-2.5 bg-white dark:bg-gray-900 ${
                        branch.satisfied
                          ? 'border-emerald-300 dark:border-emerald-800'
                          : 'border-gray-200 dark:border-gray-800'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {branch.satisfied ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <XCircle className="w-4 h-4 text-gray-400" />
                          )}
                          <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                            {ui.branchLabel} #{branch.index + 1}
                          </span>
                          <code className="text-xs font-mono px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200">
                            {branch.raw}
                          </code>
                        </div>
                        <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                          {ui.expandedLabel}: {branch.expanded}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {branch.comparators.map((comp, idx) => (
                          <span
                            key={idx}
                            className={`inline-flex items-center gap-1 font-mono text-xs px-2.5 py-1 rounded-md border ${
                              comp.passed
                                ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                                : 'border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300'
                            }`}
                          >
                            {comp.passed ? '✓' : '✗'} {comp.raw}
                          </span>
                        ))}
                      </div>

                      {branch.prereleaseBlocked && (
                        <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 rounded-lg p-2.5">
                          {ui.prereleaseBlockedNote}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-red-200 dark:border-red-800/70 bg-red-50/70 dark:bg-red-950/30 p-4 space-y-2">
                {rangeResult.versionError && (
                  <div className="flex items-start gap-2.5 text-sm text-red-700 dark:text-red-300">
                    <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span>
                      <strong>{ui.rangeVersionLabel}:</strong>{' '}
                      {formatParseError(rangeResult.versionError, language)}
                    </span>
                  </div>
                )}
                {rangeResult.rangeError && (
                  <div className="flex items-start gap-2.5 text-sm text-red-700 dark:text-red-300">
                    <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span>
                      <strong>{ui.rangeExprLabel}:</strong>{' '}
                      {formatRangeError(rangeResult.rangeError, language)}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Spec notes card */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/80 dark:bg-gray-900/60 p-4 space-y-2">
          <div className="flex items-center gap-1.5 text-sm font-semibold text-gray-800 dark:text-gray-200">
            <Info className="w-4 h-4 text-brand-600 dark:text-brand-400" />
            <span>{ui.specNoteTitle}</span>
          </div>
          <ul className="list-disc pl-5 space-y-1 text-xs text-gray-600 dark:text-gray-400">
            {ui.specNotes.map((note, idx) => (
              <li key={idx}>{note}</li>
            ))}
          </ul>
        </div>
      </div>
    </ToolPage>
  )
}
