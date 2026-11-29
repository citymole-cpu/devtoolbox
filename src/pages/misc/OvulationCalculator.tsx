import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  DEFAULT_CYCLE_LENGTH,
  FERTILE_DAYS_AFTER_OVULATION,
  FERTILE_DAYS_BEFORE_OVULATION,
  LUTEAL_PHASE_DAYS,
  MAX_CYCLE_LENGTH,
  MIN_CYCLE_LENGTH,
  TYPICAL_MAX_CYCLE_LENGTH,
  TYPICAL_MIN_CYCLE_LENGTH,
  calculateOvulation,
  getTodayISO,
  getWeekdayLabel,
  parseFlexibleDate,
  type CyclePhaseId,
  type OvulationErrorCode,
} from '../../lib/ovulationCalculator'
import { fromUtcMs, parseISODate } from '../../lib/dateCalculator'
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  CalendarCheck,
  CalendarHeart,
  Clock,
  HeartPulse,
  Info,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react'

const MS_PER_DAY = 86_400_000

function getDefaultLmpISO(todayISO: string): string {
  const today = parseISODate(todayISO)
  if (!today) return todayISO
  // Default to 10 days ago so users immediately see an illustrative active cycle
  return fromUtcMs(today.utcMs - 10 * MS_PER_DAY).iso
}

export default function OvulationCalculator() {
  const { language } = useI18n()

  const todayISO = useMemo(() => getTodayISO(), [])
  const defaultLmpISO = useMemo(() => getDefaultLmpISO(todayISO), [todayISO])

  const [lmpInput, setLmpInput] = useState<string>(defaultLmpISO)
  const [cycleInput, setCycleInput] = useState<string>(String(DEFAULT_CYCLE_LENGTH))
  const [irregularCycle, setIrregularCycle] = useState<boolean>(false)

  const parsedCycle = useMemo(() => {
    const trimmed = cycleInput.trim()
    if (!trimmed) return DEFAULT_CYCLE_LENGTH
    return Number(trimmed)
  }, [cycleInput])

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        topDisclaimer:
          'For reference only, not a substitute for medical diagnosis · 100% local calculation, no health data uploaded',
        lmpLabel: 'First Day of Last Menstrual Period (LMP)',
        lmpPlaceholder: 'YYYY-MM-DD (e.g. 2026-11-19)',
        setToday: 'Set to Today',
        cycleLabel: 'Average Menstrual Cycle',
        cycleUnit: 'days',
        cycleRangeHint: `${MIN_CYCLE_LENGTH}–${MAX_CYCLE_LENGTH} days, default ${DEFAULT_CYCLE_LENGTH}`,
        resetCycle: 'Default 28d',
        irregularToggle: 'My cycles are irregular',
        irregularWarningTitle: 'Irregular / Atypical Cycle Notice (For Reference Only)',
        irregularWarningText: `Calendar-based estimation assumes a regular cycle (typically ${TYPICAL_MIN_CYCLE_LENGTH}–${TYPICAL_MAX_CYCLE_LENGTH} days). If your cycle fluctuates or is shorter/longer than usual, ovulation timing may vary significantly — consider combining with LH ovulation test strips, basal body temperature (BBT), or clinical ultrasound monitoring.`,
        projectedNote: (cycles: number) =>
          `Your entered LMP is ${cycles} cycle${cycles === 1 ? '' : 's'} ago; the timeline below is projected forward to the current cycle.`,
        clear: 'Clear',
        copyResult: 'Copy Result',
        ovulationTitle: 'Estimated Ovulation Day',
        ovulationTodayBadge: 'Estimated Ovulation Day is Today!',
        fertileNowBadge: 'Currently in Fertile Window',
        fertileWindowLabel: 'Fertile Window',
        fertileWindowDays: '7 days total',
        nextPeriodLabel: 'Next Expected Period',
        currentPhaseLabel: 'Current Cycle Phase',
        daysUntilOvulationLabel: 'Days Until Next Ovulation',
        ovulationTodayValue: 'Today',
        daysUnit: 'days',
        dayOfCycleText: (day: number, total: number) => `Cycle Day ${day} / ${total}`,
        cycleProgressLabel: 'Current Cycle Progress',
        inDaysText: (days: number) => (days === 0 ? 'Today' : `In ${days} day${days === 1 ? '' : 's'}`),
        phasesTitle: 'Current Cycle Phase Breakdown',
        currentBadge: 'Current',
        shortCycleOverlapNote: 'Transitions directly into fertile window in short cycles',
        dayRangeLabel: (start: number, end: number) =>
          start === end ? `Day ${start}` : `Days ${start}–${end}`,
        forecastTitle: 'Next 3 Cycles Forecast',
        forecastSubtitle: 'Projected period start, fertile window, ovulation day, and next period for the upcoming 3 cycles.',
        colCycle: 'Cycle',
        colPeriodStart: 'Period Start',
        colFertileWindow: 'Fertile Window',
        colOvulation: 'Ovulation Day',
        colNextPeriod: 'Next Period',
        cycleRowLabel: (n: number, isCurrent: boolean) =>
          isCurrent ? `Cycle ${n} (Current)` : `Cycle ${n}`,
        disclaimerTitle: 'Medical Disclaimer & Privacy',
        disclaimerText:
          'For reference only and cannot replace medical diagnosis or clinical advice. Do not rely on calendar estimation alone as a contraceptive method. All calculations run strictly locally in your browser — no personal or health data is collected or uploaded.',
        rulesTitle: 'Calculation Rules',
        rulesItems: [
          `Ovulation day is estimated as ${LUTEAL_PHASE_DAYS} days before the next expected period (LMP + cycle length − ${LUTEAL_PHASE_DAYS} days).`,
          `Fertile window spans from ${FERTILE_DAYS_BEFORE_OVULATION} days before ovulation to ${FERTILE_DAYS_AFTER_OVULATION} day after ovulation (7 days total).`,
          'Cycle phases: Menstrual (Days 1–5), Follicular (post-period to pre-fertile), Fertile Window, and Luteal (post-fertile to next period).',
          'For irregular cycles, pair this estimate with LH test strips, basal body temperature, or medical guidance.',
        ],
        errors: {
          empty_lmp: 'Please enter or select the first day of your last menstrual period.',
          invalid_lmp: 'Invalid date format or nonexistent calendar date (expected YYYY-MM-DD).',
          lmp_in_future: 'Last menstrual period date cannot be in the future (later than today).',
          invalid_cycle: `Average menstrual cycle must be a whole number between ${MIN_CYCLE_LENGTH} and ${MAX_CYCLE_LENGTH} days.`,
        } as Record<OvulationErrorCode, string>,
        summaryHeader: 'Ovulation Calculation Result',
        summaryLmp: 'Last Menstrual Period (LMP)',
        summaryCycle: 'Average Cycle Length',
        summaryOvulation: 'Estimated Ovulation Day',
        summaryFertile: 'Fertile Window',
        summaryNextPeriod: 'Next Expected Period',
        summaryPhase: 'Current Phase',
        summaryDaysToOvulation: 'Days Until Next Ovulation',
        summaryForecast: '3-Cycle Forecast',
        summaryDisclaimer: 'Note: For reference only; cannot replace medical diagnosis.',
      }
    }

    if (language === 'ja-JP') {
      return {
        topDisclaimer:
          '参考目安であり医学的診断の代替ではありません · 完全ローカル計算・健康データは送信されません',
        lmpLabel: '最終月経開始日（LMP）',
        lmpPlaceholder: 'YYYY-MM-DD（例: 2026-11-19）',
        setToday: '今日にする',
        cycleLabel: '平均月経周期',
        cycleUnit: '日',
        cycleRangeHint: `${MIN_CYCLE_LENGTH}〜${MAX_CYCLE_LENGTH} 日、標準 ${DEFAULT_CYCLE_LENGTH} 日`,
        resetCycle: '標準 28 日',
        irregularToggle: '月経周期が不規則である',
        irregularWarningTitle: '周期が不規則・標準外の場合のご注意（参考目安）',
        irregularWarningText: `カレンダー法による推定は規則的な周期（一般的には ${TYPICAL_MIN_CYCLE_LENGTH}〜${TYPICAL_MAX_CYCLE_LENGTH} 日）を前提としています。周期にばらつきがある場合や短すぎる・長すぎる場合は排卵日が大きく前後する可能性があるため、排卵検査薬・基礎体温・医療機関での確認を併用してください。`,
        projectedNote: (cycles: number) =>
          `入力された最終月経開始日は ${cycles} 周期前のため、現在の周期へ自動換算して表示しています。`,
        clear: 'クリア',
        copyResult: '結果をコピー',
        ovulationTitle: '推定排卵日',
        ovulationTodayBadge: '今日が推定排卵日です',
        fertileNowBadge: '現在は妊娠しやすい時期です',
        fertileWindowLabel: '妊娠しやすい時期（易孕期）',
        fertileWindowDays: '計 7 日間',
        nextPeriodLabel: '次回月経予定日',
        currentPhaseLabel: '現在の周期フェーズ',
        daysUntilOvulationLabel: '次回排卵日まで',
        ovulationTodayValue: '今日',
        daysUnit: '日',
        dayOfCycleText: (day: number, total: number) => `周期 ${day} 日目 / ${total} 日`,
        cycleProgressLabel: '現在の周期進行度',
        inDaysText: (days: number) => (days === 0 ? '今日' : `あと ${days} 日`),
        phasesTitle: '現在周期の4フェーズ区分',
        currentBadge: '現在',
        shortCycleOverlapNote: '短い周期では月経期から直接、妊娠しやすい時期へ移行します',
        dayRangeLabel: (start: number, end: number) =>
          start === end ? `${start} 日目` : `${start}〜${end} 日目`,
        forecastTitle: '今後 3 周期の排卵日・妊娠しやすい時期予測',
        forecastSubtitle: '現在を含む今後 3 周期の月経開始日・妊娠しやすい時期・排卵日・次回月経予定日の一覧です。',
        colCycle: '周期',
        colPeriodStart: '月経開始日',
        colFertileWindow: '妊娠しやすい時期',
        colOvulation: '推定排卵日',
        colNextPeriod: '次回月経予定日',
        cycleRowLabel: (n: number, isCurrent: boolean) =>
          isCurrent ? `第 ${n} 周期（現在）` : `第 ${n} 周期`,
        disclaimerTitle: '免責事項とプライバシー',
        disclaimerText:
          '本ツールの結果はあくまで参考目安であり、医学的診断や医師の指導に代わるものではありません。避妊目的での単独使用は避けてください。すべての計算はブラウザ内で完結し、健康データが外部に収集・送信されることはありません。',
        rulesTitle: '計算ルールについて',
        rulesItems: [
          `推定排卵日は次回月経予定日の ${LUTEAL_PHASE_DAYS} 日前（最終月経開始日 + 周期 − ${LUTEAL_PHASE_DAYS} 日）として算出します。`,
          `妊娠しやすい時期は排卵日の ${FERTILE_DAYS_BEFORE_OVULATION} 日前から ${FERTILE_DAYS_AFTER_OVULATION} 日後までの計 7 日間です。`,
          '周期フェーズは月経期（1〜5日目）、卵胞期、妊娠しやすい時期、黄体期の4区分で表示します。',
          '周期が不規則な場合は排卵検査薬や基礎体温の記録と併用してください。',
        ],
        errors: {
          empty_lmp: '最終月経開始日を入力または選択してください。',
          invalid_lmp: '日付の形式が不正か、存在しない日付です（YYYY-MM-DD 形式）。',
          lmp_in_future: '未来の日付は最終月経開始日として指定できません。',
          invalid_cycle: `平均月経周期は ${MIN_CYCLE_LENGTH}〜${MAX_CYCLE_LENGTH} 日の整数で入力してください。`,
        } as Record<OvulationErrorCode, string>,
        summaryHeader: '排卵日計算結果',
        summaryLmp: '最終月経開始日',
        summaryCycle: '平均月経周期',
        summaryOvulation: '推定排卵日',
        summaryFertile: '妊娠しやすい時期',
        summaryNextPeriod: '次回月経予定日',
        summaryPhase: '現在のフェーズ',
        summaryDaysToOvulation: '次回排卵日まで',
        summaryForecast: '今後3周期の予測',
        summaryDisclaimer: '※参考目安であり、医学的診断の代替ではありません。',
      }
    }

    return {
      topDisclaimer: '仅供参考，不能替代医学诊断 · 纯本地计算，不上传任何健康数据',
      lmpLabel: '末次月经第一天',
      lmpPlaceholder: 'YYYY-MM-DD（如 2026-11-19）',
      setToday: '设为今天',
      cycleLabel: '平均月经周期',
      cycleUnit: '天',
      cycleRangeHint: `${MIN_CYCLE_LENGTH}–${MAX_CYCLE_LENGTH} 天，默认 ${DEFAULT_CYCLE_LENGTH} 天`,
      resetCycle: '恢复 28 天',
      irregularToggle: '我的周期不太规律',
      irregularWarningTitle: '周期不规律 / 偏离常规范围提示（仅供参考）',
      irregularWarningText: `日历推算法默认周期相对规律（常见为 ${TYPICAL_MIN_CYCLE_LENGTH}–${TYPICAL_MAX_CYCLE_LENGTH} 天）。若您的月经周期波动较大，或偏短/偏长，实际排卵日可能提前或推迟，建议结合排卵试纸（LH）、基础体温或医院 B 超监测判断。`,
      projectedNote: (cycles: number) =>
        `您输入的末次月经已过去 ${cycles} 个周期，下方已按平均周期自动顺延至当前周期。`,
      clear: '清空',
      copyResult: '复制结果',
      ovulationTitle: '预计排卵日',
      ovulationTodayBadge: '今天就是预计排卵日！',
      fertileNowBadge: '当前正处于易孕期',
      fertileWindowLabel: '易孕期（排卵期）',
      fertileWindowDays: '共 7 天',
      nextPeriodLabel: '预计下次月经',
      currentPhaseLabel: '当前所处阶段',
      daysUntilOvulationLabel: '距下次排卵',
      ovulationTodayValue: '今天',
      daysUnit: '天',
      dayOfCycleText: (day: number, total: number) => `本周期第 ${day} / ${total} 天`,
      cycleProgressLabel: '本周期进度',
      inDaysText: (days: number) => (days === 0 ? '就是今天' : `还有 ${days} 天`),
      phasesTitle: '当前周期四阶段划分',
      currentBadge: '当前阶段',
      shortCycleOverlapNote: '短周期下月经期后直接进入易孕期',
      dayRangeLabel: (start: number, end: number) =>
        start === end ? `第 ${start} 天` : `第 ${start}–${end} 天`,
      forecastTitle: '未来 3 个周期排卵日与易孕期预测',
      forecastSubtitle: '按当前末次月经与平均周期顺延，列出未来 3 个周期的关键备孕日期。',
      colCycle: '周期',
      colPeriodStart: '预计月经日',
      colFertileWindow: '易孕期区间',
      colOvulation: '预计排卵日',
      colNextPeriod: '下次月经日',
      cycleRowLabel: (n: number, isCurrent: boolean) =>
        isCurrent ? `第 ${n} 周期（当前）` : `第 ${n} 周期`,
      disclaimerTitle: '医学免责声明与隐私说明',
      disclaimerText:
        '本计算结果仅供参考，不能替代医学诊断或专业医嘱，亦不可单独作为避孕依据。所有计算均在您的浏览器本地完成，不会收集或上传任何健康数据。',
      rulesTitle: '计算规则说明',
      rulesItems: [
        `排卵日按「下次月经前 ${LUTEAL_PHASE_DAYS} 天」推算，即末次月经第一天 + 周期天数 − ${LUTEAL_PHASE_DAYS} 天。`,
        `易孕期为排卵日前 ${FERTILE_DAYS_BEFORE_OVULATION} 天至排卵日后 ${FERTILE_DAYS_AFTER_OVULATION} 天（含排卵日共 7 天）。`,
        '周期阶段依次划分为：月经期（默认第 1–5 天）、卵泡期、易孕期、黄体期。',
        '若周期不规律，建议配合排卵试纸、基础体温记录或咨询妇产科医生。',
      ],
      errors: {
        empty_lmp: '请输入或选择末次月经第一天以开始计算。',
        invalid_lmp: '日期格式非法或该日期不存在（请使用 YYYY-MM-DD 格式，如 2026-11-19）。',
        lmp_in_future: '末次月经日期不能是未来日期（晚于今天）。',
        invalid_cycle: `平均月经周期需为 ${MIN_CYCLE_LENGTH}–${MAX_CYCLE_LENGTH} 天之间的整数。`,
      } as Record<OvulationErrorCode, string>,
      summaryHeader: '排卵期计算结果',
      summaryLmp: '末次月经第一天',
      summaryCycle: '平均月经周期',
      summaryOvulation: '预计排卵日',
      summaryFertile: '易孕期',
      summaryNextPeriod: '预计下次月经',
      summaryPhase: '当前所处阶段',
      summaryDaysToOvulation: '距下次排卵天数',
      summaryForecast: '未来 3 个周期预测',
      summaryDisclaimer: '提示：仅供参考，不能替代医学诊断。',
    }
  }, [language])

  const result = useMemo(
    () => calculateOvulation(lmpInput, parsedCycle, todayISO),
    [lmpInput, parsedCycle, todayISO]
  )

  const lmpPickerValue = useMemo(() => parseFlexibleDate(lmpInput)?.iso ?? '', [lmpInput])

  const sliderCycleValue = useMemo(() => {
    if (!Number.isFinite(parsedCycle)) return DEFAULT_CYCLE_LENGTH
    return Math.min(MAX_CYCLE_LENGTH, Math.max(MIN_CYCLE_LENGTH, Math.round(parsedCycle)))
  }, [parsedCycle])

  const copyText = useMemo(() => {
    if (!result.ok) return ''
    const ovWd = getWeekdayLabel(result.ovulationDate.dayOfWeek, language)
    const nextPeriodWd = getWeekdayLabel(result.nextPeriodDate.dayOfWeek, language)
    const activePhase = result.phases.find(p => p.id === result.currentPhase)
    const forecastLines = result.forecast.map(
      c =>
        `  - ${ui.cycleRowLabel(c.cycleNumber, c.isCurrentCycle)}: ${ui.colOvulation} ${c.ovulationDate.iso} | ${ui.colFertileWindow} ${c.fertileStartDate.iso} ~ ${c.fertileEndDate.iso} | ${ui.colNextPeriod} ${c.nextPeriodDate.iso}`
    )
    return [
      ui.summaryHeader,
      `${ui.summaryLmp}: ${result.lmp.iso}`,
      `${ui.summaryCycle}: ${result.cycleLength} ${ui.cycleUnit}`,
      `${ui.summaryOvulation}: ${result.ovulationDate.iso} (${ovWd})`,
      `${ui.summaryFertile}: ${result.fertileStartDate.iso} ~ ${result.fertileEndDate.iso}`,
      `${ui.summaryNextPeriod}: ${result.nextPeriodDate.iso} (${nextPeriodWd})`,
      `${ui.summaryPhase}: ${activePhase ? activePhase.names[language] : ''}`,
      `${ui.summaryDaysToOvulation}: ${result.daysUntilNextOvulation} ${ui.daysUnit} (${result.nextOvulationDate.iso})`,
      `${ui.summaryForecast}:`,
      ...forecastLines,
      ui.summaryDisclaimer,
    ].join('\n')
  }, [result, language, ui])

  const handleClear = () => {
    setLmpInput('')
    setCycleInput(String(DEFAULT_CYCLE_LENGTH))
    setIrregularCycle(false)
  }

  const getPhaseAccentClasses = (phaseId: CyclePhaseId, isCurrent: boolean) => {
    if (!isCurrent) {
      return 'border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40'
    }
    switch (phaseId) {
      case 'menstrual':
        return 'border-rose-400 dark:border-rose-600 bg-rose-50/60 dark:bg-rose-950/30 shadow-sm'
      case 'follicular':
        return 'border-sky-400 dark:border-sky-600 bg-sky-50/60 dark:bg-sky-950/30 shadow-sm'
      case 'fertile':
        return 'border-emerald-400 dark:border-emerald-600 bg-emerald-50/60 dark:bg-emerald-950/30 shadow-sm'
      case 'luteal':
        return 'border-amber-400 dark:border-amber-600 bg-amber-50/60 dark:bg-amber-950/30 shadow-sm'
    }
  }

  const getPhaseDotClasses = (phaseId: CyclePhaseId) => {
    switch (phaseId) {
      case 'menstrual':
        return 'bg-rose-500'
      case 'follicular':
        return 'bg-sky-500'
      case 'fertile':
        return 'bg-emerald-500'
      case 'luteal':
        return 'bg-amber-500'
    }
  }

  const showIrregularNotice = irregularCycle || (result.ok && result.isCycleLengthAtypical)

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Top Action & Disclaimer Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/50 px-3 py-1.5 rounded-lg">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            <span>{ui.topDisclaimer}</span>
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
        <div className="card p-5 sm:p-6 flex flex-col gap-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* LMP Date Input */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="ovulation-lmp-text" className="label text-xs flex items-center gap-1.5 mb-0">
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
                  id="ovulation-lmp-text"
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
                <label htmlFor="ovulation-cycle-input" className="label text-xs flex items-center gap-1.5 mb-0">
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
                    id="ovulation-cycle-input"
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
                <label className="inline-flex items-center gap-1.5 cursor-pointer select-none text-gray-600 dark:text-gray-300">
                  <input
                    type="checkbox"
                    checked={irregularCycle}
                    onChange={e => setIrregularCycle(e.target.checked)}
                    className="rounded border-gray-300 dark:border-gray-600 text-brand-500 focus:ring-brand-500"
                  />
                  <span>{ui.irregularToggle}</span>
                </label>
              </div>
            </div>
          </div>

          {showIrregularNotice && (
            <div className="rounded-lg border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/25 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <div className="flex flex-col gap-0.5">
                <span className="font-semibold">{ui.irregularWarningTitle}</span>
                <span className="leading-relaxed">{ui.irregularWarningText}</span>
              </div>
            </div>
          )}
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
            {result.projectedCyclesElapsed > 0 && (
              <div className="rounded-lg border border-brand-200/80 dark:border-brand-800/50 bg-brand-50/50 dark:bg-brand-950/20 px-3.5 py-2 text-xs text-brand-700 dark:text-brand-300 flex items-center gap-2">
                <Info className="w-3.5 h-3.5 shrink-0" />
                <span>{ui.projectedNote(result.projectedCyclesElapsed)}</span>
              </div>
            )}

            {/* Hero Ovulation Card */}
            <div className="card p-6 bg-gradient-to-br from-emerald-50/70 via-white to-rose-50/40 dark:from-emerald-950/20 dark:via-gray-900 dark:to-gray-900 border-emerald-200/70 dark:border-emerald-900/40">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span className="text-xs font-semibold uppercase tracking-wide text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                  <CalendarHeart className="w-4 h-4" />
                  {ui.ovulationTitle}
                </span>
                <span className="text-xs font-mono px-2.5 py-0.5 rounded-md bg-white/80 dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200/70 dark:border-gray-700">
                  {getWeekdayLabel(result.ovulationDate.dayOfWeek, language)}
                </span>
              </div>

              <div className="flex flex-wrap items-baseline justify-between gap-4">
                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="text-4xl sm:text-5xl font-bold font-mono text-gray-900 dark:text-white tracking-tight">
                    {result.ovulationDate.iso}
                  </span>
                  <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                    {ui.fertileWindowLabel}:{' '}
                    <span className="font-mono text-emerald-700 dark:text-emerald-300 font-semibold">
                      {result.fertileStartDate.iso} ~ {result.fertileEndDate.iso}
                    </span>
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {result.isOvulationToday && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200">
                      <Sparkles className="w-3.5 h-3.5" />
                      {ui.ovulationTodayBadge}
                    </span>
                  )}
                  {!result.isOvulationToday && result.isInFertileWindow && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200">
                      <Sparkles className="w-3.5 h-3.5" />
                      {ui.fertileNowBadge}
                    </span>
                  )}
                </div>
              </div>

              {/* Cycle Progress Bar */}
              <div className="mt-5 flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-300">
                  <span>{ui.cycleProgressLabel}</span>
                  <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                    {ui.dayOfCycleText(result.dayOfCycle, result.cycleLength)} ({result.cycleProgressPercent}%)
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-gray-200/80 dark:bg-gray-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-rose-400 via-emerald-500 to-brand-500 transition-all duration-300"
                    style={{ width: `${result.cycleProgressPercent}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Core Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="card p-4 flex flex-col gap-1">
                <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                  <HeartPulse className="w-3.5 h-3.5 text-rose-500" />
                  {ui.currentPhaseLabel}
                </span>
                <span className="text-lg font-bold text-gray-900 dark:text-gray-100 leading-snug">
                  {result.phases.find(p => p.id === result.currentPhase)?.names[language]}
                </span>
                <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                  {ui.dayOfCycleText(result.dayOfCycle, result.cycleLength)}
                </span>
              </div>

              <div className="card p-4 flex flex-col gap-1">
                <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-emerald-500" />
                  {ui.daysUntilOvulationLabel}
                </span>
                <span className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                  {result.daysUntilNextOvulation === 0
                    ? ui.ovulationTodayValue
                    : result.daysUntilNextOvulation}
                  {result.daysUntilNextOvulation > 0 && (
                    <span className="text-sm font-normal text-gray-500 dark:text-gray-400 ml-1">
                      {ui.daysUnit}
                    </span>
                  )}
                </span>
                <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                  {result.nextOvulationDate.iso}
                </span>
              </div>

              <div className="card p-4 flex flex-col gap-1">
                <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-brand-500" />
                  {ui.fertileWindowLabel}
                </span>
                <span className="text-sm font-bold font-mono text-gray-900 dark:text-gray-100 leading-snug">
                  {result.fertileStartDate.iso}
                  <br />~ {result.fertileEndDate.iso}
                </span>
                <span className="text-xs text-gray-500 dark:text-gray-400">{ui.fertileWindowDays}</span>
              </div>

              <div className="card p-4 flex flex-col gap-1">
                <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                  <CalendarCheck className="w-3.5 h-3.5 text-rose-500" />
                  {ui.nextPeriodLabel}
                </span>
                <span className="text-xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  {result.nextPeriodDate.iso}
                </span>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.inDaysText(result.daysUntilNextPeriod)} · {getWeekdayLabel(result.nextPeriodDate.dayOfWeek, language)}
                </span>
              </div>
            </div>

            {/* 4 Cycle Phases Breakdown */}
            <div className="card p-5 flex flex-col gap-4">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-brand-500" />
                <span>{ui.phasesTitle}</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {result.phases.map(phase => (
                  <div
                    key={phase.id}
                    className={`rounded-xl p-4 border transition-colors flex flex-col gap-2 ${getPhaseAccentClasses(
                      phase.id,
                      phase.isCurrent
                    )}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${getPhaseDotClasses(phase.id)}`} />
                        <span>{phase.names[language]}</span>
                      </span>
                      {phase.isCurrent && (
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded-full shrink-0 bg-brand-100 text-brand-700 dark:bg-brand-900/50 dark:text-brand-300 border border-brand-200 dark:border-brand-700/60">
                          {ui.currentBadge}
                        </span>
                      )}
                    </div>

                    {phase.startDate && phase.endDate && phase.startDay !== null && phase.endDay !== null ? (
                      <div className="flex flex-col gap-0.5 text-xs">
                        <span className="font-mono text-gray-700 dark:text-gray-200">
                          {phase.startDate.iso} ~ {phase.endDate.iso}
                        </span>
                        <span className="text-gray-500 dark:text-gray-400">
                          {ui.dayRangeLabel(phase.startDay, phase.endDay)} ({phase.dayCount} {ui.daysUnit})
                        </span>
                      </div>
                    ) : (
                      <span className="text-xs text-gray-500 dark:text-gray-400 italic">
                        {ui.shortCycleOverlapNote}
                      </span>
                    )}

                    <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed pt-1 border-t border-gray-200/70 dark:border-gray-800">
                      {phase.descriptions[language]}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* 3-Cycle Forecast Table */}
            <div className="card p-5 flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-brand-500" />
                  <span>{ui.forecastTitle}</span>
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">{ui.forecastSubtitle}</p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                      <th className="py-2.5 pr-3 font-medium whitespace-nowrap">{ui.colCycle}</th>
                      <th className="py-2.5 px-3 font-medium whitespace-nowrap">{ui.colPeriodStart}</th>
                      <th className="py-2.5 px-3 font-medium whitespace-nowrap">{ui.colFertileWindow}</th>
                      <th className="py-2.5 px-3 font-medium whitespace-nowrap">{ui.colOvulation}</th>
                      <th className="py-2.5 pl-3 font-medium whitespace-nowrap">{ui.colNextPeriod}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70">
                    {result.forecast.map(row => (
                      <tr
                        key={row.cycleNumber}
                        className={
                          row.isCurrentCycle
                            ? 'bg-emerald-50/40 dark:bg-emerald-950/15'
                            : 'hover:bg-gray-50/70 dark:hover:bg-gray-800/30'
                        }
                      >
                        <td className="py-3 pr-3 font-semibold text-gray-900 dark:text-gray-100 whitespace-nowrap">
                          {ui.cycleRowLabel(row.cycleNumber, row.isCurrentCycle)}
                        </td>
                        <td className="py-3 px-3 font-mono text-gray-600 dark:text-gray-300 whitespace-nowrap">
                          {row.periodStartDate.iso}
                        </td>
                        <td className="py-3 px-3 font-mono text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
                          {row.fertileStartDate.iso} ~ {row.fertileEndDate.iso}
                        </td>
                        <td className="py-3 px-3 font-mono font-semibold text-rose-600 dark:text-rose-400 whitespace-nowrap">
                          {row.ovulationDate.iso}
                        </td>
                        <td className="py-3 pl-3 font-mono text-gray-700 dark:text-gray-200 whitespace-nowrap">
                          {row.nextPeriodDate.iso}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* Bottom Medical Disclaimer & Calculation Rules */}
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
