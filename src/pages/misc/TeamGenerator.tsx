import { useState, useMemo, useCallback } from 'react'
import {
  Users,
  Shuffle,
  RotateCcw,
  Trash2,
  ShieldCheck,
  AlertCircle,
  Layers,
  UserCheck,
  Sparkles,
  ListChecks,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  MIN_MEMBERS,
  MAX_MEMBERS,
  MIN_GROUPS,
  MAX_GROUPS,
  MIN_GROUP_SIZE,
  MAX_GROUP_SIZE,
  TEAM_PRESETS,
  parseMemberList,
  generateTeams,
  formatTeamsForCopy,
  type SupportedLocale,
  type SplitMode,
  type RemainderStrategy,
  type TeamNameStyle,
  type CopyFormat,
  type TeamErrorCode,
  type GenerateTeamsResult,
} from '../../lib/teamGenerator'

interface TeamCopy {
  privacyBadge: string
  privacyNote: string
  inputTitle: string
  inputPlaceholder: string
  inputHint: string
  countBadge: (count: number) => string
  removedMeta: (empty: number, dupes: number) => string
  presetsLabel: string
  clearList: string
  settingsTitle: string
  modeLabel: string
  modeByGroups: string
  modeBySize: string
  groupCountLabel: string
  groupCountHint: string
  groupSizeLabel: string
  groupSizeHint: string
  remainderLabel: string
  remainderSpread: string
  remainderSpreadHint: string
  remainderMerge: string
  remainderMergeHint: string
  nameStyleLabel: string
  nameStyleNumber: string
  nameStyleLetter: string
  customPrefixLabel: string
  customPrefixPlaceholder: string
  dedupToggle: string
  dedupHint: string
  generateBtn: string
  reshuffleBtn: string
  resetBtn: string
  resultsTitle: string
  emptyResultTitle: string
  emptyResultDesc: string
  summaryMembers: string
  summaryTeams: string
  summaryPerTeam: string
  summaryDiff: string
  copyAll: string
  copyTeam: string
  copyFormatLabel: string
  copyMultiline: string
  copyCompact: string
  memberCountUnit: (n: number) => string
  errorTitle: string
  errors: Record<TeamErrorCode, (n: number) => string>
  duplicateWarning: (items: string[]) => string
  memberListAria: string
  teamSizeUnit: (min: number, max: number) => string
}

const TEAM_I18N: Record<SupportedLocale, TeamCopy> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 零上传零持久化',
    privacyNote:
      '名单解析、Fisher-Yates 洗牌与随机分组全部在浏览器本地完成，零网络请求，名单与结果不会上传或保存，刷新页面即清空。',
    inputTitle: '成员名单（每行一个，或用逗号/分号分隔）',
    inputPlaceholder: '例如：\n张三\n李四\n王五\n赵六\n钱七\n孙八',
    inputHint: `支持 ${MIN_MEMBERS}–${MAX_MEMBERS} 名成员，自动过滤空行与空白字符。`,
    countBadge: count => `${count} 人`,
    removedMeta: (empty, dupes) => {
      const parts: string[] = []
      if (empty > 0) parts.push(`已过滤 ${empty} 个空项`)
      if (dupes > 0) parts.push(`已去重 ${dupes} 项`)
      return parts.join(' · ')
    },
    presetsLabel: '快速示例',
    clearList: '清空名单',
    settingsTitle: '分组设置',
    modeLabel: '分组模式',
    modeByGroups: '按组数',
    modeBySize: '按每组人数',
    groupCountLabel: '分成几组',
    groupCountHint: `范围 ${MIN_GROUPS}–${MAX_GROUPS} 组`,
    groupSizeLabel: '每组目标人数',
    groupSizeHint: `范围 ${MIN_GROUP_SIZE}–${MAX_GROUP_SIZE} 人`,
    remainderLabel: '余数处理',
    remainderSpread: '均衡拆队（每组不超过目标人数）',
    remainderSpreadHint: '例如 7 人按每组 3 人分：分成 3 组（3 / 2 / 2）',
    remainderMerge: '余数并入前组（队伍更少）',
    remainderMergeHint: '例如 7 人按每组 3 人分：分成 2 组（4 / 3）',
    nameStyleLabel: '组名编号',
    nameStyleNumber: '数字（1, 2, 3）',
    nameStyleLetter: '字母（A, B, C）',
    customPrefixLabel: '自定义组名前缀（可选）',
    customPrefixPlaceholder: '例如：战队 / Squad / 小组',
    dedupToggle: '自动去重',
    dedupHint: '移除完全相同的重复姓名',
    generateBtn: '随机分组',
    reshuffleBtn: '重新分组',
    resetBtn: '重置',
    resultsTitle: '分组结果',
    emptyResultTitle: '尚未生成分组',
    emptyResultDesc: '输入或选择成员名单，设置组数或每组人数后点击“随机分组”。',
    summaryMembers: '总人数',
    summaryTeams: '组数',
    summaryPerTeam: '每组人数',
    summaryDiff: '人数差',
    copyAll: '复制全部结果',
    copyTeam: '复制本组',
    copyFormatLabel: '复制格式',
    copyMultiline: '分行列表',
    copyCompact: '单行紧凑',
    memberCountUnit: n => `${n} 人`,
    errorTitle: '无法生成分组',
    errors: {
      empty: () => '请先输入至少 2 名成员。',
      too_few_members: () => `至少需要 ${MIN_MEMBERS} 名成员才能随机分组。`,
      too_many_members: () => `最多支持 ${MAX_MEMBERS} 名成员，请精简名单后再试。`,
      invalid_group_count: () => `组数必须是 ${MIN_GROUPS}–${MAX_GROUPS} 之间的整数。`,
      not_enough_for_groups: n => `当前有效人数不足以分成 ${n} 组（每组至少 1 人）。`,
      invalid_group_size: () => `每组人数必须是 ${MIN_GROUP_SIZE}–${MAX_GROUP_SIZE} 之间的整数。`,
      not_enough_for_size: n => `当前有效人数少于每组目标人数（${n} 人），请调小每组人数或补充名单。`,
    },
    duplicateWarning: items =>
      `检测到未去重的重复项：${items.slice(0, 5).join('、')}${items.length > 5 ? ' 等' : ''}`,
    memberListAria: '成员名单输入框',
    teamSizeUnit: (min, max) => (min === max ? `${min} 人` : `${min}–${max} 人`),
  },
  'en-US': {
    privacyBadge: '100% Local · No Upload or Storage',
    privacyNote:
      'Parsing, Fisher-Yates shuffling, and team balancing all run locally in your browser with zero network requests. Names and results are never uploaded or saved.',
    inputTitle: 'Members (one per line, or comma/semicolon separated)',
    inputPlaceholder: 'For example:\nAlice\nBob\nCarol\nDavid\nEve\nFrank',
    inputHint: `Supports ${MIN_MEMBERS}–${MAX_MEMBERS} members. Blank entries are removed automatically.`,
    countBadge: count => `${count} ${count === 1 ? 'person' : 'people'}`,
    removedMeta: (empty, dupes) => {
      const parts: string[] = []
      if (empty > 0) parts.push(`${empty} blank removed`)
      if (dupes > 0) parts.push(`${dupes} duplicate removed`)
      return parts.join(' · ')
    },
    presetsLabel: 'Presets',
    clearList: 'Clear List',
    settingsTitle: 'Team Settings',
    modeLabel: 'Split Mode',
    modeByGroups: 'By # of teams',
    modeBySize: 'By team size',
    groupCountLabel: 'Number of teams',
    groupCountHint: `Range: ${MIN_GROUPS}–${MAX_GROUPS} teams`,
    groupSizeLabel: 'Target team size',
    groupSizeHint: `Range: ${MIN_GROUP_SIZE}–${MAX_GROUP_SIZE} per team`,
    remainderLabel: 'Remainder handling',
    remainderSpread: 'Spread evenly (max ≤ target size)',
    remainderSpreadHint: 'e.g. 7 people, size 3 → 3 teams (3 / 2 / 2)',
    remainderMerge: 'Merge into earlier teams (fewer teams)',
    remainderMergeHint: 'e.g. 7 people, size 3 → 2 teams (4 / 3)',
    nameStyleLabel: 'Team labeling',
    nameStyleNumber: 'Numbers (1, 2, 3)',
    nameStyleLetter: 'Letters (A, B, C)',
    customPrefixLabel: 'Custom prefix (optional)',
    customPrefixPlaceholder: 'e.g. Squad / Group / Table',
    dedupToggle: 'Deduplicate names',
    dedupHint: 'Remove exact duplicate entries automatically',
    generateBtn: 'Generate Teams',
    reshuffleBtn: 'Reshuffle',
    resetBtn: 'Reset',
    resultsTitle: 'Generated Teams',
    emptyResultTitle: 'No teams generated yet',
    emptyResultDesc:
      'Enter or pick a member list, choose number of teams or team size, then click “Generate Teams”.',
    summaryMembers: 'Members',
    summaryTeams: 'Teams',
    summaryPerTeam: 'Per Team',
    summaryDiff: 'Size Diff',
    copyAll: 'Copy All',
    copyTeam: 'Copy team',
    copyFormatLabel: 'Copy format',
    copyMultiline: 'Multi-line',
    copyCompact: 'Compact',
    memberCountUnit: n => `${n}`,
    errorTitle: 'Cannot generate teams',
    errors: {
      empty: () => `Please enter at least ${MIN_MEMBERS} members.`,
      too_few_members: () => `At least ${MIN_MEMBERS} members are required to form teams.`,
      too_many_members: () => `Maximum ${MAX_MEMBERS} members supported. Please shorten the list.`,
      invalid_group_count: () =>
        `Number of teams must be an integer between ${MIN_GROUPS} and ${MAX_GROUPS}.`,
      not_enough_for_groups: n =>
        `Not enough members to split into ${n} teams (at least 1 member per team).`,
      invalid_group_size: () =>
        `Team size must be an integer between ${MIN_GROUP_SIZE} and ${MAX_GROUP_SIZE}.`,
      not_enough_for_size: n =>
        `Not enough members for a target team size of ${n}. Lower the size or add more names.`,
    },
    duplicateWarning: items =>
      `Duplicates detected: ${items.slice(0, 5).join(', ')}${items.length > 5 ? ', …' : ''}`,
    memberListAria: 'Member list input',
    teamSizeUnit: (min, max) => (min === max ? `${min}` : `${min}–${max}`),
  },
  'ja-JP': {
    privacyBadge: '完全ローカル動作 · 送信・保存なし',
    privacyNote:
      '名簿の解析・Fisher-Yates シャッフル・チーム分けはすべてブラウザ内で完結し、通信は一切発生しません。入力や結果は送信・保存されず、再読み込みで消去されます。',
    inputTitle: 'メンバー名簿（1行に1名、またはカンマ/セミコロン区切り）',
    inputPlaceholder: '例：\n佐藤\n鈴木\n高橋\n田中\n伊藤\n渡辺',
    inputHint: `${MIN_MEMBERS}〜${MAX_MEMBERS} 名まで対応。空行・余分な空白は自動除外されます。`,
    countBadge: count => `${count} 名`,
    removedMeta: (empty, dupes) => {
      const parts: string[] = []
      if (empty > 0) parts.push(`空項目 ${empty} 件除外`)
      if (dupes > 0) parts.push(`重複 ${dupes} 件除外`)
      return parts.join(' · ')
    },
    presetsLabel: 'サンプル',
    clearList: 'クリア',
    settingsTitle: 'チーム分け設定',
    modeLabel: '分割モード',
    modeByGroups: 'チーム数で指定',
    modeBySize: '1チーム人数で指定',
    groupCountLabel: 'チーム数',
    groupCountHint: `範囲：${MIN_GROUPS}〜${MAX_GROUPS} チーム`,
    groupSizeLabel: '1チームの目標人数',
    groupSizeHint: `範囲：${MIN_GROUP_SIZE}〜${MAX_GROUP_SIZE} 名`,
    remainderLabel: '余りの扱い',
    remainderSpread: '均等に分散（上限≤目標人数）',
    remainderSpreadHint: '例：7名を3名ずつ → 3チーム（3 / 2 / 2）',
    remainderMerge: '前チームに統合（チーム数少なめ）',
    remainderMergeHint: '例：7名を3名ずつ → 2チーム（4 / 3）',
    nameStyleLabel: 'チーム名形式',
    nameStyleNumber: '数字（1, 2, 3）',
    nameStyleLetter: 'アルファベット（A, B, C）',
    customPrefixLabel: '接頭辞カスタム（任意）',
    customPrefixPlaceholder: '例：班 / グループ / Team',
    dedupToggle: '重複を除外',
    dedupHint: '同じ名前を自動で1つにまとめます',
    generateBtn: 'ランダム分け',
    reshuffleBtn: '再シャッフル',
    resetBtn: 'リセット',
    resultsTitle: 'チーム分け結果',
    emptyResultTitle: 'まだ結果がありません',
    emptyResultDesc:
      'メンバー名簿を入力・選択し、チーム数または人数を指定して「ランダム分け」を押してください。',
    summaryMembers: '総人数',
    summaryTeams: 'チーム数',
    summaryPerTeam: '1チーム人数',
    summaryDiff: '人数差',
    copyAll: 'すべてコピー',
    copyTeam: 'このチームをコピー',
    copyFormatLabel: 'コピー形式',
    copyMultiline: '改行リスト',
    copyCompact: '1行コンパクト',
    memberCountUnit: n => `${n} 名`,
    errorTitle: 'チーム分けできません',
    errors: {
      empty: () => `${MIN_MEMBERS} 名以上のメンバーを入力してください。`,
      too_few_members: () => `チーム分けには最低 ${MIN_MEMBERS} 名が必要です。`,
      too_many_members: () => `最大 ${MAX_MEMBERS} 名まで対応しています。`,
      invalid_group_count: () =>
        `チーム数は ${MIN_GROUPS}〜${MAX_GROUPS} の整数で指定してください。`,
      not_enough_for_groups: n =>
        `${n} チームに分けるには人数が足りません（各チーム最低 1 名必要）。`,
      invalid_group_size: () =>
        `1チームの人数は ${MIN_GROUP_SIZE}〜${MAX_GROUP_SIZE} の整数で指定してください。`,
      not_enough_for_size: n =>
        `目標人数（${n} 名）に対してメンバーが足りません。人数を下げるか追加してください。`,
    },
    duplicateWarning: items =>
      `重複している名前があります：${items.slice(0, 5).join('、')}${items.length > 5 ? ' 他' : ''}`,
    memberListAria: 'メンバー名簿入力欄',
    teamSizeUnit: (min, max) => (min === max ? `${min} 名` : `${min}〜${max} 名`),
  },
}

const DEFAULT_PRESET = TEAM_PRESETS[0]

export default function TeamGenerator() {
  const { language } = useI18n()
  const activeLocale: SupportedLocale =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const copy = TEAM_I18N[activeLocale]

  const [rawText, setRawText] = useState<string>(() =>
    DEFAULT_PRESET.members[activeLocale].join('\n')
  )
  const [mode, setMode] = useState<SplitMode>('by_groups')
  const [groupCountInput, setGroupCountInput] = useState<string>(
    String(DEFAULT_PRESET.defaultGroups)
  )
  const [groupSizeInput, setGroupSizeInput] = useState<string>('4')
  const [remainderStrategy, setRemainderStrategy] =
    useState<RemainderStrategy>('spread')
  const [nameStyle, setNameStyle] = useState<TeamNameStyle>('number')
  const [customPrefix, setCustomPrefix] = useState<string>('')
  const [deduplicate, setDeduplicate] = useState<boolean>(true)
  const [copyFormat, setCopyFormat] = useState<CopyFormat>('multiline')
  const [result, setResult] = useState<GenerateTeamsResult | null>(null)
  const [errorState, setErrorState] = useState<{
    code: TeamErrorCode
    param: number
  } | null>(null)
  const [shuffleCount, setShuffleCount] = useState<number>(0)

  const parsed = useMemo(
    () => parseMemberList(rawText, { deduplicate }),
    [rawText, deduplicate]
  )

  const parsedWithoutDedup = useMemo(
    () => (deduplicate ? null : parseMemberList(rawText, { deduplicate: true })),
    [rawText, deduplicate]
  )

  const runGenerate = useCallback(
    (overrides?: {
      text?: string
      mode?: SplitMode
      groupCount?: string
      groupSize?: string
      remainderStrategy?: RemainderStrategy
      nameStyle?: TeamNameStyle
      customPrefix?: string
      deduplicate?: boolean
    }) => {
      const nextText = overrides?.text ?? rawText
      const nextMode = overrides?.mode ?? mode
      const nextGroupCountStr = overrides?.groupCount ?? groupCountInput
      const nextGroupSizeStr = overrides?.groupSize ?? groupSizeInput
      const nextStrategy = overrides?.remainderStrategy ?? remainderStrategy
      const nextNameStyle = overrides?.nameStyle ?? nameStyle
      const nextPrefix = overrides?.customPrefix ?? customPrefix
      const nextDedup = overrides?.deduplicate ?? deduplicate

      const currentParsed = parseMemberList(nextText, { deduplicate: nextDedup })
      if (!currentParsed.ok && currentParsed.error) {
        setResult(null)
        setErrorState({ code: currentParsed.error, param: 0 })
        return
      }

      const numericGroupCount = /^\d+$/.test(nextGroupCountStr.trim())
        ? Number.parseInt(nextGroupCountStr.trim(), 10)
        : Number.NaN
      const numericGroupSize = /^\d+$/.test(nextGroupSizeStr.trim())
        ? Number.parseInt(nextGroupSizeStr.trim(), 10)
        : Number.NaN

      const nextResult = generateTeams(currentParsed.members, {
        mode: nextMode,
        groupCount: numericGroupCount,
        groupSize: numericGroupSize,
        remainderStrategy: nextStrategy,
        nameStyle: nextNameStyle,
        namePrefix: nextPrefix,
        locale: activeLocale,
      })

      if (!nextResult.ok && nextResult.error) {
        setResult(null)
        setErrorState({
          code: nextResult.error,
          param: nextMode === 'by_groups' ? numericGroupCount : numericGroupSize,
        })
        return
      }

      setErrorState(null)
      setResult(nextResult)
      setShuffleCount(c => c + 1)
    },
    [
      rawText,
      mode,
      groupCountInput,
      groupSizeInput,
      remainderStrategy,
      nameStyle,
      customPrefix,
      deduplicate,
      activeLocale,
    ]
  )

  const handleApplyPreset = useCallback(
    (presetId: string) => {
      const preset = TEAM_PRESETS.find(p => p.id === presetId)
      if (!preset) return
      const nextText = preset.members[activeLocale].join('\n')
      const nextCount = String(preset.defaultGroups)
      setRawText(nextText)
      setMode('by_groups')
      setGroupCountInput(nextCount)
      setErrorState(null)
      setResult(null)
    },
    [activeLocale]
  )

  const handleReset = useCallback(() => {
    setRawText(DEFAULT_PRESET.members[activeLocale].join('\n'))
    setMode('by_groups')
    setGroupCountInput(String(DEFAULT_PRESET.defaultGroups))
    setGroupSizeInput('4')
    setRemainderStrategy('spread')
    setNameStyle('number')
    setCustomPrefix('')
    setDeduplicate(true)
    setCopyFormat('multiline')
    setResult(null)
    setErrorState(null)
    setShuffleCount(0)
  }, [activeLocale])

  const handleClearList = useCallback(() => {
    setRawText('')
    setResult(null)
    setErrorState(null)
  }, [])

  const copyAllText = useMemo(() => {
    if (!result || !result.ok) return ''
    return formatTeamsForCopy(result.teams, {
      format: copyFormat,
      locale: activeLocale,
      includeCount: true,
    })
  }, [result, copyFormat, activeLocale])

  const quickGroupCounts = [2, 3, 4, 5, 6]
  const quickGroupSizes = [2, 3, 4, 5, 6]

  return (
    <ToolPage>
      <div className="flex flex-col gap-6">
        {/* Privacy banner */}
        <div className="flex items-start gap-3 p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 text-sm text-emerald-900 dark:text-emerald-200">
          <ShieldCheck className="w-4 h-4 mt-0.5 flex-shrink-0 text-emerald-600 dark:text-emerald-400" />
          <div className="min-w-0">
            <span className="font-semibold">{copy.privacyBadge}</span>
            <p className="mt-0.5 text-xs text-emerald-800/90 dark:text-emerald-300/90">
              {copy.privacyNote}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Panel: Member list + settings */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            {/* Member list card */}
            <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <ListChecks className="w-4 h-4 text-brand-600 dark:text-brand-400 flex-shrink-0" />
                  <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">
                    {copy.inputTitle}
                  </h2>
                </div>
                <span
                  className={`text-xs font-mono px-2 py-0.5 rounded-full flex-shrink-0 ${
                    parsed.ok
                      ? 'bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300'
                      : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                  }`}
                >
                  {copy.countBadge(parsed.members.length)}
                </span>
              </div>

              <textarea
                aria-label={copy.memberListAria}
                value={rawText}
                onChange={e => {
                  setRawText(e.target.value)
                  if (errorState) setErrorState(null)
                }}
                placeholder={copy.inputPlaceholder}
                rows={9}
                className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50/60 dark:bg-gray-950 px-3 py-2.5 text-sm leading-relaxed text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500 resize-y font-sans"
              />

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-gray-400">
                <span>
                  {copy.inputHint}
                  {(parsed.removedEmpty > 0 || parsed.removedDuplicates > 0) && (
                    <span className="ml-1.5 text-brand-600 dark:text-brand-400">
                      {copy.removedMeta(parsed.removedEmpty, parsed.removedDuplicates)}
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  onClick={handleClearList}
                  disabled={!rawText}
                  className="inline-flex items-center gap-1 text-gray-500 hover:text-rose-600 dark:hover:text-rose-400 disabled:opacity-40 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{copy.clearList}</span>
                </button>
              </div>

              {!deduplicate &&
                parsedWithoutDedup &&
                parsedWithoutDedup.duplicateItems.length > 0 && (
                  <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-lg px-2.5 py-1.5">
                    {copy.duplicateWarning(parsedWithoutDedup.duplicateItems)}
                  </p>
                )}

              {/* Presets */}
              <div className="pt-1 border-t border-gray-100 dark:border-gray-800 flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  {copy.presetsLabel}:
                </span>
                {TEAM_PRESETS.map(preset => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleApplyPreset(preset.id)}
                    className="text-xs px-2.5 py-1 rounded-full border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
                  >
                    {preset.label[activeLocale]}
                  </button>
                ))}
              </div>
            </section>

            {/* Settings card */}
            <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {copy.settingsTitle}
                </h2>
              </div>

              {/* Mode toggle */}
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                  {copy.modeLabel}
                </span>
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-gray-100 dark:bg-gray-800">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('by_groups')
                      setErrorState(null)
                    }}
                    className={`text-xs font-medium py-2 rounded-md transition-all ${
                      mode === 'by_groups'
                        ? 'bg-white dark:bg-gray-900 text-brand-700 dark:text-brand-300 shadow-sm'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                    }`}
                  >
                    {copy.modeByGroups}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('by_size')
                      setErrorState(null)
                    }}
                    className={`text-xs font-medium py-2 rounded-md transition-all ${
                      mode === 'by_size'
                        ? 'bg-white dark:bg-gray-900 text-brand-700 dark:text-brand-300 shadow-sm'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                    }`}
                  >
                    {copy.modeBySize}
                  </button>
                </div>
              </div>

              {/* Mode numeric input */}
              {mode === 'by_groups' ? (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="team-group-count"
                      className="text-xs font-medium text-gray-600 dark:text-gray-400"
                    >
                      {copy.groupCountLabel}
                    </label>
                    <span className="text-xs text-gray-400">{copy.groupCountHint}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      id="team-group-count"
                      type="number"
                      min={MIN_GROUPS}
                      max={MAX_GROUPS}
                      step={1}
                      value={groupCountInput}
                      onChange={e => {
                        setGroupCountInput(e.target.value)
                        if (errorState) setErrorState(null)
                      }}
                      className="w-24 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 px-3 py-1.5 text-sm font-mono text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {quickGroupCounts.map(n => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => {
                            setGroupCountInput(String(n))
                            if (errorState) setErrorState(null)
                          }}
                          className={`text-xs font-mono px-2.5 py-1 rounded-md border transition-colors ${
                            groupCountInput === String(n)
                              ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300'
                              : 'border-gray-200 dark:border-gray-700 hover:border-brand-300'
                          }`}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="team-group-size"
                        className="text-xs font-medium text-gray-600 dark:text-gray-400"
                      >
                        {copy.groupSizeLabel}
                      </label>
                      <span className="text-xs text-gray-400">{copy.groupSizeHint}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        id="team-group-size"
                        type="number"
                        min={MIN_GROUP_SIZE}
                        max={MAX_GROUP_SIZE}
                        step={1}
                        value={groupSizeInput}
                        onChange={e => {
                          setGroupSizeInput(e.target.value)
                          if (errorState) setErrorState(null)
                        }}
                        className="w-24 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 px-3 py-1.5 text-sm font-mono text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500"
                      />
                      <div className="flex flex-wrap gap-1.5">
                        {quickGroupSizes.map(n => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => {
                              setGroupSizeInput(String(n))
                              if (errorState) setErrorState(null)
                            }}
                            className={`text-xs font-mono px-2.5 py-1 rounded-md border transition-colors ${
                              groupSizeInput === String(n)
                                ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300'
                                : 'border-gray-200 dark:border-gray-700 hover:border-brand-300'
                            }`}
                          >
                            {n}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Remainder strategy */}
                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      {copy.remainderLabel}
                    </span>
                    <div className="flex flex-col gap-1.5">
                      <label className="flex items-start gap-2 text-xs p-2 rounded-lg border border-gray-200 dark:border-gray-800 cursor-pointer hover:border-brand-300 dark:hover:border-brand-700">
                        <input
                          type="radio"
                          name="remainder-strategy"
                          checked={remainderStrategy === 'spread'}
                          onChange={() => setRemainderStrategy('spread')}
                          className="mt-0.5 accent-brand-600"
                        />
                        <span>
                          <span className="block font-medium text-gray-900 dark:text-gray-100">
                            {copy.remainderSpread}
                          </span>
                          <span className="block text-gray-500 dark:text-gray-400 mt-0.5">
                            {copy.remainderSpreadHint}
                          </span>
                        </span>
                      </label>
                      <label className="flex items-start gap-2 text-xs p-2 rounded-lg border border-gray-200 dark:border-gray-800 cursor-pointer hover:border-brand-300 dark:hover:border-brand-700">
                        <input
                          type="radio"
                          name="remainder-strategy"
                          checked={remainderStrategy === 'merge'}
                          onChange={() => setRemainderStrategy('merge')}
                          className="mt-0.5 accent-brand-600"
                        />
                        <span>
                          <span className="block font-medium text-gray-900 dark:text-gray-100">
                            {copy.remainderMerge}
                          </span>
                          <span className="block text-gray-500 dark:text-gray-400 mt-0.5">
                            {copy.remainderMergeHint}
                          </span>
                        </span>
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* Naming options */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-gray-100 dark:border-gray-800">
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                    {copy.nameStyleLabel}
                  </span>
                  <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-gray-100 dark:bg-gray-800">
                    <button
                      type="button"
                      onClick={() => setNameStyle('number')}
                      className={`text-xs py-1.5 rounded-md transition-colors ${
                        nameStyle === 'number'
                          ? 'bg-white dark:bg-gray-900 text-brand-700 dark:text-brand-300 shadow-sm font-medium'
                          : 'text-gray-600 dark:text-gray-400'
                      }`}
                    >
                      {copy.nameStyleNumber.split('（')[0].split(' (')[0]}
                    </button>
                    <button
                      type="button"
                      onClick={() => setNameStyle('letter')}
                      className={`text-xs py-1.5 rounded-md transition-colors ${
                        nameStyle === 'letter'
                          ? 'bg-white dark:bg-gray-900 text-brand-700 dark:text-brand-300 shadow-sm font-medium'
                          : 'text-gray-600 dark:text-gray-400'
                      }`}
                    >
                      {copy.nameStyleLetter.split('（')[0].split(' (')[0]}
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="team-name-prefix"
                    className="text-xs font-medium text-gray-600 dark:text-gray-400"
                  >
                    {copy.customPrefixLabel}
                  </label>
                  <input
                    id="team-name-prefix"
                    type="text"
                    maxLength={24}
                    value={customPrefix}
                    onChange={e => setCustomPrefix(e.target.value)}
                    placeholder={copy.customPrefixPlaceholder}
                    className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 px-2.5 py-1.5 text-xs text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500"
                  />
                </div>
              </div>

              {/* Deduplicate toggle */}
              <label className="flex items-start gap-2.5 cursor-pointer select-none pt-1">
                <input
                  type="checkbox"
                  checked={deduplicate}
                  onChange={e => {
                    setDeduplicate(e.target.checked)
                    if (errorState) setErrorState(null)
                  }}
                  className="mt-0.5 w-4 h-4 rounded accent-brand-600"
                />
                <span className="text-xs">
                  <span className="block font-medium text-gray-900 dark:text-gray-100">
                    {copy.dedupToggle}
                  </span>
                  <span className="block text-gray-500 dark:text-gray-400">
                    {copy.dedupHint}
                  </span>
                </span>
              </label>

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => runGenerate()}
                  className="btn-primary flex-1 inline-flex items-center justify-center gap-2 py-2.5"
                >
                  <Shuffle className="w-4 h-4" />
                  <span>{result ? copy.reshuffleBtn : copy.generateBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="btn-secondary inline-flex items-center justify-center gap-1.5 py-2.5 px-3.5"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{copy.resetBtn}</span>
                </button>
              </div>
            </section>
          </div>

          {/* Right Panel: Error & Results */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            {errorState && (
              <div
                role="alert"
                className="flex items-start gap-3 p-4 rounded-xl border border-rose-200 dark:border-rose-900/70 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200"
              >
                <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{copy.errorTitle}</p>
                  <p className="text-sm mt-0.5">
                    {copy.errors[errorState.code](errorState.param)}
                  </p>
                </div>
              </div>
            )}

            {result && result.ok ? (
              <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex flex-col gap-4">
                {/* Header & copy controls */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                    <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {copy.resultsTitle}
                    </h2>
                    {shuffleCount > 0 && (
                      <span className="text-xs font-mono text-gray-400">
                        #{shuffleCount}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div
                      className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden text-xs"
                      role="group"
                      aria-label={copy.copyFormatLabel}
                    >
                      <button
                        type="button"
                        onClick={() => setCopyFormat('multiline')}
                        className={`px-2.5 py-1 transition-colors ${
                          copyFormat === 'multiline'
                            ? 'bg-brand-50 text-brand-700 dark:bg-brand-950/70 dark:text-brand-300 font-medium'
                            : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                        }`}
                      >
                        {copy.copyMultiline}
                      </button>
                      <button
                        type="button"
                        onClick={() => setCopyFormat('compact')}
                        className={`px-2.5 py-1 border-l border-gray-200 dark:border-gray-700 transition-colors ${
                          copyFormat === 'compact'
                            ? 'bg-brand-50 text-brand-700 dark:bg-brand-950/70 dark:text-brand-300 font-medium'
                            : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                        }`}
                      >
                        {copy.copyCompact}
                      </button>
                    </div>
                    <CopyButton text={copyAllText} label={copy.copyAll} />
                  </div>
                </div>

                {/* Stats summary */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="rounded-lg bg-gray-50 dark:bg-gray-950 border border-gray-100 dark:border-gray-800 p-2.5">
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {copy.summaryMembers}
                    </p>
                    <p className="text-lg font-bold font-mono text-gray-900 dark:text-gray-100">
                      {result.totalMembers}
                    </p>
                  </div>
                  <div className="rounded-lg bg-gray-50 dark:bg-gray-950 border border-gray-100 dark:border-gray-800 p-2.5">
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {copy.summaryTeams}
                    </p>
                    <p className="text-lg font-bold font-mono text-gray-900 dark:text-gray-100">
                      {result.teamCount}
                    </p>
                  </div>
                  <div className="rounded-lg bg-gray-50 dark:bg-gray-950 border border-gray-100 dark:border-gray-800 p-2.5">
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {copy.summaryPerTeam}
                    </p>
                    <p className="text-lg font-bold font-mono text-gray-900 dark:text-gray-100">
                      {copy.teamSizeUnit(result.minSize, result.maxSize)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-gray-50 dark:bg-gray-950 border border-gray-100 dark:border-gray-800 p-2.5">
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {copy.summaryDiff}
                    </p>
                    <p className="text-lg font-bold font-mono text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <UserCheck className="w-4 h-4" />
                      {result.sizeDiff}
                    </p>
                  </div>
                </div>

                {/* Team cards grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                  {result.teams.map(team => {
                    const teamText = formatTeamsForCopy([team], {
                      format: copyFormat,
                      locale: activeLocale,
                      includeCount: true,
                    })
                    return (
                      <article
                        key={team.index}
                        className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/40 dark:bg-gray-950/60 overflow-hidden flex flex-col"
                      >
                        <div
                          className="h-1.5 w-full"
                          style={{ backgroundColor: team.color }}
                        />
                        <div className="p-3.5 flex flex-col gap-2.5 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                                style={{ backgroundColor: team.color }}
                              />
                              <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">
                                {team.name}
                              </h3>
                            </div>
                            <div className="flex items-center gap-1 flex-shrink-0">
                              <span className="text-xs font-mono px-1.5 py-0.5 rounded bg-gray-200/70 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                                {copy.memberCountUnit(team.members.length)}
                              </span>
                              <CopyButton
                                text={teamText}
                                className="px-1.5 py-1"
                              />
                            </div>
                          </div>
                          <ul className="flex flex-col gap-1.5">
                            {team.members.map((member, memberIdx) => (
                              <li
                                key={`${team.index}-${memberIdx}-${member}`}
                                className="flex items-center gap-2 text-sm px-2.5 py-1.5 rounded-lg bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 text-gray-800 dark:text-gray-200"
                              >
                                <span className="text-xs font-mono text-gray-400 w-5 text-right flex-shrink-0">
                                  {memberIdx + 1}.
                                </span>
                                <span className="truncate">{member}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </article>
                    )
                  })}
                </div>
              </section>
            ) : (
              <section className="rounded-xl border border-dashed border-gray-300 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-900/40 p-10 flex flex-col items-center justify-center text-center gap-3 min-h-[300px]">
                <div className="w-12 h-12 rounded-2xl bg-brand-50 dark:bg-brand-950/60 flex items-center justify-center text-brand-600 dark:text-brand-400">
                  <Users className="w-6 h-6" />
                </div>
                <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  {copy.emptyResultTitle}
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 max-w-md">
                  {copy.emptyResultDesc}
                </p>
                <button
                  type="button"
                  onClick={() => runGenerate()}
                  className="btn-primary mt-1 inline-flex items-center gap-2"
                >
                  <Shuffle className="w-4 h-4" />
                  <span>{copy.generateBtn}</span>
                </button>
              </section>
            )}
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
