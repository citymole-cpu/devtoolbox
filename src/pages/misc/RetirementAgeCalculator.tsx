import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  calculateRetirementAge,
  formatYearMonth,
  getTodayRef,
  parseBirthDateInput,
  type PolicyStage,
  type RetirementCategory,
  type RetirementCohortResult,
  type RetirementErrorCode,
} from '../../lib/retirementAgeCalculator'
import {
  AlertCircle,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Info,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react'

interface RetirementPreset {
  id: string
  birthInput: string
  gender: RetirementCategory
  label: Record<Language, string>
}

const RETIREMENT_PRESETS: RetirementPreset[] = [
  {
    id: 'male-1970',
    birthInput: '1970-06',
    gender: 'male',
    label: {
      'zh-CN': '1970年男（过渡期）',
      'en-US': '1970 Male (Transition)',
      'ja-JP': '1970年生・男性（移行期）',
    },
  },
  {
    id: 'male-1980',
    birthInput: '1980-06',
    gender: 'male',
    label: {
      'zh-CN': '1980年男（63岁）',
      'en-US': '1980 Male (Age 63)',
      'ja-JP': '1980年生・男性（63歳）',
    },
  },
  {
    id: 'fcadre-1975',
    birthInput: '1975-06',
    gender: 'female_cadre',
    label: {
      'zh-CN': '1975年女干部',
      'en-US': '1975 Female Cadre',
      'ja-JP': '1975年生・女性幹部',
    },
  },
  {
    id: 'fworker-1985',
    birthInput: '1985-06',
    gender: 'female_worker',
    label: {
      'zh-CN': '1985年女工人（55岁）',
      'en-US': '1985 Female Worker (Age 55)',
      'ja-JP': '1985年生・女性労働者（55歳）',
    },
  },
  {
    id: 'male-1960',
    birthInput: '1960-06',
    gender: 'male',
    label: {
      'zh-CN': '1960年男（已到退休）',
      'en-US': '1960 Male (Retired)',
      'ja-JP': '1960年生・男性（退職済）',
    },
  },
]

interface CategoryOption {
  value: RetirementCategory
  label: Record<Language, string>
  sublabel: Record<Language, string>
}

const CATEGORY_OPTIONS: CategoryOption[] = [
  {
    value: 'male',
    label: {
      'zh-CN': '男职工',
      'en-US': 'Male Employee',
      'ja-JP': '男性職員',
    },
    sublabel: {
      'zh-CN': '原 60 岁 → 渐进延至 63 岁',
      'en-US': '60 → 63 yrs gradually',
      'ja-JP': '旧60歳 → 段階的に63歳へ',
    },
  },
  {
    value: 'female_cadre',
    label: {
      'zh-CN': '女干部（管理技术岗）',
      'en-US': 'Female Cadre / Tech',
      'ja-JP': '女性幹部（管理・技術職）',
    },
    sublabel: {
      'zh-CN': '原 55 岁 → 渐进延至 58 岁',
      'en-US': '55 → 58 yrs gradually',
      'ja-JP': '旧55歳 → 段階的に58歳へ',
    },
  },
  {
    value: 'female_worker',
    label: {
      'zh-CN': '女工人（生产操作岗）',
      'en-US': 'Female Worker',
      'ja-JP': '女性労働者（現場職）',
    },
    sublabel: {
      'zh-CN': '原 50 岁 → 渐进延至 55 岁',
      'en-US': '50 → 55 yrs gradually',
      'ja-JP': '旧50歳 → 段階的に55歳へ',
    },
  },
]

interface UiText {
  presetsTitle: string
  copyResult: string
  clear: string
  inputTitle: string
  birthLabel: string
  birthPlaceholder: string
  birthHint: string
  genderLabel: string
  genderUnselectedHint: string
  retirementAgeTitle: string
  retirementDateTitle: string
  remainingTitle: string
  statusTitle: string
  statusRetired: string
  statusCurrentMonth: string
  statusNotRetired: string
  retiredBadgeNote: string
  currentMonthBadgeNote: string
  notRetiredBadgeNote: string
  elapsedLabel: string
  totalMonthsLabel: (months: number) => string
  originalAgeLabel: (age: number) => string
  delayMonthsLabel: (months: number) => string
  noDelayLabel: string
  formatAge: (years: number, months: number) => string
  formatDuration: (years: number, months: number) => string
  formatYearMonthDisplay: (year: number, month: number) => string
  stageLabels: Record<PolicyStage, string>
  comparisonTitle: string
  comparisonSubtitle: string
  colCategory: string
  colOriginalAge: string
  colDelay: string
  colRetireAge: string
  colRetireDate: string
  colStatus: string
  selectedTag: string
  rulesTitle: string
  rulesItems: string[]
  disclaimer: string
  errors: Record<RetirementErrorCode, string>
  copySummary: (params: {
    birthIso: string
    categoryLabel: string
    retireAgeStr: string
    delayStr: string
    retireDateStr: string
    statusStr: string
    remainingStr: string
  }) => string
}

const UI_TEXT: Record<Language, UiText> = {
  'zh-CN': {
    presetsTitle: '快捷场景',
    copyResult: '复制结果',
    clear: '清空',
    inputTitle: '出生年月与性别信息',
    birthLabel: '出生年月（支持 YYYY-MM 或 YYYY-MM-DD）',
    birthPlaceholder: '例如 1980-06 或 1980-06-15',
    birthHint: '可直接输入年月或使用右侧月历选择器，仅在浏览器本地计算。',
    genderLabel: '性别与岗位类型',
    genderUnselectedHint: '未选择（请选择下方一项）',
    retirementAgeTitle: '法定退休年龄',
    retirementDateTitle: '预计退休年月',
    remainingTitle: '距退休剩余时间',
    statusTitle: '当前退休状态',
    statusRetired: '已到退休年龄',
    statusCurrentMonth: '本月达到退休年龄',
    statusNotRetired: '尚未到退休年龄',
    retiredBadgeNote: '已达到或超过法定退休年龄',
    currentMonthBadgeNote: '本月正值法定退休年月',
    notRetiredBadgeNote: '仍在法定退休前工作阶段',
    elapsedLabel: '已超过退休年月',
    totalMonthsLabel: m => `共 ${m} 个月`,
    originalAgeLabel: age => `原标准 ${age} 岁`,
    delayMonthsLabel: m => `延迟 +${m} 个月`,
    noDelayLabel: '无延迟（+0 个月）',
    formatAge: (y, m) => (m > 0 ? `${y} 岁 ${m} 个月` : `${y} 岁`),
    formatDuration: (y, m) => {
      if (y === 0 && m === 0) return '0 个月'
      if (y === 0) return `${m} 个月`
      if (m === 0) return `${y} 年`
      return `${y} 年 ${m} 个月`
    },
    formatYearMonthDisplay: (y, m) => `${y} 年 ${String(m).padStart(2, '0')} 月`,
    stageLabels: {
      before_reform: '改革前原政策档',
      transition: '渐进延迟过渡期',
      full_target: '新法定目标年龄档',
    },
    comparisonTitle: '同出生年月三类人群对比',
    comparisonSubtitle: '按同一出生年月查看男职工、女干部、女工人的法定退休年龄与退休年月差异。',
    colCategory: '性别 / 岗位类型',
    colOriginalAge: '原退休年龄',
    colDelay: '延迟月数',
    colRetireAge: '法定退休年龄',
    colRetireDate: '预计退休年月',
    colStatus: '距退休 / 状态',
    selectedTag: '当前选择',
    rulesTitle: '现行参考延迟退休规则说明',
    rulesItems: [
      '男职工（1965–1976 年出生过渡）：原 60 岁起，自 1965 年 1 月出生起每 4 个月延迟 1 个月，逐步延迟至 63 岁（1977 年及以后出生均为 63 岁）。',
      '女干部 / 管理技术岗（1970–1981 年出生过渡）：原 55 岁起，自 1970 年 1 月出生起每 4 个月延迟 1 个月，逐步延迟至 58 岁（1982 年及以后出生均为 58 岁）。',
      '女工人 / 生产操作岗（1975–1984 年出生过渡）：原 50 岁起，自 1975 年 1 月出生起每 2 个月延迟 1 个月，逐步延迟至 55 岁（1985 年及以后出生均为 55 岁）。',
      '剩余时间按当前年月与预计退休年月的自然月差计算；如仅输入出生年月，默认按该月计算法定退休年月。',
    ],
    disclaimer:
      '提示与免责声明：本工具按现行《关于实施渐进式延迟法定退休年龄的办法》参考规则进行纯前端计算，未涵盖自愿弹性提前/延迟退休、特殊工种等个性化情形，具体退休时间及办理要求请以当地人社部门最新规定和正式核定为准。',
    errors: {
      empty_birth: '请输入或选择出生年月（如 1980-06）。',
      invalid_birth: '出生年月格式有误或日期不存在，请输入有效的 YYYY-MM 或 YYYY-MM-DD（年份不早于 1900）。',
      birth_in_future: '出生日期不能晚于今天，请检查输入。',
      empty_gender: '请选择性别与岗位类型（男职工 / 女干部 / 女工人）。',
    },
    copySummary: p =>
      [
        '【法定退休年龄测算结果】',
        `出生年月：${p.birthIso} | 类别：${p.categoryLabel}`,
        `法定退休年龄：${p.retireAgeStr}（${p.delayStr}）`,
        `预计退休年月：${p.retireDateStr}`,
        `退休状态：${p.statusStr}`,
        `时间差：${p.remainingStr}`,
        '（仅供参考，具体以当地人社部门最新规定与审核为准）',
      ].join('\n'),
  },
  'en-US': {
    presetsTitle: 'Quick Presets',
    copyResult: 'Copy Result',
    clear: 'Clear',
    inputTitle: 'Birth Date & Category',
    birthLabel: 'Birth Year-Month (YYYY-MM or YYYY-MM-DD)',
    birthPlaceholder: 'e.g. 1980-06 or 1980-06-15',
    birthHint: 'Enter YYYY-MM / YYYY-MM-DD or pick a month on the right. Runs 100% locally.',
    genderLabel: 'Gender & Role Category',
    genderUnselectedHint: 'Not selected (please choose one below)',
    retirementAgeTitle: 'Statutory Retirement Age',
    retirementDateTitle: 'Estimated Retirement Month',
    remainingTitle: 'Time Remaining',
    statusTitle: 'Retirement Status',
    statusRetired: 'Retirement Age Reached',
    statusCurrentMonth: 'Reaching Retirement This Month',
    statusNotRetired: 'Not Yet Retired',
    retiredBadgeNote: 'Statutory retirement age has been reached',
    currentMonthBadgeNote: 'Statutory retirement falls in the current month',
    notRetiredBadgeNote: 'Still before statutory retirement month',
    elapsedLabel: 'Past retirement by',
    totalMonthsLabel: m => `${m} months total`,
    originalAgeLabel: age => `Prior rule: ${age} yrs`,
    delayMonthsLabel: m => `Delayed +${m} mos`,
    noDelayLabel: 'No delay (+0 mos)',
    formatAge: (y, m) => (m > 0 ? `${y} yrs ${m} mos` : `${y} yrs`),
    formatDuration: (y, m) => {
      if (y === 0 && m === 0) return '0 mos'
      if (y === 0) return `${m} mo${m === 1 ? '' : 's'}`
      if (m === 0) return `${y} yr${y === 1 ? '' : 's'}`
      return `${y} yr${y === 1 ? '' : 's'} ${m} mo${m === 1 ? '' : 's'}`
    },
    formatYearMonthDisplay: (y, m) => formatYearMonth(y, m),
    stageLabels: {
      before_reform: 'Pre-Reform Rule',
      transition: 'Gradual Transition',
      full_target: 'Full Target Age',
    },
    comparisonTitle: 'Comparison Across All Three Categories',
    comparisonSubtitle: 'Side-by-side statutory retirement age and month for the same birth date.',
    colCategory: 'Category',
    colOriginalAge: 'Prior Age',
    colDelay: 'Delay',
    colRetireAge: 'Statutory Age',
    colRetireDate: 'Retire Month',
    colStatus: 'Remaining / Status',
    selectedTag: 'Selected',
    rulesTitle: 'Reference Policy Rules',
    rulesItems: [
      'Male Employees (1965–1976 transition): Increases from 60 to 63 by 1 month for every 4 birth months starting Jan 1965; 1977+ cohorts retire at 63.',
      'Female Cadres / Managerial & Technical (1970–1981 transition): Increases from 55 to 58 by 1 month for every 4 birth months starting Jan 1970; 1982+ cohorts retire at 58.',
      'Female Workers / Production (1975–1984 transition): Increases from 50 to 55 by 1 month for every 2 birth months starting Jan 1975; 1985+ cohorts retire at 55.',
      'Remaining time is calculated in calendar months between the current month and the estimated retirement month.',
    ],
    disclaimer:
      'Disclaimer: Calculations follow the published progressive statutory retirement delay schedule for reference only and do not cover voluntary flexible early/deferred retirement or special-occupation exceptions. Subject to the latest local HRSS regulations.',
    errors: {
      empty_birth: 'Please enter or select your birth year-month (e.g. 1980-06).',
      invalid_birth: 'Invalid birth date format or nonexistent calendar date (expected YYYY-MM or YYYY-MM-DD, year >= 1900).',
      birth_in_future: 'Birth date cannot be later than today.',
      empty_gender: 'Please select a gender/role category (Male / Female Cadre / Female Worker).',
    },
    copySummary: p =>
      [
        '[Statutory Retirement Age Estimate]',
        `Birth Date: ${p.birthIso} | Category: ${p.categoryLabel}`,
        `Statutory Retirement Age: ${p.retireAgeStr} (${p.delayStr})`,
        `Estimated Retirement Month: ${p.retireDateStr}`,
        `Status: ${p.statusStr}`,
        `Time Difference: ${p.remainingStr}`,
        '(For reference only; subject to official HRSS regulations.)',
      ].join('\n'),
  },
  'ja-JP': {
    presetsTitle: 'プリセット',
    copyResult: '結果をコピー',
    clear: 'クリア',
    inputTitle: '生年月・性別区分',
    birthLabel: '生年月（YYYY-MM または YYYY-MM-DD）',
    birthPlaceholder: '例: 1980-06 または 1980-06-15',
    birthHint: '直接入力または右側の年月ピッカーを使用できます。ブラウザ内のみで計算します。',
    genderLabel: '性別・職種区分',
    genderUnselectedHint: '未選択（下から選択してください）',
    retirementAgeTitle: '法定退職年齢',
    retirementDateTitle: '退職予定年月',
    remainingTitle: '退職までの残り期間',
    statusTitle: '現在のステータス',
    statusRetired: '退職年齢に到達済み',
    statusCurrentMonth: '今月が退職年月です',
    statusNotRetired: '退職年齢前',
    retiredBadgeNote: '法定退職年齢に達しています',
    currentMonthBadgeNote: '今月が法定退職年月に該当します',
    notRetiredBadgeNote: '法定退職前の就労期間です',
    elapsedLabel: '退職年月から経過',
    totalMonthsLabel: m => `合計 ${m} ヶ月`,
    originalAgeLabel: age => `旧基準 ${age} 歳`,
    delayMonthsLabel: m => `延長 +${m} ヶ月`,
    noDelayLabel: '延長なし（+0 ヶ月）',
    formatAge: (y, m) => (m > 0 ? `${y} 歳 ${m} ヶ月` : `${y} 歳`),
    formatDuration: (y, m) => {
      if (y === 0 && m === 0) return '0 ヶ月'
      if (y === 0) return `${m} ヶ月`
      if (m === 0) return `${y} 年`
      return `${y} 年 ${m} ヶ月`
    },
    formatYearMonthDisplay: (y, m) => `${y} 年 ${String(m).padStart(2, '0')} 月`,
    stageLabels: {
      before_reform: '改正前基準',
      transition: '段階的延長移行期',
      full_target: '新目標年齢区分',
    },
    comparisonTitle: '同一生年月での3区分比較',
    comparisonSubtitle: '同じ生年月における男性職員・女性幹部・女性労働者の法定退職年齢と退職年月を比較します。',
    colCategory: '性別 / 区分',
    colOriginalAge: '旧基準年齢',
    colDelay: '延長月数',
    colRetireAge: '法定退職年齢',
    colRetireDate: '退職予定年月',
    colStatus: '残り期間 / 状態',
    selectedTag: '選択中',
    rulesTitle: '段階的定年延長の参考ルール',
    rulesItems: [
      '男性職員（1965–1976年生が移行対象）：旧 60 歳から、1965 年 1 月生まれ以降 4 ヶ月ごとに 1 ヶ月延長し 63 歳へ（1977 年以降生まれは一律 63 歳）。',
      '女性幹部・管理技術職（1970–1981年生が移行対象）：旧 55 歳から、1970 年 1 月生まれ以降 4 ヶ月ごとに 1 ヶ月延長し 58 歳へ（1982 年以降生まれは一律 58 歳）。',
      '女性労働者・現場職（1975–1984年生が移行対象）：旧 50 歳から、1975 年 1 月生まれ以降 2 ヶ月ごとに 1 ヶ月延長し 55 歳へ（1985 年以降生まれは一律 55 歳）。',
      '残り期間は現在年月と退職予定年月の暦月差で算出しています。',
    ],
    disclaimer:
      '免責事項：本ツールは公開されている段階的法定退職年齢延長の参考規則に基づきブラウザ内で試算するものであり、弾力的早期・繰下げ退職や特殊職種等は含みません。実際の取扱いは所管の人的資源・社会保障部門の最新規定をご確認ください。',
    errors: {
      empty_birth: '生年月を入力または選択してください（例: 1980-06）。',
      invalid_birth: '生年月の形式が不正、または存在しない日付です（YYYY-MM または YYYY-MM-DD、1900 年以降）。',
      birth_in_future: '未来の日付・年月は指定できません。',
      empty_gender: '性別・職種区分（男性職員 / 女性幹部 / 女性労働者）を選択してください。',
    },
    copySummary: p =>
      [
        '【法定退職年齢試算結果】',
        `生年月：${p.birthIso} | 区分：${p.categoryLabel}`,
        `法定退職年齢：${p.retireAgeStr}（${p.delayStr}）`,
        `退職予定年月：${p.retireDateStr}`,
        `ステータス：${p.statusStr}`,
        `期間差：${p.remainingStr}`,
        '（参考値であり、詳細は所管当局の最新規定に準じます）',
      ].join('\n'),
  },
}

function getCategoryLabel(category: RetirementCategory, language: Language): string {
  return CATEGORY_OPTIONS.find(opt => opt.value === category)?.label[language] ?? category
}

export default function RetirementAgeCalculator() {
  const { language } = useI18n()
  const ui = UI_TEXT[language]

  const todayRef = useMemo(() => getTodayRef(), [])
  const todayYearMonth = useMemo(
    () => formatYearMonth(todayRef.year, todayRef.month),
    [todayRef]
  )

  const [birthInput, setBirthInput] = useState<string>('1980-06')
  const [gender, setGender] = useState<RetirementCategory | ''>('male')

  const monthPickerValue = useMemo(() => {
    const parsed = parseBirthDateInput(birthInput)
    return parsed.ok && 'data' in parsed ? parsed.data.yearMonthIso : ''
  }, [birthInput])

  const outcome = useMemo(
    () =>
      calculateRetirementAge({
        birthInput,
        gender,
        today: todayRef,
      }),
    [birthInput, gender, todayRef]
  )

  const applyPreset = (preset: RetirementPreset) => {
    setBirthInput(preset.birthInput)
    setGender(preset.gender)
  }

  const handleClear = () => {
    setBirthInput('')
    setGender('')
  }

  const copyText = useMemo(() => {
    if (!outcome.ok) return ''
    const { birth, selected } = outcome.data
    const retireAgeStr = ui.formatAge(selected.retirementAgeYears, selected.retirementAgeMonths)
    const delayStr =
      selected.delayMonths > 0 ? ui.delayMonthsLabel(selected.delayMonths) : ui.noDelayLabel
    const statusStr = selected.isCurrentMonthRetirement
      ? ui.statusCurrentMonth
      : selected.isRetired
        ? ui.statusRetired
        : ui.statusNotRetired
    const remainingStr = selected.isCurrentMonthRetirement
      ? ui.formatDuration(0, 0)
      : selected.isRetired
        ? `${ui.elapsedLabel} ${ui.formatDuration(selected.elapsedYears, selected.elapsedMonths)}`
        : `${ui.formatDuration(selected.remainingYears, selected.remainingMonths)} (${ui.totalMonthsLabel(selected.remainingTotalMonths)})`

    return ui.copySummary({
      birthIso: birth.inputIso,
      categoryLabel: getCategoryLabel(selected.category, language),
      retireAgeStr,
      delayStr,
      retireDateStr: selected.retireYearMonthIso,
      statusStr,
      remainingStr,
    })
  }, [outcome, ui, language])

  const renderCohortStatus = (cohort: RetirementCohortResult) => {
    if (cohort.isCurrentMonthRetirement) {
      return ui.statusCurrentMonth
    }
    if (cohort.isRetired) {
      return `${ui.statusRetired} (${ui.formatDuration(cohort.elapsedYears, cohort.elapsedMonths)})`
    }
    return ui.formatDuration(cohort.remainingYears, cohort.remainingMonths)
  }

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Top Action Bar: Presets + Copy & Clear */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-brand-500" />
              {ui.presetsTitle}:
            </span>
            {RETIREMENT_PRESETS.map(preset => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className="px-2.5 py-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 text-xs font-medium text-gray-700 dark:text-gray-200 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
              >
                {preset.label[language]}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <CopyButton
              text={copyText}
              label={ui.copyResult}
              className="border border-gray-200 dark:border-gray-700"
            />
            <button
              type="button"
              onClick={handleClear}
              className="btn-ghost btn-sm inline-flex items-center gap-1.5 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{ui.clear}</span>
            </button>
          </div>
        </div>

        {/* Input Card */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-5">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-brand-500" />
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {ui.inputTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Birth Year-Month Input */}
            <div className="lg:col-span-5 space-y-1.5">
              <label
                htmlFor="retirement-birth-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.birthLabel}
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="retirement-birth-input"
                  type="text"
                  inputMode="numeric"
                  value={birthInput}
                  onChange={e => setBirthInput(e.target.value)}
                  placeholder={ui.birthPlaceholder}
                  className="flex-1 min-w-0 px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm sm:text-base font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500"
                />
                <input
                  aria-label={ui.birthLabel}
                  type="month"
                  value={monthPickerValue}
                  max={todayYearMonth}
                  onChange={e => setBirthInput(e.target.value)}
                  className="w-40 shrink-0 px-3 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500"
                />
              </div>
              <p className="text-[11px] text-gray-400 dark:text-gray-500">{ui.birthHint}</p>
            </div>

            {/* Gender / Cohort Selection */}
            <div className="lg:col-span-7 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                  {ui.genderLabel}
                </span>
                {!gender && (
                  <span className="text-[11px] text-red-500 dark:text-red-400">
                    {ui.genderUnselectedHint}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {CATEGORY_OPTIONS.map(opt => {
                  const active = gender === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setGender(opt.value)}
                      className={`text-left px-3.5 py-2.5 rounded-xl border transition-colors ${
                        active
                          ? 'border-brand-500 bg-brand-50/80 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                          : 'border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-950/60 text-gray-700 dark:text-gray-300 hover:border-brand-300'
                      }`}
                    >
                      <div className="text-xs sm:text-sm font-semibold">{opt.label[language]}</div>
                      <div className="mt-0.5 text-[11px] text-gray-500 dark:text-gray-400">
                        {opt.sublabel[language]}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Validation Errors */}
        {'errors' in outcome && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-4 text-sm text-red-700 dark:text-red-300 space-y-1.5"
          >
            {outcome.errors.map((err, i) => (
              <div key={`${err.code}-${i}`} className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>{ui.errors[err.code]}</span>
              </div>
            ))}
          </div>
        )}

        {/* Results */}
        {outcome.ok && (
          <div className="space-y-5">
            {/* Primary KPI Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {/* Statutory Retirement Age */}
              <div className="rounded-xl border border-brand-200 dark:border-brand-900/60 bg-brand-50/60 dark:bg-brand-950/20 p-4">
                <div className="flex items-center justify-between text-xs font-medium text-brand-700 dark:text-brand-300">
                  <span>{ui.retirementAgeTitle}</span>
                  <UserCheck className="w-4 h-4 text-brand-500" />
                </div>
                <div className="mt-2 font-mono text-2xl font-bold text-brand-700 dark:text-brand-300">
                  {ui.formatAge(
                    outcome.data.selected.retirementAgeYears,
                    outcome.data.selected.retirementAgeMonths
                  )}
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-gray-600 dark:text-gray-400">
                  <span>{ui.originalAgeLabel(outcome.data.selected.originalAgeYears)}</span>
                  <span>·</span>
                  <span className="font-medium text-brand-600 dark:text-brand-400">
                    {outcome.data.selected.delayMonths > 0
                      ? ui.delayMonthsLabel(outcome.data.selected.delayMonths)
                      : ui.noDelayLabel}
                  </span>
                </div>
              </div>

              {/* Estimated Retirement Year-Month */}
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="flex items-center justify-between text-xs font-medium text-gray-600 dark:text-gray-400">
                  <span>{ui.retirementDateTitle}</span>
                  <CalendarCheck className="w-4 h-4 text-blue-500" />
                </div>
                <div className="mt-2 font-mono text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {outcome.data.selected.retireYearMonthIso}
                </div>
                <div className="mt-1.5 text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.formatYearMonthDisplay(
                    outcome.data.selected.retireYear,
                    outcome.data.selected.retireMonth
                  )}
                </div>
              </div>

              {/* Remaining Time */}
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="flex items-center justify-between text-xs font-medium text-gray-600 dark:text-gray-400">
                  <span>{ui.remainingTitle}</span>
                  <Clock className="w-4 h-4 text-amber-500" />
                </div>
                <div className="mt-2 font-mono text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {outcome.data.selected.isRetired
                    ? ui.formatDuration(0, 0)
                    : ui.formatDuration(
                        outcome.data.selected.remainingYears,
                        outcome.data.selected.remainingMonths
                      )}
                </div>
                <div className="mt-1.5 text-[11px] text-gray-500 dark:text-gray-400">
                  {outcome.data.selected.isCurrentMonthRetirement
                    ? ui.currentMonthBadgeNote
                    : outcome.data.selected.isRetired
                      ? `${ui.elapsedLabel}: ${ui.formatDuration(
                          outcome.data.selected.elapsedYears,
                          outcome.data.selected.elapsedMonths
                        )}`
                      : ui.totalMonthsLabel(outcome.data.selected.remainingTotalMonths)}
                </div>
              </div>

              {/* Status */}
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="flex items-center justify-between text-xs font-medium text-gray-600 dark:text-gray-400">
                  <span>{ui.statusTitle}</span>
                  <CheckCircle2
                    className={`w-4 h-4 ${
                      outcome.data.selected.isRetired ? 'text-emerald-500' : 'text-indigo-500'
                    }`}
                  />
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                      outcome.data.selected.isRetired
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                    }`}
                  >
                    {outcome.data.selected.isCurrentMonthRetirement
                      ? ui.statusCurrentMonth
                      : outcome.data.selected.isRetired
                        ? ui.statusRetired
                        : ui.statusNotRetired}
                  </span>
                </div>
                <div className="mt-2 text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.stageLabels[outcome.data.selected.policyStage]}
                </div>
              </div>
            </div>

            {/* Cohort Comparison Table */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                    <Users className="w-4 h-4 text-brand-500" />
                    {ui.comparisonTitle}
                  </h3>
                  <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                    {ui.comparisonSubtitle}
                  </p>
                </div>
                <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                  {outcome.data.birth.inputIso}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                      <th className="py-2.5 pr-3 font-medium">{ui.colCategory}</th>
                      <th className="py-2.5 px-3 font-medium">{ui.colOriginalAge}</th>
                      <th className="py-2.5 px-3 font-medium">{ui.colDelay}</th>
                      <th className="py-2.5 px-3 font-medium">{ui.colRetireAge}</th>
                      <th className="py-2.5 px-3 font-medium">{ui.colRetireDate}</th>
                      <th className="py-2.5 pl-3 font-medium">{ui.colStatus}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                    {outcome.data.allCohorts.map(cohort => {
                      const isSelected = cohort.category === outcome.data.selectedCategory
                      return (
                        <tr
                          key={cohort.category}
                          className={
                            isSelected
                              ? 'bg-brand-50/60 dark:bg-brand-950/25 font-medium'
                              : 'hover:bg-gray-50/70 dark:hover:bg-gray-800/40'
                          }
                        >
                          <td className="py-3 pr-3 text-gray-900 dark:text-gray-100">
                            <div className="flex flex-wrap items-center gap-2">
                              <span>{getCategoryLabel(cohort.category, language)}</span>
                              {isSelected && (
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-brand-500 text-white">
                                  {ui.selectedTag}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-3 font-mono text-gray-600 dark:text-gray-400">
                            {ui.formatAge(cohort.originalAgeYears, 0)}
                          </td>
                          <td className="py-3 px-3 font-mono text-gray-700 dark:text-gray-300">
                            {cohort.delayMonths > 0 ? `+${cohort.delayMonths}` : '0'}
                          </td>
                          <td className="py-3 px-3 font-mono font-semibold text-gray-900 dark:text-gray-100">
                            {ui.formatAge(cohort.retirementAgeYears, cohort.retirementAgeMonths)}
                          </td>
                          <td className="py-3 px-3 font-mono font-semibold text-brand-700 dark:text-brand-300">
                            {cohort.retireYearMonthIso}
                          </td>
                          <td className="py-3 pl-3 text-gray-700 dark:text-gray-300">
                            {renderCohortStatus(cohort)}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Policy Rules & Disclaimer */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-brand-500" />
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {ui.rulesTitle}
            </h3>
          </div>
          <ul className="space-y-1.5 text-xs text-gray-600 dark:text-gray-400 list-disc pl-5">
            {ui.rulesItems.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
          <div className="pt-2 border-t border-gray-100 dark:border-gray-800 text-[11px] leading-relaxed text-gray-500 dark:text-gray-400">
            {ui.disclaimer}
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
