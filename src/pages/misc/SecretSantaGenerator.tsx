import { useState, useMemo, useCallback } from 'react'
import {
  Gift,
  Shuffle,
  RotateCcw,
  Trash2,
  ShieldCheck,
  AlertCircle,
  AlertTriangle,
  Eye,
  EyeOff,
  Plus,
  X,
  ArrowRight,
  ArrowLeftRight,
  Sparkles,
  Copy,
  Check,
  SlidersHorizontal,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import { copyToClipboard } from '../../lib/utils'
import {
  MIN_PARTICIPANTS,
  MAX_PARTICIPANTS,
  MIN_MAX_ATTEMPTS,
  MAX_MAX_ATTEMPTS,
  DEFAULT_MAX_ATTEMPTS,
  SECRET_SANTA_PRESETS,
  parseParticipants,
  normalizeExclusions,
  generateDerangement,
  formatSingleRevealMessage,
  formatPairsForCopy,
  type SupportedLocale,
  type CopyFormat,
  type ExclusionRule,
  type SecretSantaErrorCode,
  type SecretSantaResult,
  type SecretSantaPreset,
} from '../../lib/secretSantaGenerator'

interface SecretSantaCopy {
  privacyBadge: string
  privacyNote: string
  inputTitle: string
  inputPlaceholder: string
  inputHint: string
  participantsAria: string
  countBadge: (n: number) => string
  removedMeta: (empty: number, dupes: number) => string
  duplicateWarning: (items: string[]) => string
  presetsLabel: string
  clearList: string
  eventTitleLabel: string
  eventTitlePlaceholder: string
  exclusionsTitle: string
  exclusionsHint: string
  giverPlaceholder: string
  receiverPlaceholder: string
  mutualToggle: string
  addRuleBtn: string
  noRules: string
  needMoreForRules: string
  ignoredRuleWarning: (n: number) => string
  removeRuleAria: string
  ruleSelfError: string
  ruleDuplicateError: string
  ruleMissingError: string
  settingsTitle: string
  maxAttemptsLabel: string
  maxAttemptsHint: string
  generateBtn: string
  redrawBtn: string
  resetBtn: string
  errorTitle: string
  errors: Record<SecretSantaErrorCode, (n: number) => string>
  resultsTitle: string
  emptyResultTitle: string
  emptyResultDesc: string
  summaryParticipants: string
  summaryExclusions: string
  summaryAttempts: string
  summaryRevealed: string
  methodShuffle: string
  methodMatching: string
  showAllBtn: string
  hideAllBtn: string
  revealHint: string
  clickToReveal: string
  clickToHide: string
  givesToLabel: string
  copyPersonAria: (name: string) => string
  copyFormatLabel: string
  copyFormatReveal: string
  copyFormatAll: string
  copyAllBtn: string
  copiedShort: string
  privacyTipBanner: string
  resultsChangedHint: string
}

const I18N_COPY: Record<SupportedLocale, SecretSantaCopy> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 零上传零持久化',
    privacyNote:
      '名单解析、错排抽签与排除配对校验全部在浏览器本地完成，零网络请求，不上传不保存任何名单或结果，刷新页面即清空。',
    inputTitle: '参与者名单（每行一个，或用逗号/分号分隔）',
    inputPlaceholder: '例如：\n林晨\n陈思\n王宇\n张悦\n李明\n赵欣',
    inputHint: `支持 ${MIN_PARTICIPANTS}–${MAX_PARTICIPANTS} 位参与者，自动过滤空行与空白字符，重名将自动去重并提示。`,
    participantsAria: '参与者名单输入',
    countBadge: n => `${n} 人`,
    removedMeta: (empty, dupes) => {
      const parts: string[] = []
      if (empty > 0) parts.push(`已过滤 ${empty} 个空项`)
      if (dupes > 0) parts.push(`已去重 ${dupes} 项`)
      return parts.join(' · ')
    },
    duplicateWarning: items =>
      `检测到重名并已自动去重：${items.slice(0, 6).join('、')}${items.length > 6 ? ' 等' : ''}（避免送礼对象混淆）。`,
    presetsLabel: '快速示例',
    clearList: '清空名单',
    eventTitleLabel: '活动标题 / 预算备注（可选，会附在复制消息中）',
    eventTitlePlaceholder: '例如：圣诞礼物交换（预算 ¥100）',
    exclusionsTitle: '排除配对（可选）',
    exclusionsHint: '除“不能抽到自己”外，可指定谁不能抽到谁（如伴侣、直属同事或去年已互送过）。',
    giverPlaceholder: '送礼人',
    receiverPlaceholder: '不能抽到',
    mutualToggle: '双向互不抽',
    addRuleBtn: '添加规则',
    noRules: '暂未设置排除配对（所有人都不能抽到自己）。',
    needMoreForRules: '请先输入至少 2 位参与者后再添加排除配对。',
    ignoredRuleWarning: n => `有 ${n} 条规则因涉及已移除的参与者，本次抽签将自动忽略。`,
    removeRuleAria: '删除排除规则',
    ruleSelfError: '送礼人与被排除人不能是同一个人（系统已默认禁止自抽）。',
    ruleDuplicateError: '该排除规则已存在。',
    ruleMissingError: '请同时选择送礼人与被排除对象。',
    settingsTitle: '高级设置',
    maxAttemptsLabel: '随机重试上限',
    maxAttemptsHint: `范围 ${MIN_MAX_ATTEMPTS}–${MAX_MAX_ATTEMPTS} 次。若随机洗牌达到上限仍未命中，将自动启用二分图精确匹配求解（或判定无解）。`,
    generateBtn: '生成抽签结果',
    redrawBtn: '重新生成',
    resetBtn: '重置',
    errorTitle: '无法生成配对',
    errors: {
      empty: () => '请输入参与者名单后再进行抽签。',
      too_few_participants: min => `至少需要 ${min} 位不重复的参与者（2 人时只能彼此互换）。`,
      too_many_participants: max => `参与者人数超过上限（最多 ${max} 人）。`,
      invalid_max_attempts: () => `随机重试上限需为 ${MIN_MAX_ATTEMPTS}–${MAX_MAX_ATTEMPTS} 之间的整数。`,
      too_many_exclusions: () => '排除规则数量过多，请精简后再试。',
      no_solution: () => '当前排除配对约束过于严格，数学上不存在合法的送礼配对方案。请删除部分排除规则或增加参与者后重试。',
      max_attempts_exceeded: max => `已达到重试上限（${max} 次）仍未找到满足条件的配对，请提高重试上限或放宽排除规则。`,
    },
    resultsTitle: '抽签结果',
    emptyResultTitle: '输入名单并点击“生成抽签结果”',
    emptyResultDesc: '生成后结果默认逐人遮挡，点击每位参与者的卡片即可单独揭晓，方便传阅手机或屏幕而不被旁人偷看。',
    summaryParticipants: '参与人数',
    summaryExclusions: '生效限制',
    summaryAttempts: '尝试次数',
    summaryRevealed: '已揭晓',
    methodShuffle: '均匀洗牌',
    methodMatching: '精确匹配',
    showAllBtn: '显示全部',
    hideAllBtn: '全部隐藏',
    revealHint: '点击卡片单独揭晓或重新遮挡；也可直接点右上角复制该成员的独立通知消息。',
    clickToReveal: '点击揭晓',
    clickToHide: '点击隐藏',
    givesToLabel: '送礼给',
    copyPersonAria: name => `复制 ${name} 的私密抽签消息`,
    copyFormatLabel: '复制格式',
    copyFormatReveal: '逐人揭晓文本',
    copyFormatAll: '全部配对列表',
    copyAllBtn: '复制全部',
    copiedShort: '已复制',
    privacyTipBanner: '当前为默认防偷看模式：每位成员的配对已隐藏，请依次点击揭晓或单独复制发送。',
    resultsChangedHint: '名单或规则已修改，旧结果已清空，请重新生成。',
  },
  'en-US': {
    privacyBadge: '100% Local · No Upload, No Storage',
    privacyNote:
      'Name parsing, derangement shuffling, and exclusion validation run entirely in your browser. Zero network requests, nothing is uploaded or saved, and refreshing clears everything.',
    inputTitle: 'Participants (one per line, or separated by comma / semicolon)',
    inputPlaceholder: 'Example:\nAlice\nBob\nCarol\nDavid\nEve\nFrank',
    inputHint: `Supports ${MIN_PARTICIPANTS}–${MAX_PARTICIPANTS} participants. Blank lines are removed and duplicate names are deduplicated with a notice.`,
    participantsAria: 'Participant list input',
    countBadge: n => `${n} ${n === 1 ? 'person' : 'people'}`,
    removedMeta: (empty, dupes) => {
      const parts: string[] = []
      if (empty > 0) parts.push(`${empty} blank skipped`)
      if (dupes > 0) parts.push(`${dupes} duplicate removed`)
      return parts.join(' · ')
    },
    duplicateWarning: items =>
      `Duplicate names were automatically deduplicated: ${items.slice(0, 6).join(', ')}${items.length > 6 ? ', ...' : ''} (to avoid ambiguous pairings).`,
    presetsLabel: 'Quick presets',
    clearList: 'Clear list',
    eventTitleLabel: 'Event title / budget note (optional, included in copied messages)',
    eventTitlePlaceholder: 'Example: Office Secret Santa ($25 limit)',
    exclusionsTitle: 'Exclusion rules (optional)',
    exclusionsHint: 'In addition to blocking self-draws, forbid specific pairings (e.g., partners or last year’s match).',
    giverPlaceholder: 'Giver',
    receiverPlaceholder: 'Cannot draw',
    mutualToggle: 'Mutual',
    addRuleBtn: 'Add rule',
    noRules: 'No exclusion rules yet (self-draws are always blocked).',
    needMoreForRules: 'Add at least 2 participants before creating exclusion rules.',
    ignoredRuleWarning: n => `${n} rule(s) reference removed participants and will be ignored.`,
    removeRuleAria: 'Remove exclusion rule',
    ruleSelfError: 'Giver and receiver cannot be the same person (self-draws are already blocked).',
    ruleDuplicateError: 'This exclusion rule already exists.',
    ruleMissingError: 'Please select both a giver and an excluded receiver.',
    settingsTitle: 'Advanced settings',
    maxAttemptsLabel: 'Max random retries',
    maxAttemptsHint: `Range ${MIN_MAX_ATTEMPTS}–${MAX_MAX_ATTEMPTS}. If random shuffles hit the limit, bipartite matching runs automatically (and proves unsolvability).`,
    generateBtn: 'Draw Secret Santa',
    redrawBtn: 'Re-draw',
    resetBtn: 'Reset',
    errorTitle: 'Could not generate pairings',
    errors: {
      empty: () => 'Please enter participants before drawing.',
      too_few_participants: min => `At least ${min} unique participants are required (with 2 people there is only a trivial swap).`,
      too_many_participants: max => `Too many participants (maximum is ${max}).`,
      invalid_max_attempts: () => `Max random retries must be an integer between ${MIN_MAX_ATTEMPTS} and ${MAX_MAX_ATTEMPTS}.`,
      too_many_exclusions: () => 'Too many exclusion rules. Please remove some and try again.',
      no_solution: () => 'No valid pairing exists under the current exclusions. Remove one or more rules or add more participants.',
      max_attempts_exceeded: max => `Reached retry limit (${max}) without finding a valid draw. Increase retries or relax exclusions.`,
    },
    resultsTitle: 'Draw results',
    emptyResultTitle: 'Enter names and click “Draw Secret Santa”',
    emptyResultDesc: 'Pairings start hidden by default. Click each participant’s card to reveal only their match — great for passing around one device.',
    summaryParticipants: 'Participants',
    summaryExclusions: 'Active rules',
    summaryAttempts: 'Attempts',
    summaryRevealed: 'Revealed',
    methodShuffle: 'Uniform shuffle',
    methodMatching: 'Exact match',
    showAllBtn: 'Show all',
    hideAllBtn: 'Hide all',
    revealHint: 'Click a card to reveal or re-hide it. Use the copy icon on any card to copy that person’s standalone message.',
    clickToReveal: 'Click to reveal',
    clickToHide: 'Click to hide',
    givesToLabel: 'gifts to',
    copyPersonAria: name => `Copy private message for ${name}`,
    copyFormatLabel: 'Copy format',
    copyFormatReveal: 'Per-person messages',
    copyFormatAll: 'All pairings',
    copyAllBtn: 'Copy all',
    copiedShort: 'Copied',
    privacyTipBanner: 'Privacy mode is on by default: matches are hidden until clicked so nobody peeks.',
    resultsChangedHint: 'Inputs changed, so previous results were cleared. Please re-draw.',
  },
  'ja-JP': {
    privacyBadge: 'ブラウザ完結 · 送信・保存なし',
    privacyNote:
      '名簿の解析、完全順列（自分除外）の抽選、除外ルールの検証はすべてブラウザ内で完結します。通信・保存は一切なく、再読み込みで消去されます。',
    inputTitle: '参加者リスト（改行・カンマ・セミコロン区切り）',
    inputPlaceholder: '例：\n佐藤\n鈴木\n高橋\n田中\n伊藤\n渡辺',
    inputHint: `${MIN_PARTICIPANTS}〜${MAX_PARTICIPANTS} 名に対応。空行は自動削除され、同名は重複除外して通知します。`,
    participantsAria: '参加者リスト入力',
    countBadge: n => `${n} 名`,
    removedMeta: (empty, dupes) => {
      const parts: string[] = []
      if (empty > 0) parts.push(`空行 ${empty} 件除外`)
      if (dupes > 0) parts.push(`重複 ${dupes} 件除外`)
      return parts.join(' · ')
    },
    duplicateWarning: items =>
      `同名を検出し自動除外しました：${items.slice(0, 6).join('、')}${items.length > 6 ? ' ほか' : ''}（配対の混同を防ぐため）。`,
    presetsLabel: 'サンプル',
    clearList: 'クリア',
    eventTitleLabel: 'イベント名・予算メモ（任意・コピー文に含まれます）',
    eventTitlePlaceholder: '例：クリスマスプレゼント交換（予算 ¥2,000）',
    exclusionsTitle: '除外ペア設定（任意）',
    exclusionsHint: '自分自身は常に除外されます。パートナーや昨年同じ相手など、引いてはいけない組み合わせを追加できます。',
    giverPlaceholder: '贈る人',
    receiverPlaceholder: '引かない相手',
    mutualToggle: 'お互いに除外',
    addRuleBtn: 'ルール追加',
    noRules: '除外ルールはまだありません（自分自身は自動で除外されます）。',
    needMoreForRules: '除外ルールを追加するには、まず 2 名以上の参加者を入力してください。',
    ignoredRuleWarning: n => `削除された参加者を含むルールが ${n} 件あり、抽選時は無視されます。`,
    removeRuleAria: '除外ルールを削除',
    ruleSelfError: '贈る人と相手は同じにできません（自分除外は常に有効です）。',
    ruleDuplicateError: 'この除外ルールはすでに追加されています。',
    ruleMissingError: '贈る人と除外する相手の両方を選択してください。',
    settingsTitle: '詳細設定',
    maxAttemptsLabel: 'ランダム再試行上限',
    maxAttemptsHint: `${MIN_MAX_ATTEMPTS}〜${MAX_MAX_ATTEMPTS} 回。上限内に見つからない場合は二部グラフの最大マッチングで自動解決（または解なし判定）します。`,
    generateBtn: '抽選結果を生成',
    redrawBtn: 'もう一度抽選',
    resetBtn: 'リセット',
    errorTitle: '組み合わせを生成できません',
    errors: {
      empty: () => '参加者リストを入力してから抽選してください。',
      too_few_participants: min => `重複のない参加者が ${min} 名以上必要です（2 名だと交換が一意になります）。`,
      too_many_participants: max => `参加者が上限（${max} 名）を超えています。`,
      invalid_max_attempts: () => `再試行上限は ${MIN_MAX_ATTEMPTS}〜${MAX_MAX_ATTEMPTS} の整数で入力してください。`,
      too_many_exclusions: () => '除外ルールが多すぎます。減らしてからお試しください。',
      no_solution: () => '現在の除外ルールでは条件を満たす組み合わせが存在しません。ルールを減らすか参加者を増やしてください。',
      max_attempts_exceeded: max => `再試行上限（${max} 回）に達しました。上限を増やすか除外ルールを緩めてください。`,
    },
    resultsTitle: '抽選結果',
    emptyResultTitle: '名前を入力して「抽選結果を生成」を押してください',
    emptyResultDesc: '結果は初期状態で全員伏せられています。各カードをクリックするとその人だけ表示され、1 台の端末で回覧しても覗かれません。',
    summaryParticipants: '参加人数',
    summaryExclusions: '有効ルール',
    summaryAttempts: '試行回数',
    summaryRevealed: '表示済み',
    methodShuffle: '均等シャッフル',
    methodMatching: '厳密マッチング',
    showAllBtn: 'すべて表示',
    hideAllBtn: 'すべて隠す',
    revealHint: 'カードをクリックして表示・非表示を切替できます。右上のコピーボタンで個別メッセージだけをコピーできます。',
    clickToReveal: 'クリックして表示',
    clickToHide: 'クリックして隠す',
    givesToLabel: 'の贈り先',
    copyPersonAria: name => `${name} さん宛の個別メッセージをコピー`,
    copyFormatLabel: 'コピー形式',
    copyFormatReveal: '個別通知メッセージ',
    copyFormatAll: '全ペア一覧',
    copyAllBtn: '一括コピー',
    copiedShort: 'コピー済',
    privacyTipBanner: '初期状態は覗き見防止モードです。各カードをクリックするまで相手は表示されません。',
    resultsChangedHint: '名簿またはルールが変更されたため、前回の結果をクリアしました。再抽選してください。',
  },
}

let ruleIdSeq = 1
function nextRuleId(): string {
  return `rule-${ruleIdSeq++}`
}

export default function SecretSantaGenerator() {
  const { language } = useI18n()
  const lang: SupportedLocale =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const c = I18N_COPY[lang]

  const [rawInput, setRawInput] = useState('')
  const [eventTitle, setEventTitle] = useState('')
  const [exclusions, setExclusions] = useState<ExclusionRule[]>([])
  const [draftGiver, setDraftGiver] = useState('')
  const [draftReceiver, setDraftReceiver] = useState('')
  const [draftMutual, setDraftMutual] = useState(true)
  const [ruleError, setRuleError] = useState<string | null>(null)
  const [maxAttemptsInput, setMaxAttemptsInput] = useState(String(DEFAULT_MAX_ATTEMPTS))
  const [showAdvanced, setShowAdvanced] = useState(false)

  const [result, setResult] = useState<SecretSantaResult | null>(null)
  const [revealedKeys, setRevealedKeys] = useState<Set<string>>(() => new Set())
  const [showAll, setShowAll] = useState(false)
  const [copyFormat, setCopyFormat] = useState<CopyFormat>('reveal')
  const [copiedCardKey, setCopiedCardKey] = useState<string | null>(null)
  const [clearedNotice, setClearedNotice] = useState(false)

  const parsed = useMemo(() => parseParticipants(rawInput, { deduplicate: true }), [rawInput])
  const participants = parsed.participants

  const normalizedRules = useMemo(
    () => normalizeExclusions(participants, exclusions),
    [participants, exclusions]
  )

  const clearDrawState = useCallback((showNotice = false) => {
    setResult(prev => {
      if (prev && prev.ok && showNotice) {
        setClearedNotice(true)
      }
      return null
    })
    setRevealedKeys(new Set())
    setShowAll(false)
    setCopiedCardKey(null)
  }, [])

  const handleRawChange = useCallback(
    (value: string) => {
      setRawInput(value)
      setRuleError(null)
      clearDrawState(true)
    },
    [clearDrawState]
  )

  const handleLoadPreset = useCallback(
    (preset: SecretSantaPreset) => {
      const list = preset.participants[lang]
      setRawInput(list.join('\n'))
      setEventTitle(preset.eventTitle[lang])
      setExclusions(
        preset.exclusionPairs.map(pair => ({
          id: nextRuleId(),
          giver: list[pair.giverIdx],
          receiver: list[pair.receiverIdx],
          mutual: pair.mutual ?? false,
        }))
      )
      setDraftGiver('')
      setDraftReceiver('')
      setRuleError(null)
      setClearedNotice(false)
      setResult(null)
      setRevealedKeys(new Set())
      setShowAll(false)
    },
    [lang]
  )

  const handleClearList = useCallback(() => {
    setRawInput('')
    setRuleError(null)
    setDraftGiver('')
    setDraftReceiver('')
    setClearedNotice(false)
    clearDrawState(false)
  }, [clearDrawState])

  const handleAddRule = useCallback(() => {
    setRuleError(null)
    if (!draftGiver || !draftReceiver) {
      setRuleError(c.ruleMissingError)
      return
    }
    if (draftGiver.trim().toLowerCase() === draftReceiver.trim().toLowerCase()) {
      setRuleError(c.ruleSelfError)
      return
    }
    const gKey = draftGiver.trim().toLowerCase()
    const rKey = draftReceiver.trim().toLowerCase()
    const duplicate = exclusions.some(rule => {
      const rg = rule.giver.trim().toLowerCase()
      const rr = rule.receiver.trim().toLowerCase()
      if (rg === gKey && rr === rKey) return true
      if (rule.mutual && rg === rKey && rr === gKey) return true
      if (draftMutual && rg === rKey && rr === gKey) return true
      return false
    })
    if (duplicate) {
      setRuleError(c.ruleDuplicateError)
      return
    }
    setExclusions(prev => [
      ...prev,
      { id: nextRuleId(), giver: draftGiver, receiver: draftReceiver, mutual: draftMutual },
    ])
    setDraftGiver('')
    setDraftReceiver('')
    clearDrawState(true)
  }, [draftGiver, draftReceiver, draftMutual, exclusions, c, clearDrawState])

  const handleRemoveRule = useCallback(
    (id?: string, index?: number) => {
      setExclusions(prev => prev.filter((rule, i) => (id ? rule.id !== id : i !== index)))
      setRuleError(null)
      clearDrawState(true)
    },
    [clearDrawState]
  )

  const handleDraw = useCallback(() => {
    setClearedNotice(false)
    const parsedAttempts = Number(maxAttemptsInput.trim())
    if (!parsed.ok) {
      setResult({
        ok: false,
        error: parsed.error,
        pairs: [],
        participants: parsed.participants,
        activeExclusionCount: 0,
        ignoredExclusionCount: 0,
        attempts: 0,
        maxAttempts: Number.isFinite(parsedAttempts) ? parsedAttempts : DEFAULT_MAX_ATTEMPTS,
        method: null,
      })
      setRevealedKeys(new Set())
      setShowAll(false)
      return
    }

    const res = generateDerangement(parsed.participants, {
      exclusions,
      maxAttempts: parsedAttempts,
      allowMatchingFallback: true,
    })
    setResult(res)
    setRevealedKeys(new Set())
    setShowAll(false)
    setCopiedCardKey(null)
  }, [parsed, exclusions, maxAttemptsInput])

  const handleReset = useCallback(() => {
    setRawInput('')
    setEventTitle('')
    setExclusions([])
    setDraftGiver('')
    setDraftReceiver('')
    setDraftMutual(true)
    setRuleError(null)
    setMaxAttemptsInput(String(DEFAULT_MAX_ATTEMPTS))
    setResult(null)
    setRevealedKeys(new Set())
    setShowAll(false)
    setCopiedCardKey(null)
    setClearedNotice(false)
  }, [])

  const toggleRevealCard = useCallback((giver: string) => {
    setRevealedKeys(prev => {
      const next = new Set(prev)
      if (next.has(giver)) {
        next.delete(giver)
      } else {
        next.add(giver)
      }
      return next
    })
  }, [])

  const handleToggleShowAll = useCallback(() => {
    if (!result || !result.ok) return
    if (showAll) {
      setShowAll(false)
      setRevealedKeys(new Set())
    } else {
      setShowAll(true)
      setRevealedKeys(new Set(result.pairs.map(p => p.giver)))
    }
  }, [showAll, result])

  const handleCopySingle = useCallback(
    async (giver: string, receiver: string) => {
      const msg = formatSingleRevealMessage({ giver, receiver }, lang, eventTitle)
      const ok = await copyToClipboard(msg)
      if (ok) {
        setCopiedCardKey(giver)
        setTimeout(() => {
          setCopiedCardKey(curr => (curr === giver ? null : curr))
        }, 1800)
      }
    },
    [lang, eventTitle]
  )

  const copyAllText = useMemo(() => {
    if (!result || !result.ok) return ''
    return formatPairsForCopy(result.pairs, copyFormat, lang, eventTitle)
  }, [result, copyFormat, lang, eventTitle])

  const revealedCount = result && result.ok ? revealedKeys.size : 0
  const unknownRuleCount = normalizedRules.ignored.filter(
    item => item.reason === 'unknown_participant'
  ).length

  const isParticipantPresent = useCallback(
    (name: string) => {
      const target = name.trim().toLowerCase()
      return participants.some(p => p.trim().toLowerCase() === target)
    },
    [participants]
  )

  const getErrorMessage = (res: SecretSantaResult): string => {
    if (!res.error) return ''
    const fn = c.errors[res.error]
    if (res.error === 'too_few_participants') return fn(MIN_PARTICIPANTS)
    if (res.error === 'too_many_participants') return fn(MAX_PARTICIPANTS)
    if (res.error === 'max_attempts_exceeded') return fn(res.maxAttempts)
    return fn(0)
  }

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Privacy banner */}
        <div className="card p-4 bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/60">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
            <div className="text-sm leading-relaxed">
              <div className="font-semibold text-emerald-800 dark:text-emerald-300">
                {c.privacyBadge}
              </div>
              <p className="text-emerald-700/90 dark:text-emerald-300/80 mt-0.5">{c.privacyNote}</p>
            </div>
          </div>
        </div>

        {/* Input & Configuration Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Participant Input */}
          <div className="lg:col-span-6 card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="ss-participants" className="font-semibold text-sm flex items-center gap-2">
                <Gift className="w-4 h-4 text-rose-500" />
                <span>{c.inputTitle}</span>
              </label>
              <span className="badge bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
                {c.countBadge(participants.length)}
              </span>
            </div>

            <textarea
              id="ss-participants"
              aria-label={c.participantsAria}
              value={rawInput}
              onChange={e => handleRawChange(e.target.value)}
              placeholder={c.inputPlaceholder}
              rows={9}
              className="editor-area min-h-[210px] font-sans"
            />

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-gray-400">
              <span>{c.inputHint}</span>
              {(parsed.removedEmpty > 0 || parsed.removedDuplicates > 0) && (
                <span className="text-amber-600 dark:text-amber-400 font-medium">
                  {c.removedMeta(parsed.removedEmpty, parsed.removedDuplicates)}
                </span>
              )}
            </div>

            {parsed.duplicateItems.length > 0 && (
              <div className="flex items-start gap-2 text-xs p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-amber-800 dark:text-amber-300">
                <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{c.duplicateWarning(parsed.duplicateItems)}</span>
              </div>
            )}

            {/* Presets + Clear */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                {c.presetsLabel}:
              </span>
              {SECRET_SANTA_PRESETS.map(preset => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleLoadPreset(preset)}
                  className="btn-secondary btn-sm"
                >
                  {preset.label[lang]}
                </button>
              ))}
              {rawInput && (
                <button
                  type="button"
                  onClick={handleClearList}
                  className="btn-ghost btn-sm text-gray-500 hover:text-red-600 dark:hover:text-red-400 ml-auto"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {c.clearList}
                </button>
              )}
            </div>

            {/* Optional Event Title */}
            <div className="pt-2 border-t border-gray-100 dark:border-gray-800">
              <label htmlFor="ss-event-title" className="label text-xs">
                {c.eventTitleLabel}
              </label>
              <input
                id="ss-event-title"
                type="text"
                value={eventTitle}
                onChange={e => setEventTitle(e.target.value)}
                placeholder={c.eventTitlePlaceholder}
                maxLength={100}
                className="input-field"
              />
            </div>
          </div>

          {/* Right: Exclusions & Settings */}
          <div className="lg:col-span-6 card p-5 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div>
                <h2 className="font-semibold text-sm flex items-center gap-2">
                  <ArrowLeftRight className="w-4 h-4 text-brand-500" />
                  <span>{c.exclusionsTitle}</span>
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{c.exclusionsHint}</p>
              </div>

              {participants.length < 2 ? (
                <div className="rounded-lg border border-dashed border-gray-200 dark:border-gray-800 p-4 text-xs text-gray-500 dark:text-gray-400">
                  {c.needMoreForRules}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2">
                    <select
                      aria-label={c.giverPlaceholder}
                      value={draftGiver}
                      onChange={e => {
                        setDraftGiver(e.target.value)
                        setRuleError(null)
                      }}
                      className="select-field w-full"
                    >
                      <option value="">{c.giverPlaceholder}</option>
                      {participants.map(name => (
                        <option key={`g-${name}`} value={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                    <span className="text-gray-400 flex justify-center">
                      {draftMutual ? (
                        <ArrowLeftRight className="w-4 h-4" />
                      ) : (
                        <ArrowRight className="w-4 h-4" />
                      )}
                    </span>
                    <select
                      aria-label={c.receiverPlaceholder}
                      value={draftReceiver}
                      onChange={e => {
                        setDraftReceiver(e.target.value)
                        setRuleError(null)
                      }}
                      className="select-field w-full"
                    >
                      <option value="">{c.receiverPlaceholder}</option>
                      {participants.map(name => (
                        <option key={`r-${name}`} value={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-2 text-xs text-gray-700 dark:text-gray-300 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={draftMutual}
                        onChange={e => setDraftMutual(e.target.checked)}
                        className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                      />
                      <span>{c.mutualToggle}</span>
                    </label>
                    <button
                      type="button"
                      onClick={handleAddRule}
                      className="btn-secondary btn-sm"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {c.addRuleBtn}
                    </button>
                  </div>

                  {ruleError && (
                    <div className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                      <span>{ruleError}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Active rule tags */}
              <div className="space-y-2">
                {exclusions.length === 0 ? (
                  <p className="text-xs text-gray-400 dark:text-gray-500">{c.noRules}</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {exclusions.map((rule, idx) => {
                      const active =
                        isParticipantPresent(rule.giver) && isParticipantPresent(rule.receiver)
                      return (
                        <span
                          key={rule.id ?? `${rule.giver}-${rule.receiver}-${idx}`}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border ${
                            active
                              ? 'bg-gray-50 dark:bg-gray-800/80 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200'
                              : 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 line-through opacity-80'
                          }`}
                        >
                          <span>{rule.giver}</span>
                          {rule.mutual ? (
                            <ArrowLeftRight className="w-3 h-3 text-gray-400" />
                          ) : (
                            <ArrowRight className="w-3 h-3 text-gray-400" />
                          )}
                          <span>{rule.receiver}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveRule(rule.id, idx)}
                            aria-label={c.removeRuleAria}
                            className="hover:text-red-500 transition-colors ml-0.5"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      )
                    })}
                  </div>
                )}

                {unknownRuleCount > 0 && (
                  <div className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>{c.ignoredRuleWarning(unknownRuleCount)}</span>
                  </div>
                )}
              </div>

              {/* Advanced collapsible settings */}
              <div className="pt-2 border-t border-gray-100 dark:border-gray-800">
                <button
                  type="button"
                  onClick={() => setShowAdvanced(prev => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 transition-colors"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>{c.settingsTitle}</span>
                </button>
                {showAdvanced && (
                  <div className="mt-3 space-y-1.5">
                    <label htmlFor="ss-max-attempts" className="label text-xs">
                      {c.maxAttemptsLabel}
                    </label>
                    <input
                      id="ss-max-attempts"
                      type="number"
                      min={MIN_MAX_ATTEMPTS}
                      max={MAX_MAX_ATTEMPTS}
                      step={10}
                      value={maxAttemptsInput}
                      onChange={e => setMaxAttemptsInput(e.target.value)}
                      className="input-field max-w-[160px]"
                    />
                    <p className="text-xs text-gray-500 dark:text-gray-400">{c.maxAttemptsHint}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Primary Actions */}
            <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-gray-100 dark:border-gray-800">
              <button
                type="button"
                onClick={handleDraw}
                className="btn-primary flex-1 min-w-[160px]"
              >
                <Shuffle className="w-4 h-4" />
                <span>{result && result.ok ? c.redrawBtn : c.generateBtn}</span>
              </button>
              <button type="button" onClick={handleReset} className="btn-secondary">
                <RotateCcw className="w-4 h-4" />
                <span>{c.resetBtn}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Cleared notice when user edits inputs after drawing */}
        {clearedNotice && !result && (
          <div className="card p-3 bg-blue-50/70 dark:bg-blue-950/20 border-blue-200 dark:border-blue-900/60 text-xs text-blue-700 dark:text-blue-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{c.resultsChangedHint}</span>
          </div>
        )}

        {/* Error card */}
        {result && !result.ok && (
          <div
            role="alert"
            className="card p-4 bg-red-50/80 dark:bg-red-950/30 border-red-200 dark:border-red-900/70"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
              <div className="text-sm">
                <div className="font-semibold text-red-800 dark:text-red-300">{c.errorTitle}</div>
                <p className="text-red-700 dark:text-red-300/90 mt-0.5">{getErrorMessage(result)}</p>
              </div>
            </div>
          </div>
        )}

        {/* Results Section */}
        {result && result.ok ? (
          <div className="card p-5 space-y-5">
            {/* Header & Controls */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="font-semibold text-base flex items-center gap-2">
                  <Gift className="w-4 h-4 text-rose-500" />
                  <span>{c.resultsTitle}</span>
                  <span className="badge bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 font-normal">
                    {result.method === 'matching' ? c.methodMatching : c.methodShuffle}
                  </span>
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{c.revealHint}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleShowAll}
                  className="btn-secondary btn-sm"
                >
                  {showAll ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{showAll ? c.hideAllBtn : c.showAllBtn}</span>
                </button>

                <div className="flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 p-1">
                  <span className="sr-only">{c.copyFormatLabel}</span>
                  <select
                    aria-label={c.copyFormatLabel}
                    value={copyFormat}
                    onChange={e => setCopyFormat(e.target.value as CopyFormat)}
                    className="bg-transparent text-xs px-2 py-1 focus:outline-none cursor-pointer"
                  >
                    <option value="reveal">{c.copyFormatReveal}</option>
                    <option value="all">{c.copyFormatAll}</option>
                  </select>
                  <CopyButton text={copyAllText} label={c.copyAllBtn} />
                </div>
              </div>
            </div>

            {/* Summary metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3">
                <div className="text-xs text-gray-500 dark:text-gray-400">{c.summaryParticipants}</div>
                <div className="text-lg font-bold mt-0.5">{result.participants.length}</div>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3">
                <div className="text-xs text-gray-500 dark:text-gray-400">{c.summaryExclusions}</div>
                <div className="text-lg font-bold mt-0.5">{result.activeExclusionCount}</div>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3">
                <div className="text-xs text-gray-500 dark:text-gray-400">{c.summaryAttempts}</div>
                <div className="text-lg font-bold mt-0.5">{result.attempts}</div>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3">
                <div className="text-xs text-gray-500 dark:text-gray-400">{c.summaryRevealed}</div>
                <div className="text-lg font-bold mt-0.5">
                  {revealedCount} / {result.pairs.length}
                </div>
              </div>
            </div>

            {revealedCount === 0 && (
              <div className="rounded-lg bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200/80 dark:border-rose-900/50 px-3 py-2 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
                <EyeOff className="w-3.5 h-3.5 flex-shrink-0" />
                <span>{c.privacyTipBanner}</span>
              </div>
            )}

            {/* Reveal Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {result.pairs.map(pair => {
                const isRevealed = showAll || revealedKeys.has(pair.giver)
                const isCopied = copiedCardKey === pair.giver
                return (
                  <div
                    key={pair.giver}
                    className={`rounded-xl border p-4 transition-all ${
                      isRevealed
                        ? 'border-rose-300 dark:border-rose-800 bg-rose-50/40 dark:bg-rose-950/20 shadow-sm'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/60 hover:border-brand-300 dark:hover:border-brand-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {lang === 'ja-JP' ? `${pair.giver} ${c.givesToLabel}` : `${pair.giver}`}
                        </div>
                        {lang !== 'ja-JP' && (
                          <div className="text-[11px] text-gray-400 dark:text-gray-500">
                            {c.givesToLabel}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopySingle(pair.giver, pair.receiver)}
                        aria-label={c.copyPersonAria(pair.giver)}
                        title={c.copyPersonAria(pair.giver)}
                        className="btn-ghost btn-sm px-2 py-1 text-xs flex-shrink-0"
                      >
                        {isCopied ? (
                          <span className="inline-flex items-center gap-1 text-green-600 dark:text-green-400">
                            <Check className="w-3.5 h-3.5" />
                            <span>{c.copiedShort}</span>
                          </span>
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleRevealCard(pair.giver)}
                      aria-expanded={isRevealed}
                      className={`mt-3 w-full rounded-lg px-3 py-3 text-center transition-all flex items-center justify-center gap-2 ${
                        isRevealed
                          ? 'bg-white dark:bg-gray-900 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 font-semibold text-base'
                          : 'bg-white dark:bg-gray-800 border border-dashed border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 text-sm'
                      }`}
                    >
                      {isRevealed ? (
                        <>
                          <Gift className="w-4 h-4 text-rose-500 flex-shrink-0" />
                          <span className="truncate">{pair.receiver}</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-4 h-4 flex-shrink-0" />
                          <span>{c.clickToReveal}</span>
                        </>
                      )}
                    </button>

                    {isRevealed && !showAll && (
                      <div className="mt-1.5 text-center text-[11px] text-gray-400 dark:text-gray-500">
                        {c.clickToHide}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        ) : (
          !result && (
            <div className="card p-10 text-center border-dashed">
              <Gift className="w-10 h-10 text-rose-400/80 mx-auto mb-3" />
              <h3 className="font-semibold text-gray-800 dark:text-gray-200">
                {c.emptyResultTitle}
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 max-w-lg mx-auto">
                {c.emptyResultDesc}
              </p>
            </div>
          )
        )}
      </div>
    </ToolPage>
  )
}
