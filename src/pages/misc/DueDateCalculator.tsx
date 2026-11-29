import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  DEFAULT_CYCLE_LENGTH,
  MAX_CYCLE_LENGTH,
  MIN_CYCLE_LENGTH,
  STANDARD_GESTATION_DAYS,
  calculateDueDate,
  getTodayISO,
  getWeekdayLabel,
  parseFlexibleDate,
  type DueDateErrorCode,
  type TimelineStatus,
} from '../../lib/dueDateCalculator'
import { fromUtcMs, parseISODate } from '../../lib/dateCalculator'
import {
  AlertCircle,
  Baby,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  HeartPulse,
  Info,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  Trash2,
} from 'lucide-react'

const MS_PER_DAY = 86_400_000

function getDefaultLmpISO(todayISO: string): string {
  const today = parseISODate(todayISO)
  if (!today) return todayISO
  // Default to 12 weeks (84 days) ago so users immediately see an illustrative pregnancy timeline
  return fromUtcMs(today.utcMs - 84 * MS_PER_DAY).iso
}

export default function DueDateCalculator() {
  const { language } = useI18n()

  const todayISO = useMemo(() => getTodayISO(), [])
  const defaultLmpISO = useMemo(() => getDefaultLmpISO(todayISO), [todayISO])

  const [lmpInput, setLmpInput] = useState<string>(defaultLmpISO)
  const [cycleInput, setCycleInput] = useState<string>(String(DEFAULT_CYCLE_LENGTH))

  const parsedCycle = useMemo(() => {
    const trimmed = cycleInput.trim()
    if (!trimmed) return DEFAULT_CYCLE_LENGTH
    const num = Number(trimmed)
    return num
  }, [cycleInput])

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        lmpLabel: 'First Day of Last Menstrual Period (LMP)',
        lmpPlaceholder: 'YYYY-MM-DD (e.g. 2026-09-06)',
        setToday: 'Set to Today',
        cycleLabel: 'Average Menstrual Cycle (optional)',
        cycleUnit: 'days',
        cycleRangeHint: `${MIN_CYCLE_LENGTH}–${MAX_CYCLE_LENGTH} days, default ${DEFAULT_CYCLE_LENGTH}`,
        resetCycle: 'Default 28d',
        cycleAdjLabel: (adj: number) =>
          adj === 0
            ? 'Standard 28-day cycle (no adjustment)'
            : adj > 0
              ? `Cycle adjustment: +${adj} day${adj === 1 ? '' : 's'}`
              : `Cycle adjustment: ${adj} day${adj === -1 ? '' : 's'}`,
        clear: 'Clear',
        copyResult: 'Copy Result',
        dueDateTitle: 'Estimated Due Date (EDD)',
        dueTodayBadge: 'Estimated Due Date is Today!',
        overdueBadge: (days: number) => `Past due date by ${days} day${days === 1 ? '' : 's'}`,
        gestationalAge: 'Current Gestational Age',
        weeksUnit: 'wks',
        daysUnit: 'days',
        formatWeekDay: (w: number, d: number) => `${w}w ${d}d`,
        pregnantDaysLabel: 'Days Pregnant',
        remainingDaysLabel: 'Days Remaining',
        overdueDaysLabel: 'Days Past Due Date',
        currentTrimesterLabel: 'Current Trimester',
        conceptionEstimate: 'Est. Conception Date',
        progressLabel: 'Pregnancy Progress',
        trimestersTitle: 'Three Trimesters Breakdown',
        checkupsTitle: 'Key Prenatal Checkup Timeline',
        checkupsSubtitle: 'Dates are estimated from your LMP and adjusted cycle length.',
        statusLabels: {
          completed: 'Passed',
          current: 'Current',
          upcoming: 'Upcoming',
        } as Record<TimelineStatus, string>,
        disclaimerTitle: 'Medical Disclaimer',
        disclaimerText:
          'For reference only — please consult your OB/GYN or healthcare provider for clinical diagnosis and exact due date confirmation (ultrasound dating may differ). All calculations run locally in your browser; no health data is collected or uploaded.',
        rulesTitle: 'Calculation Notes',
        rulesItems: [
          `Estimated Due Date uses the standard ${STANDARD_GESTATION_DAYS}-day (40-week) rule from the first day of your last menstrual period (LMP).`,
          `When average cycle length differs from ${DEFAULT_CYCLE_LENGTH} days, the due date and checkup timeline shift by (cycle length - ${DEFAULT_CYCLE_LENGTH}) days.`,
          'Trimester breakdown: 1st Trimester (Weeks 1–12), 2nd Trimester (Weeks 13–27), 3rd Trimester (Weeks 28–40).',
          'Checkup windows (NT, Down Syndrome Screening/NIPT, Anatomy Scan, OGTT, GBS/NST) follow common clinical schedules; follow your hospital’s specific appointments.',
        ],
        errors: {
          empty_lmp: 'Please enter or select the first day of your last menstrual period.',
          invalid_lmp: 'Invalid date format or nonexistent calendar date (expected YYYY-MM-DD).',
          lmp_in_future: 'Last menstrual period date cannot be in the future (later than today).',
          invalid_cycle: `Average menstrual cycle must be a whole number between ${MIN_CYCLE_LENGTH} and ${MAX_CYCLE_LENGTH} days.`,
        } as Record<DueDateErrorCode, string>,
        summaryHeader: 'Due Date Calculation Result',
        summaryLmp: 'Last Menstrual Period (LMP)',
        summaryCycle: 'Menstrual Cycle',
        summaryDueDate: 'Estimated Due Date',
        summaryConception: 'Estimated Conception',
        summaryGestation: 'Current Gestational Age',
        summaryPregnantDays: 'Days Pregnant',
        summaryRemaining: 'Days Remaining',
        summaryOverdue: 'Days Past Due Date',
        summaryTrimester: 'Current Trimester',
        summaryDisclaimer: 'Note: For reference only; please follow your doctor’s diagnosis.',
      }
    }

    if (language === 'ja-JP') {
      return {
        lmpLabel: '最終月経開始日（LMP）',
        lmpPlaceholder: 'YYYY-MM-DD（例: 2026-09-06）',
        setToday: '今日にする',
        cycleLabel: '平均月経周期（任意）',
        cycleUnit: '日',
        cycleRangeHint: `${MIN_CYCLE_LENGTH}〜${MAX_CYCLE_LENGTH} 日、標準 ${DEFAULT_CYCLE_LENGTH} 日`,
        resetCycle: '標準 28 日',
        cycleAdjLabel: (adj: number) =>
          adj === 0
            ? '標準 28 日周期（補正なし）'
            : adj > 0
              ? `周期補正：+${adj} 日`
              : `周期補正：${adj} 日`,
        clear: 'クリア',
        copyResult: '結果をコピー',
        dueDateTitle: '出産予定日（EDD）',
        dueTodayBadge: '今日が出産予定日です！',
        overdueBadge: (days: number) => `予定日を ${days} 日過ぎています`,
        gestationalAge: '現在の妊娠週数',
        weeksUnit: '週',
        daysUnit: '日',
        formatWeekDay: (w: number, d: number) => `${w} 週 ${d} 日`,
        pregnantDaysLabel: '妊娠経過日数',
        remainingDaysLabel: '予定日まで残り',
        overdueDaysLabel: '予定日超過日数',
        currentTrimesterLabel: '現在の妊娠期',
        conceptionEstimate: '推定受精日',
        progressLabel: '妊娠進行度',
        trimestersTitle: '妊娠初期・中期・後期の区分',
        checkupsTitle: '主な妊婦健診・検査スケジュール',
        checkupsSubtitle: '最終月経開始日と月経周期をもとに各検査の目安時期を算出しています。',
        statusLabels: {
          completed: '完了時期',
          current: '該当時期',
          upcoming: 'これから',
        } as Record<TimelineStatus, string>,
        disclaimerTitle: 'ご注意（免責事項）',
        disclaimerText:
          '本ツールの計算結果はあくまで目安です。正確な出産予定日や健診スケジュールは必ず産婦人科医の診断に従ってください。すべての計算はブラウザ内で完結し、健康データが外部に送信されることはありません。',
        rulesTitle: '計算ルールについて',
        rulesItems: [
          `最終月経開始日から ${STANDARD_GESTATION_DAYS} 日後（40 週 0 日）を基準に出産予定日を算出します。`,
          `平均月経周期が ${DEFAULT_CYCLE_LENGTH} 日と異なる場合、（周期 - ${DEFAULT_CYCLE_LENGTH}）日分だけ予定日と週数を補正します。`,
          '妊娠期の区分：妊娠初期（1〜12週）、妊娠中期（13〜27週）、妊娠後期（28〜40週）。',
          'NT 検査・出生前検査・精密エコー・糖負荷試験（OGTT）・GBS/NST などの時期は一般的な目安です。',
        ],
        errors: {
          empty_lmp: '最終月経開始日を入力または選択してください。',
          invalid_lmp: '日付の形式が不正か、存在しない日付です（YYYY-MM-DD 形式）。',
          lmp_in_future: '未来の日付は最終月経開始日として指定できません。',
          invalid_cycle: `平均月経周期は ${MIN_CYCLE_LENGTH}〜${MAX_CYCLE_LENGTH} 日の整数で入力してください。`,
        } as Record<DueDateErrorCode, string>,
        summaryHeader: '出産予定日 計算結果',
        summaryLmp: '最終月経開始日',
        summaryCycle: '平均月経周期',
        summaryDueDate: '出産予定日',
        summaryConception: '推定受精日',
        summaryGestation: '現在の妊娠週数',
        summaryPregnantDays: '妊娠経過日数',
        summaryRemaining: '予定日まで残り',
        summaryOverdue: '予定日超過日数',
        summaryTrimester: '現在の妊娠期',
        summaryDisclaimer: '※あくまで参考値です。医師の診断を優先してください。',
      }
    }

    return {
      lmpLabel: '末次月经第一天',
      lmpPlaceholder: 'YYYY-MM-DD（如 2026-09-06）',
      setToday: '设为今天',
      cycleLabel: '平均月经周期（可选）',
      cycleUnit: '天',
      cycleRangeHint: `${MIN_CYCLE_LENGTH}–${MAX_CYCLE_LENGTH} 天，默认 ${DEFAULT_CYCLE_LENGTH} 天`,
      resetCycle: '恢复 28 天',
      cycleAdjLabel: (adj: number) =>
        adj === 0
          ? '标准 28 天周期（无偏移调整）'
          : adj > 0
            ? `周期偏长调整：+${adj} 天`
            : `周期偏短调整：${adj} 天`,
      clear: '清空',
      copyResult: '复制结果',
      dueDateTitle: '预计预产期',
      dueTodayBadge: '今天就是预计预产期！',
      overdueBadge: (days: number) => `已超过预产期 ${days} 天，请及时咨询医生`,
      gestationalAge: '当前孕周',
      weeksUnit: '周',
      daysUnit: '天',
      formatWeekDay: (w: number, d: number) => `${w} 周 ${d} 天`,
      pregnantDaysLabel: '已怀孕天数',
      remainingDaysLabel: '距预产期剩余',
      overdueDaysLabel: '已超预产期',
      currentTrimesterLabel: '当前孕期阶段',
      conceptionEstimate: '估算受孕日',
      progressLabel: '孕期总进度',
      trimestersTitle: '孕早期 / 孕中期 / 孕晚期阶段划分',
      checkupsTitle: '关键产检时间点参考',
      checkupsSubtitle: '根据末次月经与周期调整推算各重要产检的建议孕周与公历日期区间。',
      statusLabels: {
        completed: '已过窗口',
        current: '当前建议',
        upcoming: '即将到来',
      } as Record<TimelineStatus, string>,
      disclaimerTitle: '重要提示',
      disclaimerText:
        '本计算结果仅供参考，以医生诊断为准（B 超核对孕周可能与末次月经推算存在差异）。所有计算均在浏览器本地完成，不会收集或上传任何健康数据。',
      rulesTitle: '计算规则说明',
      rulesItems: [
        `预产期按标准 ${STANDARD_GESTATION_DAYS} 天（40 周）规则，从末次月经第一天起推算。`,
        `若平均月经周期不是 ${DEFAULT_CYCLE_LENGTH} 天，预产期与等效孕周会按「周期 - ${DEFAULT_CYCLE_LENGTH}」天的差值自动调整。`,
        '阶段划分：孕早期（孕 1–12 周）、孕中期（孕 13–27 周）、孕晚期（孕 28–40 周）。',
        'NT、唐筛/无创 DNA、大排畸、糖耐量（OGTT）、小排畸及 GBS/胎心监护等时间点为常见临床参考窗口，具体以就诊医院安排为准。',
      ],
      errors: {
        empty_lmp: '请输入或选择末次月经第一天以开始计算。',
        invalid_lmp: '日期格式非法或该日期不存在（请使用 YYYY-MM-DD 格式，如 2026-09-06）。',
        lmp_in_future: '末次月经日期不能是未来日期（晚于今天）。',
        invalid_cycle: `平均月经周期需为 ${MIN_CYCLE_LENGTH}–${MAX_CYCLE_LENGTH} 天之间的整数。`,
      } as Record<DueDateErrorCode, string>,
      summaryHeader: '预产期计算结果',
      summaryLmp: '末次月经第一天',
      summaryCycle: '平均月经周期',
      summaryDueDate: '预计预产期',
      summaryConception: '估算受孕日',
      summaryGestation: '当前孕周',
      summaryPregnantDays: '已怀孕天数',
      summaryRemaining: '距预产期剩余',
      summaryOverdue: '已超预产期',
      summaryTrimester: '当前阶段',
      summaryDisclaimer: '提示：仅供参考，以医生诊断为准。',
    }
  }, [language])

  const result = useMemo(
    () => calculateDueDate(lmpInput, parsedCycle, todayISO),
    [lmpInput, parsedCycle, todayISO]
  )

  const lmpPickerValue = useMemo(() => parseFlexibleDate(lmpInput)?.iso ?? '', [lmpInput])

  const sliderCycleValue = useMemo(() => {
    if (!Number.isFinite(parsedCycle)) return DEFAULT_CYCLE_LENGTH
    return Math.min(MAX_CYCLE_LENGTH, Math.max(MIN_CYCLE_LENGTH, Math.round(parsedCycle)))
  }, [parsedCycle])

  const copyText = useMemo(() => {
    if (!result.ok) return ''
    const dueWd = getWeekdayLabel(result.dueDate.dayOfWeek, language)
    const activeTrimester = result.trimesters.find(t => t.number === result.currentTrimester)
    const lines = [
      ui.summaryHeader,
      `${ui.summaryLmp}: ${result.lmp.iso}`,
      `${ui.summaryCycle}: ${result.cycleLength} ${ui.cycleUnit}`,
      `${ui.summaryDueDate}: ${result.dueDate.iso} (${dueWd})`,
      `${ui.summaryConception}: ${result.conceptionDate.iso}`,
      `${ui.summaryGestation}: ${ui.formatWeekDay(result.pregnantWeeks, result.pregnantExtraDays)}`,
      `${ui.summaryPregnantDays}: ${result.pregnantDays} ${ui.daysUnit}`,
      result.isOverdue
        ? `${ui.summaryOverdue}: ${result.overdueDays} ${ui.daysUnit}`
        : `${ui.summaryRemaining}: ${result.remainingDays} ${ui.daysUnit}`,
      `${ui.summaryTrimester}: ${activeTrimester ? activeTrimester.names[language] : ''}`,
      ui.summaryDisclaimer,
    ]
    return lines.join('\n')
  }, [result, language, ui])

  const handleClear = () => {
    setLmpInput('')
    setCycleInput(String(DEFAULT_CYCLE_LENGTH))
  }

  const getStatusBadgeClasses = (status: TimelineStatus) => {
    if (status === 'current') {
      return 'bg-brand-100 text-brand-700 dark:bg-brand-900/50 dark:text-brand-300 border border-brand-200 dark:border-brand-700/60'
    }
    if (status === 'completed') {
      return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/50'
    }
    return 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400 border border-gray-200/80 dark:border-gray-700/60'
  }

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/50 px-3 py-1.5 rounded-lg">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            <span>
              {language === 'en-US'
                ? 'For reference only. Please consult your doctor.'
                : language === 'ja-JP'
                  ? '参考目安です。医師の診断を優先してください。'
                  : '仅供参考，以医生诊断为准（纯本地计算，不上传数据）'}
            </span>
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
              className="btn-ghost btn-sm inline-flex items-center gap-1.5 text-gray-600 dark:text-gray-300"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{ui.clear}</span>
            </button>
          </div>
        </div>

        {/* Input Card */}
        <div className="card p-5 sm:p-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* LMP Date Input */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="due-lmp-text" className="label text-xs flex items-center gap-1.5 mb-0">
                  <Calendar className="w-3.5 h-3.5 text-brand-500" />
                  <span>{ui.lmpLabel}</span>
                </label>
                <button
                  type="button"
                  onClick={() => setLmpInput(todayISO)}
                  className="text-xs font-medium text-brand-600 dark:text-brand-400 hover:underline"
                >
                  {ui.setToday}
                </button>
              </div>
              <div className="flex items-center gap-2">
                <input
                  id="due-lmp-text"
                  type="text"
                  inputMode="numeric"
                  value={lmpInput}
                  onChange={e => setLmpInput(e.target.value)}
                  placeholder={ui.lmpPlaceholder}
                  className="input-field font-mono text-sm flex-1"
                />
                <input
                  aria-label={ui.lmpLabel}
                  type="date"
                  value={lmpPickerValue}
                  max={todayISO}
                  onChange={e => setLmpInput(e.target.value)}
                  className="input-field font-mono text-sm w-40 shrink-0"
                />
              </div>
            </div>

            {/* Menstrual Cycle Length Input */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="due-cycle-input" className="label text-xs flex items-center gap-1.5 mb-0">
                  <HeartPulse className="w-3.5 h-3.5 text-brand-500" />
                  <span>{ui.cycleLabel}</span>
                </label>
                <button
                  type="button"
                  onClick={() => setCycleInput(String(DEFAULT_CYCLE_LENGTH))}
                  className="text-xs font-medium text-brand-600 dark:text-brand-400 hover:underline inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{ui.resetCycle}</span>
                </button>
              </div>

              <div className="flex items-center gap-3">
                <input
                  aria-label={ui.cycleLabel}
                  type="range"
                  min={MIN_CYCLE_LENGTH}
                  max={MAX_CYCLE_LENGTH}
                  step={1}
                  value={sliderCycleValue}
                  onChange={e => setCycleInput(e.target.value)}
                  className="flex-1 accent-brand-500 cursor-pointer"
                />
                <div className="flex items-center gap-1.5 shrink-0">
                  <input
                    id="due-cycle-input"
                    type="number"
                    min={MIN_CYCLE_LENGTH}
                    max={MAX_CYCLE_LENGTH}
                    step={1}
                    value={cycleInput}
                    onChange={e => setCycleInput(e.target.value)}
                    className="input-field font-mono text-sm w-20 text-center"
                  />
                  <span className="text-xs text-gray-500 dark:text-gray-400">{ui.cycleUnit}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-gray-400">
                <span>{ui.cycleRangeHint}</span>
                {result.ok && (
                  <span className="font-mono text-brand-600 dark:text-brand-400">
                    {ui.cycleAdjLabel(result.cycleAdjustment)}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Error Display */}
        {'error' in result && (
          <div
            role="alert"
            className="card p-4 border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 flex items-start gap-2.5 text-sm text-red-700 dark:text-red-300"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{ui.errors[result.error]}</span>
          </div>
        )}

        {/* Result Display */}
        {result.ok && (
          <>
            {/* Hero Due Date Card */}
            <div className="card p-6 bg-gradient-to-br from-rose-50/70 via-white to-brand-50/40 dark:from-rose-950/20 dark:via-gray-900 dark:to-gray-900 border-rose-200/70 dark:border-rose-900/40">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span className="text-xs font-semibold uppercase tracking-wide text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                  <Baby className="w-4 h-4" />
                  {ui.dueDateTitle}
                </span>
                <span className="text-xs font-mono px-2.5 py-0.5 rounded-md bg-white/80 dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200/70 dark:border-gray-700">
                  {getWeekdayLabel(result.dueDate.dayOfWeek, language)}
                </span>
              </div>

              <div className="flex flex-wrap items-baseline justify-between gap-4">
                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="text-4xl sm:text-5xl font-bold font-mono text-gray-900 dark:text-white tracking-tight">
                    {result.dueDate.iso}
                  </span>
                  <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                    {ui.conceptionEstimate}:{' '}
                    <span className="font-mono text-gray-700 dark:text-gray-200">
                      {result.conceptionDate.iso}
                    </span>
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {result.isDueToday && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                      <Sparkles className="w-3.5 h-3.5" />
                      {ui.dueTodayBadge}
                    </span>
                  )}
                  {result.isOverdue && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                      <AlertCircle className="w-3.5 h-3.5" />
                      {ui.overdueBadge(result.overdueDays)}
                    </span>
                  )}
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mt-5 flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-300">
                  <span>{ui.progressLabel}</span>
                  <span className="font-mono font-semibold text-rose-600 dark:text-rose-400">
                    {result.progressPercent}% ({Math.min(result.pregnantDays, STANDARD_GESTATION_DAYS)} / {STANDARD_GESTATION_DAYS} {ui.daysUnit})
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-gray-200/80 dark:bg-gray-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-rose-400 via-pink-500 to-brand-500 transition-all duration-300"
                    style={{ width: `${result.progressPercent}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Core Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="card p-4 flex flex-col gap-1">
                <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                  <CalendarCheck className="w-3.5 h-3.5 text-brand-500" />
                  {ui.gestationalAge}
                </span>
                <span className="text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  {result.pregnantWeeks}
                  <span className="text-sm font-normal text-gray-500 dark:text-gray-400 mx-1">
                    {ui.weeksUnit}
                  </span>
                  {result.pregnantExtraDays}
                  <span className="text-sm font-normal text-gray-500 dark:text-gray-400 ml-1">
                    {ui.daysUnit}
                  </span>
                </span>
                <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                  {result.lmp.iso} → {result.today.iso}
                </span>
              </div>

              <div className="card p-4 flex flex-col gap-1">
                <span className="text-xs text-gray-500 dark:text-gray-400">{ui.pregnantDaysLabel}</span>
                <span className="text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  {result.pregnantDays}
                </span>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  / {STANDARD_GESTATION_DAYS} {ui.daysUnit}
                </span>
              </div>

              <div className="card p-4 flex flex-col gap-1">
                <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-rose-500" />
                  {result.isOverdue ? ui.overdueDaysLabel : ui.remainingDaysLabel}
                </span>
                <span
                  className={`text-2xl font-bold font-mono ${
                    result.isOverdue
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {result.isOverdue ? result.overdueDays : result.remainingDays}
                </span>
                <span className="text-xs text-gray-500 dark:text-gray-400">{ui.daysUnit}</span>
              </div>

              <div className="card p-4 flex flex-col gap-1">
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.currentTrimesterLabel}
                </span>
                <span className="text-lg font-bold text-gray-900 dark:text-gray-100 leading-snug">
                  {result.trimesters[result.currentTrimester - 1].names[language]}
                </span>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {result.trimesters[result.currentTrimester - 1].weekRangeLabels[language]}
                </span>
              </div>
            </div>

            {/* Trimesters Section */}
            <div className="card p-5 flex flex-col gap-4">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-brand-500" />
                <span>{ui.trimestersTitle}</span>
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {result.trimesters.map(trimester => {
                  const isCurrent = trimester.number === result.currentTrimester && !result.isOverdue
                  return (
                    <div
                      key={trimester.number}
                      className={`rounded-xl p-4 border transition-colors flex flex-col gap-2 ${
                        isCurrent
                          ? 'border-brand-400 dark:border-brand-600 bg-brand-50/50 dark:bg-brand-950/25 shadow-sm'
                          : 'border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                          {trimester.names[language]}
                        </span>
                        <span
                          className={`text-[11px] font-medium px-2 py-0.5 rounded-full shrink-0 ${getStatusBadgeClasses(
                            trimester.status
                          )}`}
                        >
                          {ui.statusLabels[trimester.status]}
                        </span>
                      </div>
                      <span className="text-xs text-gray-600 dark:text-gray-300">
                        {trimester.weekRangeLabels[language]}
                      </span>
                      <span className="text-xs font-mono text-gray-500 dark:text-gray-400 pt-1 border-t border-gray-200/70 dark:border-gray-800">
                        {trimester.startDate.iso} ~ {trimester.endDate.iso}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Key Prenatal Checkups Timeline */}
            <div className="card p-5 flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                  <Stethoscope className="w-4 h-4 text-brand-500" />
                  <span>{ui.checkupsTitle}</span>
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">{ui.checkupsSubtitle}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {result.milestones.map(item => (
                  <div
                    key={item.id}
                    className={`rounded-xl p-4 border flex flex-col gap-2 transition-colors ${
                      item.status === 'current'
                        ? 'border-brand-400 dark:border-brand-600 bg-brand-50/40 dark:bg-brand-950/20'
                        : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {item.status === 'completed' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                        ) : (
                          <span
                            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                              item.status === 'current'
                                ? 'bg-brand-500 ring-4 ring-brand-500/20'
                                : 'bg-gray-300 dark:bg-gray-600'
                            }`}
                          />
                        )}
                        <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">
                          {item.title[language]}
                        </h3>
                      </div>
                      <span
                        className={`text-[11px] font-medium px-2 py-0.5 rounded-full shrink-0 ${getStatusBadgeClasses(
                          item.status
                        )}`}
                      >
                        {ui.statusLabels[item.status]}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-brand-600 dark:text-brand-400">
                        {item.weekLabel[language]}
                      </span>
                      <span className="font-mono text-gray-500 dark:text-gray-400">
                        {item.startDate.iso} ~ {item.endDate.iso}
                      </span>
                    </div>

                    <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                      {item.description[language]}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* Medical Disclaimer & Calculation Notes */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="card p-4 border-amber-200/80 dark:border-amber-900/50 bg-amber-50/50 dark:bg-amber-950/20 text-xs text-amber-800 dark:text-amber-300 flex flex-col gap-1.5">
            <div className="font-semibold flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              <span>{ui.disclaimerTitle}</span>
            </div>
            <p className="leading-relaxed">{ui.disclaimerText}</p>
          </div>

          <div className="card p-4 bg-gray-50/70 dark:bg-gray-900/50 text-xs text-gray-600 dark:text-gray-400 flex flex-col gap-1.5">
            <div className="font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-brand-500" />
              <span>{ui.rulesTitle}</span>
            </div>
            <ul className="list-disc pl-5 space-y-1">
              {ui.rulesItems.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
