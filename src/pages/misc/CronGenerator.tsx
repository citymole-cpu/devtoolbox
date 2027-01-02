import { useMemo, useState } from 'react'
import cronstrue from 'cronstrue/i18n'
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  HelpCircle,
  Info,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { ToolGuide } from '../../components/ToolGuide'
import { useI18n } from '../../components/I18nProvider'
import {
  CRON_FIELD_SPECS,
  CronFieldKey,
  CronLanguage,
  FieldBuilderMode,
  buildFieldExpression,
  formatCronError,
  getNextCronRuns,
  parseCronExpression,
  parseFieldBuilderState,
} from '../../lib/cronExpression'

const DEFAULT_CRON = '0 0 * * *'

interface PresetItem {
  exp: string
  label: Record<CronLanguage, string>
  desc: Record<CronLanguage, string>
}

const PRESETS: PresetItem[] = [
  {
    exp: '* * * * *',
    label: { 'zh-CN': '每分钟', 'en-US': 'Every Minute', 'ja-JP': '毎分' },
    desc: { 'zh-CN': '每分钟执行一次', 'en-US': 'Runs every minute', 'ja-JP': '1 分ごとに実行' },
  },
  {
    exp: '*/15 * * * *',
    label: { 'zh-CN': '每 15 分钟', 'en-US': 'Every 15 Minutes', 'ja-JP': '15 分ごと' },
    desc: { 'zh-CN': '在 0、15、30、45 分执行', 'en-US': 'At minute 0, 15, 30, and 45', 'ja-JP': '0・15・30・45 分に実行' },
  },
  {
    exp: '0 * * * *',
    label: { 'zh-CN': '每小时整点', 'en-US': 'Hourly', 'ja-JP': '毎時 0 分' },
    desc: { 'zh-CN': '每小时第 0 分执行', 'en-US': 'At minute 0 of every hour', 'ja-JP': '毎時 00 分に実行' },
  },
  {
    exp: '0 0 * * *',
    label: { 'zh-CN': '每天零点', 'en-US': 'Daily at Midnight', 'ja-JP': '毎日 0 時' },
    desc: { 'zh-CN': '每天 00:00 执行', 'en-US': 'Runs every day at 00:00', 'ja-JP': '毎日 00:00 に実行' },
  },
  {
    exp: '0 9 * * 1-5',
    label: { 'zh-CN': '工作日早 9 点', 'en-US': 'Weekdays at 09:00', 'ja-JP': '平日 9 時' },
    desc: { 'zh-CN': '周一至周五 09:00 执行', 'en-US': 'Monday to Friday at 09:00', 'ja-JP': '月〜金曜の 09:00 に実行' },
  },
  {
    exp: '0 0 * * 0',
    label: { 'zh-CN': '每周日零点', 'en-US': 'Weekly on Sunday', 'ja-JP': '毎週日曜 0 時' },
    desc: { 'zh-CN': '每周日 00:00 执行', 'en-US': 'Every Sunday at 00:00', 'ja-JP': '毎週日曜 00:00 に実行' },
  },
  {
    exp: '0 0 1 * *',
    label: { 'zh-CN': '每月 1 号零点', 'en-US': 'Monthly on the 1st', 'ja-JP': '毎月 1 日 0 時' },
    desc: { 'zh-CN': '每月 1 日 00:00 执行', 'en-US': 'On day 1 of every month at 00:00', 'ja-JP': '毎月 1 日 00:00 に実行' },
  },
  {
    exp: '0 9 15 * MON',
    label: { 'zh-CN': '15 号或周一早 9 点', 'en-US': '15th or Monday 09:00', 'ja-JP': '15 日または月曜 9 時' },
    desc: { 'zh-CN': '演示日/周 OR 语义', 'en-US': 'Demonstrates Day/Weekday OR rule', 'ja-JP': '日・曜日の OR 条件の例' },
  },
]

const UI_TEXT = {
  'zh-CN': {
    expressionLabel: 'Cron 表达式（标准 5 段：分 时 日 月 周）',
    reset: '重置',
    copy: '复制',
    meaningPrefix: '执行计划语义：',
    builderTitle: '可视化字段构建器（与表达式双向联动）',
    rawFieldInput: '当前字段表达式',
    modeEvery: '每单位 (*)',
    modeStep: '间隔 (*/N)',
    modeRange: '区间 (起-止)',
    modeSpecific: '指定值 (列表)',
    modeCustomHint: '当前为复合表达式，可直接编辑上方输入框，或切换下方模式重新生成。',
    stepLabel: '每隔',
    stepSuffix: { minute: '分钟', hour: '小时', day: '天', month: '个月', weekday: '天（周内）' },
    rangeFrom: '从',
    rangeTo: '到',
    specificHint: '点击选择要触发的值（可多选）',
    selectAll: '清空重选',
    fieldNames: { minute: '分', hour: '时', day: '日', month: '月', weekday: '周' },
    fieldRanges: {
      minute: '0-59',
      hour: '0-23',
      day: '1-31',
      month: '1-12 / JAN-DEC',
      weekday: '0-7 (0/7=周日) / SUN-SAT',
    },
    monthShort: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
    weekdayShort: ['周日 (0)', '周一 (1)', '周二 (2)', '周三 (3)', '周四 (4)', '周五 (5)', '周六 (6)'],
    nextRunsTitle: '未来 10 次执行时间',
    timezoneLabel: '本地时区',
    orSemanticsActive: '当前表达式同时限制了“日”与“周”，按标准 Cron（Vixie）采用 OR 语义：满足“日”或满足“周”任一条件即执行。',
    orSemanticsNote: '提示：当“日”和“周”同时非 * 时，按标准 Cron 遵循 OR（并集）语义；2 月 29 日仅在闰年触发，31 日在小月自动跳过。',
    noUpcomingRuns: '未来 100 年内没有匹配的日期（例如 2 月 31 日不存在）。',
    invalidSchedule: '表达式存在错误，修正后将自动计算未来 10 次执行时间。',
    presetsTitle: '常用 Cron 预设',
    syntaxTitle: '语法与规则说明',
    syntaxItems: [
      { code: '*', desc: '通配符，匹配该字段的所有允许值。' },
      { code: ',', desc: '列举多个值，例如 0,15,30,45 或 JAN,JUN,DEC。' },
      { code: '-', desc: '闭区间范围，例如 1-5 或 MON-FRI（周字段支持 FRI-SUN）。' },
      { code: '/', desc: '步进间隔，例如 */15 表示每 15 个单位，5/20 表示从 5 开始每 20 个单位。' },
      { code: 'JAN-DEC / SUN-SAT', desc: '月份与星期支持英文三字母缩写（不区分大小写），周日 0 与 7 等价。' },
      { code: '日 + 周 (OR)', desc: '同时指定“日”和“周”（两者均不为 *）时，满足任意一个条件即触发。' },
    ],
  },
  'en-US': {
    expressionLabel: 'Cron Expression (Standard 5 fields: Min Hour Day Month Weekday)',
    reset: 'Reset',
    copy: 'Copy',
    meaningPrefix: 'Schedule summary: ',
    builderTitle: 'Visual Field Builder (Two-way Sync)',
    rawFieldInput: 'Field expression',
    modeEvery: 'Every (*)',
    modeStep: 'Interval (*/N)',
    modeRange: 'Range (a-b)',
    modeSpecific: 'Specific values',
    modeCustomHint: 'This field uses a composite expression. Edit it directly or pick a mode below to replace it.',
    stepLabel: 'Every',
    stepSuffix: { minute: 'minute(s)', hour: 'hour(s)', day: 'day(s)', month: 'month(s)', weekday: 'day(s) of week' },
    rangeFrom: 'From',
    rangeTo: 'To',
    specificHint: 'Click to toggle one or more values',
    selectAll: 'Reset selection',
    fieldNames: { minute: 'Minute', hour: 'Hour', day: 'Day', month: 'Month', weekday: 'Weekday' },
    fieldRanges: {
      minute: '0-59',
      hour: '0-23',
      day: '1-31',
      month: '1-12 / JAN-DEC',
      weekday: '0-7 (0/7=Sun) / SUN-SAT',
    },
    monthShort: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    weekdayShort: ['Sun (0)', 'Mon (1)', 'Tue (2)', 'Wed (3)', 'Thu (4)', 'Fri (5)', 'Sat (6)'],
    nextRunsTitle: 'Next 10 Scheduled Runs',
    timezoneLabel: 'Local timezone',
    orSemanticsActive: 'Both Day-of-Month and Day-of-Week are restricted. Standard Vixie Cron uses OR semantics: triggers when either matches.',
    orSemanticsNote: 'Note: When both Day and Weekday are non-*, standard Cron applies OR semantics. Feb 29 runs on leap years only; day 31 skips shorter months.',
    noUpcomingRuns: 'No matching date found within the next 100 years (e.g., Feb 31 does not exist).',
    invalidSchedule: 'Fix the expression error above to preview the next 10 execution times.',
    presetsTitle: 'Common Presets',
    syntaxTitle: 'Syntax & Rules',
    syntaxItems: [
      { code: '*', desc: 'Wildcard matching every allowed value in the field.' },
      { code: ',', desc: 'List of values, e.g. 0,15,30,45 or JAN,JUN,DEC.' },
      { code: '-', desc: 'Inclusive range, e.g. 1-5 or MON-FRI (weekday supports FRI-SUN).' },
      { code: '/', desc: 'Step interval, e.g. */15 for every 15 units, or 5/20 starting at 5.' },
      { code: 'JAN-DEC / SUN-SAT', desc: 'Case-insensitive month & weekday names; Sunday is both 0 and 7.' },
      { code: 'Day + Weekday (OR)', desc: 'When both Day and Weekday are restricted (not *), either match triggers execution.' },
    ],
  },
  'ja-JP': {
    expressionLabel: 'Cron 式（標準 5 フィールド：分 時 日 月 曜日）',
    reset: 'リセット',
    copy: 'コピー',
    meaningPrefix: '実行スケジュール：',
    builderTitle: 'ビジュアルフィールドビルダー（双方向同期）',
    rawFieldInput: 'フィールド式',
    modeEvery: '毎単位 (*)',
    modeStep: '間隔 (*/N)',
    modeRange: '範囲 (開始-終了)',
    modeSpecific: '指定値 (リスト)',
    modeCustomHint: '複合式が設定されています。直接編集するか、下のモードを選択して再構成できます。',
    stepLabel: '間隔',
    stepSuffix: { minute: '分ごと', hour: '時間ごと', day: '日ごと', month: 'か月ごと', weekday: '曜日おき' },
    rangeFrom: '開始',
    rangeTo: '終了',
    specificHint: 'クリックして値を選択（複数選択可）',
    selectAll: '選択をリセット',
    fieldNames: { minute: '分', hour: '時', day: '日', month: '月', weekday: '曜日' },
    fieldRanges: {
      minute: '0-59',
      hour: '0-23',
      day: '1-31',
      month: '1-12 / JAN-DEC',
      weekday: '0-7 (0/7=日) / SUN-SAT',
    },
    monthShort: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
    weekdayShort: ['日 (0)', '月 (1)', '火 (2)', '水 (3)', '木 (4)', '金 (5)', '土 (6)'],
    nextRunsTitle: '次回 10 回の実行予定時刻',
    timezoneLabel: 'ローカルタイムゾーン',
    orSemanticsActive: '「日」と「曜日」の両方が制限されています。標準 Cron（Vixie）に従い OR 条件（いずれかに一致で実行）で計算されます。',
    orSemanticsNote: '注記：「日」と「曜日」がともに * 以外の場合は OR（和集合）条件となります。2 月 29 日はうるう年のみ、31 日は小の月をスキップします。',
    noUpcomingRuns: '今後 100 年間に一致する日付がありません（例：2 月 31 日など）。',
    invalidSchedule: '式のエラーを修正すると、次回 10 回の実行予定時刻が表示されます。',
    presetsTitle: 'よく使う Cron プリセット',
    syntaxTitle: '構文とルール',
    syntaxItems: [
      { code: '*', desc: 'ワイルドカード。そのフィールドのすべての値に一致します。' },
      { code: ',', desc: '値の列挙。例: 0,15,30,45 や JAN,JUN,DEC。' },
      { code: '-', desc: '範囲指定。例: 1-5 や MON-FRI（曜日は FRI-SUN も対応）。' },
      { code: '/', desc: 'ステップ間隔。例: */15 は 15 単位ごと、5/20 は 5 から 20 おき。' },
      { code: 'JAN-DEC / SUN-SAT', desc: '月・曜日の英語 3 文字表記（大小文字不問）に対応。日曜は 0 と 7 が同値です。' },
      { code: '日 + 曜日 (OR)', desc: '日と曜日の両方が * 以外の場合、どちらかに一致すると実行されます。' },
    ],
  },
} as const

function getCronstrueLocale(lang: CronLanguage): string {
  if (lang === 'zh-CN') return 'zh_CN'
  if (lang === 'ja-JP') return 'ja'
  return 'en'
}

function getLocalTimezoneInfo(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
    const offsetMinutes = -new Date().getTimezoneOffset()
    const sign = offsetMinutes >= 0 ? '+' : '-'
    const abs = Math.abs(offsetMinutes)
    const hh = String(Math.floor(abs / 60)).padStart(2, '0')
    const mm = String(abs % 60).padStart(2, '0')
    return tz ? `${tz} (UTC${sign}${hh}:${mm})` : `UTC${sign}${hh}:${mm}`
  } catch {
    return 'Local'
  }
}

function formatRunDate(date: Date, lang: CronLanguage): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  const ymd = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
  const hm = `${pad(date.getHours())}:${pad(date.getMinutes())}`
  const weekday = new Intl.DateTimeFormat(lang, { weekday: 'short' }).format(date)
  return `${ymd} ${hm} (${weekday})`
}

export default function CronGenerator() {
  const { language } = useI18n()
  const ui = UI_TEXT[language]

  const [cronExp, setCronExp] = useState(DEFAULT_CRON)
  const [activeField, setActiveField] = useState<CronFieldKey>('minute')

  const timezoneInfo = useMemo(() => getLocalTimezoneInfo(), [])

  const parseResult = useMemo(() => parseCronExpression(cronExp), [cronExp])

  const fieldTokens = useMemo<[string, string, string, string, string]>(() => {
    const parts = cronExp.trim().split(/\s+/)
    return [
      parts[0] ?? '*',
      parts[1] ?? '*',
      parts[2] ?? '*',
      parts[3] ?? '*',
      parts[4] ?? '*',
    ]
  }, [cronExp])

  const description = useMemo(() => {
    if (!('value' in parseResult)) return ''
    try {
      return cronstrue.toString(parseResult.value.raw, {
        locale: getCronstrueLocale(language),
        use24HourTimeFormat: true,
      })
    } catch {
      try {
        return cronstrue.toString(parseResult.value.raw, { use24HourTimeFormat: true })
      } catch {
        return ''
      }
    }
  }, [parseResult, language])

  const errorMessage = useMemo(() => {
    if (!('error' in parseResult)) return ''
    return formatCronError(parseResult.error, language)
  }, [parseResult, language])

  const nextRuns = useMemo(() => {
    if (!('value' in parseResult)) return []
    return getNextCronRuns(parseResult.value, 10, new Date())
  }, [parseResult])

  const updateFieldToken = (fieldIndex: number, nextToken: string) => {
    const nextParts: [string, string, string, string, string] = [...fieldTokens]
    nextParts[fieldIndex] = nextToken
    setCronExp(nextParts.join(' '))
  }

  const activeSpec = CRON_FIELD_SPECS.find(s => s.key === activeField) ?? CRON_FIELD_SPECS[0]
  const activeRawToken = fieldTokens[activeSpec.index]
  const activeBuilder = useMemo(
    () => parseFieldBuilderState(activeRawToken, activeField),
    [activeRawToken, activeField]
  )

  const handleModeChange = (mode: FieldBuilderMode) => {
    const nextExpr = buildFieldExpression({ ...activeBuilder, mode }, activeField)
    updateFieldToken(activeSpec.index, nextExpr)
  }

  const handleStepChange = (step: number) => {
    const clamped = Math.max(1, Math.min(activeSpec.displayMax || 1, step))
    const nextExpr = buildFieldExpression(
      { ...activeBuilder, mode: 'step', step: clamped },
      activeField
    )
    updateFieldToken(activeSpec.index, nextExpr)
  }

  const handleRangeChange = (rangeStart: number, rangeEnd: number) => {
    const start = Math.max(activeSpec.min, Math.min(activeSpec.displayMax, rangeStart))
    const end = Math.max(start, Math.min(activeSpec.displayMax, rangeEnd))
    const nextExpr = buildFieldExpression(
      { ...activeBuilder, mode: 'range', rangeStart: start, rangeEnd: end },
      activeField
    )
    updateFieldToken(activeSpec.index, nextExpr)
  }

  const handleToggleSpecific = (val: number) => {
    const current = activeBuilder.mode === 'specific' ? activeBuilder.specificValues : []
    const exists = current.includes(val)
    const nextValues = exists
      ? current.filter(v => v !== val)
      : [...current, val].sort((a, b) => a - b)

    if (nextValues.length === 0) {
      updateFieldToken(activeSpec.index, '*')
      return
    }
    const nextExpr = buildFieldExpression(
      { ...activeBuilder, mode: 'specific', specificValues: nextValues },
      activeField
    )
    updateFieldToken(activeSpec.index, nextExpr)
  }

  const getValueLabel = (field: CronFieldKey, value: number): string => {
    if (field === 'month') return ui.monthShort[value - 1] ?? String(value)
    if (field === 'weekday') return ui.weekdayShort[value] ?? String(value)
    return String(value).padStart(field === 'minute' || field === 'hour' ? 2 : 1, '0')
  }

  const specificOptions = useMemo(() => {
    const opts: number[] = []
    for (let v = activeSpec.min; v <= activeSpec.displayMax; v++) {
      opts.push(v)
    }
    return opts
  }, [activeSpec])

  const errorFieldIndex = 'error' in parseResult ? parseResult.error.fieldIndex : null

  return (
    <ToolPage>
      <div className="flex flex-col gap-6">
        {/* Main Expression Input & Summary */}
        <div className="card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <label htmlFor="cron-expression-input" className="label mb-0">
              {ui.expressionLabel}
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCronExp(DEFAULT_CRON)}
                className="btn-ghost btn-sm inline-flex items-center gap-1.5"
                title={ui.reset}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{ui.reset}</span>
              </button>
              <CopyButton text={cronExp.trim()} label={ui.copy} />
            </div>
          </div>

          <input
            id="cron-expression-input"
            type="text"
            value={cronExp}
            onChange={e => setCronExp(e.target.value)}
            placeholder="* * * * *"
            spellCheck={false}
            className={`input-field font-mono text-lg font-semibold tracking-wider mb-3 ${
              !parseResult.ok
                ? 'border-red-400 dark:border-red-600 focus:ring-red-500'
                : ''
            }`}
          />

          {/* 5 Field Quick Overview & Direct Inputs */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 mb-3">
            {CRON_FIELD_SPECS.map(spec => {
              const isSelected = activeField === spec.key
              const hasFieldError = errorFieldIndex === spec.index
              return (
                <div
                  key={spec.key}
                  onClick={() => setActiveField(spec.key)}
                  className={`rounded-lg border p-2.5 cursor-pointer transition-colors ${
                    hasFieldError
                      ? 'border-red-400 dark:border-red-600 bg-red-50/70 dark:bg-red-950/30'
                      : isSelected
                        ? 'border-brand-500 bg-brand-50/60 dark:bg-brand-950/30'
                        : 'border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-semibold text-gray-800 dark:text-gray-200">
                      {spec.index + 1}. {ui.fieldNames[spec.key]}
                    </span>
                    <span className="text-[10px] text-gray-400">
                      {spec.min}-{spec.max}
                    </span>
                  </div>
                  <input
                    type="text"
                    value={fieldTokens[spec.index]}
                    onFocus={() => setActiveField(spec.key)}
                    onChange={e => updateFieldToken(spec.index, e.target.value)}
                    spellCheck={false}
                    aria-label={ui.fieldNames[spec.key]}
                    className="input-field font-mono text-sm py-1 px-2"
                  />
                </div>
              )
            })}
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 p-3 rounded-lg text-sm"
            >
              <AlertCircle className="w-5 h-5 flex-shrink-0 text-red-500 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {parseResult.ok && description && (
            <div className="flex items-start gap-2 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 text-blue-800 dark:text-blue-200 p-3 rounded-lg text-sm">
              <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-blue-500 mt-0.5" />
              <div>
                <span className="font-semibold">{ui.meaningPrefix}</span>
                <span className="font-medium">{description}</span>
              </div>
            </div>
          )}
        </div>

        {/* Visual Field Builder */}
        <div className="card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-brand-500" />
              <span>{ui.builderTitle}</span>
            </h2>
            <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">
              {ui.fieldNames[activeField]}: {ui.fieldRanges[activeField]}
            </span>
          </div>

          {/* Field Tabs */}
          <div className="flex flex-wrap gap-2 mb-4 border-b border-gray-200 dark:border-gray-800 pb-3">
            {CRON_FIELD_SPECS.map(spec => {
              const active = activeField === spec.key
              const hasErr = errorFieldIndex === spec.index
              return (
                <button
                  key={spec.key}
                  type="button"
                  onClick={() => setActiveField(spec.key)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors inline-flex items-center gap-1.5 ${
                    hasErr
                      ? 'bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 border border-red-300 dark:border-red-800'
                      : active
                        ? 'bg-brand-600 text-white'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                  }`}
                >
                  <span>{ui.fieldNames[spec.key]}</span>
                  <code className="text-xs opacity-80 font-mono">{fieldTokens[spec.index]}</code>
                </button>
              )
            })}
          </div>

          {/* Mode Selector */}
          <div className="flex flex-wrap gap-2 mb-4">
            {(
              [
                { id: 'every', label: ui.modeEvery },
                { id: 'step', label: ui.modeStep },
                { id: 'range', label: ui.modeRange },
                { id: 'specific', label: ui.modeSpecific },
              ] as { id: FieldBuilderMode; label: string }[]
            ).map(m => (
              <button
                key={m.id}
                type="button"
                onClick={() => handleModeChange(m.id)}
                className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium border transition-colors ${
                  activeBuilder.mode === m.id
                    ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                    : 'border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-700'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Mode Controls */}
          {activeBuilder.mode === 'custom' && (
            <div className="text-sm text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-lg p-3">
              {ui.modeCustomHint}
            </div>
          )}

          {activeBuilder.mode === 'every' && (
            <div className="text-sm text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-900/60 rounded-lg p-3 font-mono">
              * ({ui.fieldNames[activeField]}: {ui.fieldRanges[activeField]})
            </div>
          )}

          {activeBuilder.mode === 'step' && (
            <div className="flex flex-wrap items-center gap-3 bg-gray-50 dark:bg-gray-900/60 rounded-lg p-4">
              <span className="text-sm text-gray-700 dark:text-gray-300">{ui.stepLabel}</span>
              <input
                type="number"
                min={1}
                max={activeSpec.displayMax}
                value={activeBuilder.step}
                onChange={e => handleStepChange(Number(e.target.value) || 1)}
                className="input-field w-24 font-mono text-center"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">
                {ui.stepSuffix[activeField]}
              </span>
              <code className="ml-auto text-xs font-mono px-2 py-1 rounded bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                */{activeBuilder.step}
              </code>
            </div>
          )}

          {activeBuilder.mode === 'range' && (
            <div className="flex flex-wrap items-center gap-3 bg-gray-50 dark:bg-gray-900/60 rounded-lg p-4">
              <label className="text-sm text-gray-700 dark:text-gray-300">{ui.rangeFrom}</label>
              <select
                value={activeBuilder.rangeStart}
                onChange={e =>
                  handleRangeChange(Number(e.target.value), Math.max(Number(e.target.value), activeBuilder.rangeEnd))
                }
                className="input-field w-auto font-mono"
              >
                {specificOptions.map(v => (
                  <option key={v} value={v}>
                    {getValueLabel(activeField, v)}
                  </option>
                ))}
              </select>
              <label className="text-sm text-gray-700 dark:text-gray-300">{ui.rangeTo}</label>
              <select
                value={activeBuilder.rangeEnd}
                onChange={e =>
                  handleRangeChange(Math.min(activeBuilder.rangeStart, Number(e.target.value)), Number(e.target.value))
                }
                className="input-field w-auto font-mono"
              >
                {specificOptions.map(v => (
                  <option key={v} value={v}>
                    {getValueLabel(activeField, v)}
                  </option>
                ))}
              </select>
              <code className="ml-auto text-xs font-mono px-2 py-1 rounded bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                {activeBuilder.rangeStart}-{activeBuilder.rangeEnd}
              </code>
            </div>
          )}

          {activeBuilder.mode === 'specific' && (
            <div className="bg-gray-50 dark:bg-gray-900/60 rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs text-gray-500 dark:text-gray-400">{ui.specificHint}</span>
                <button
                  type="button"
                  onClick={() => updateFieldToken(activeSpec.index, String(activeSpec.min))}
                  className="text-xs text-brand-600 dark:text-brand-400 hover:underline"
                >
                  {ui.selectAll}
                </button>
              </div>
              <div
                className={`grid gap-1.5 ${
                  activeField === 'weekday'
                    ? 'grid-cols-2 sm:grid-cols-7'
                    : activeField === 'month'
                      ? 'grid-cols-3 sm:grid-cols-6'
                      : 'grid-cols-6 sm:grid-cols-10 md:grid-cols-12'
                }`}
              >
                {specificOptions.map(val => {
                  const selected = activeBuilder.specificValues.includes(val)
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => handleToggleSpecific(val)}
                      className={`py-1.5 px-2 rounded text-xs font-mono font-medium border transition-colors ${
                        selected
                          ? 'bg-brand-600 text-white border-brand-600'
                          : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-brand-400'
                      }`}
                    >
                      {getValueLabel(activeField, val)}
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {/* Next 10 Execution Times */}
        <div className="card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-brand-500" />
              <span>{ui.nextRunsTitle}</span>
            </h2>
            <span className="text-xs px-2.5 py-1 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 font-mono">
              {ui.timezoneLabel}: {timezoneInfo}
            </span>
          </div>

          {'value' in parseResult && parseResult.value.usesDayWeekdayOr && (
            <div className="flex items-start gap-2 mb-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-200 p-3 rounded-lg text-xs sm:text-sm">
              <Info className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-500" />
              <span>{ui.orSemanticsActive}</span>
            </div>
          )}

          {!parseResult.ok ? (
            <div className="text-sm text-gray-500 dark:text-gray-400 py-4 text-center">
              {ui.invalidSchedule}
            </div>
          ) : nextRuns.length === 0 ? (
            <div className="text-sm text-amber-700 dark:text-amber-300 py-4 text-center">
              {ui.noUpcomingRuns}
            </div>
          ) : (
            <ol className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {nextRuns.map((date, idx) => (
                <li
                  key={`${date.getTime()}-${idx}`}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-900/60 border border-gray-200/80 dark:border-gray-800"
                >
                  <span className="w-6 h-6 rounded-full bg-brand-100 dark:bg-brand-950 text-brand-700 dark:text-brand-300 text-xs font-semibold flex items-center justify-center flex-shrink-0">
                    {idx + 1}
                  </span>
                  <span className="font-mono text-sm text-gray-800 dark:text-gray-200">
                    {formatRunDate(date, language)}
                  </span>
                </li>
              ))}
            </ol>
          )}

          <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
            {ui.orSemanticsNote}
          </p>
        </div>

        {/* Common Presets */}
        <div className="card p-5">
          <h2 className="text-base font-semibold mb-3">{ui.presetsTitle}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            {PRESETS.map(item => (
              <button
                key={item.exp}
                type="button"
                onClick={() => setCronExp(item.exp)}
                className={`p-3 text-left border rounded-lg transition-colors ${
                  cronExp.trim() === item.exp
                    ? 'border-brand-500 bg-brand-50/60 dark:bg-brand-950/30'
                    : 'border-gray-200 dark:border-gray-800 hover:border-brand-500 hover:bg-brand-50/40 dark:hover:bg-brand-950/20'
                }`}
              >
                <div className="font-semibold text-sm text-gray-900 dark:text-gray-100">
                  {item.label[language]}
                </div>
                <div className="font-mono text-xs text-brand-600 dark:text-brand-400 mt-1">
                  {item.exp}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {item.desc[language]}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Syntax & Rules Explanation */}
        <div className="card p-5">
          <h2 className="text-base font-semibold mb-3 flex items-center gap-1.5">
            <HelpCircle className="w-4 h-4 text-gray-400" />
            <span>{ui.syntaxTitle}</span>
          </h2>
          <div className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed space-y-1.5">
            {ui.syntaxItems.map(item => (
              <p key={item.code}>
                <code className="font-mono text-xs bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 rounded mr-1.5 text-gray-800 dark:text-gray-200">
                  {item.code}
                </code>
                {item.desc}
              </p>
            ))}
          </div>
        </div>
      </div>
      <ToolGuide toolId="cron" />
    </ToolPage>
  )
}
