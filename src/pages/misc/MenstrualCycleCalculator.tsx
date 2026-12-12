import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  DEFAULT_CYCLE_LENGTH,
  DEFAULT_PERIOD_DAYS,
  FERTILE_DAYS_AFTER_OVULATION,
  FERTILE_DAYS_BEFORE_OVULATION,
  FORECAST_CYCLE_COUNT,
  LUTEAL_PHASE_DAYS,
  MAX_CYCLE_LENGTH,
  MAX_PERIOD_DAYS,
  MIN_CYCLE_LENGTH,
  MIN_PERIOD_DAYS,
  calculateMenstrualCycles,
  getTodayISO,
  getWeekdayLabel,
  parseStrictDateInput,
  type CalendarDayCell,
  type CycleStatusToday,
  type MenstrualCycleErrorCode,
} from '../../lib/menstrualCycleCalculator'
import { fromUtcMs, parseISODate } from '../../lib/dateCalculator'
import {
  AlertCircle,
  Calendar,
  CalendarDays,
  CalendarHeart,
  ChevronLeft,
  ChevronRight,
  Clock,
  Droplets,
  HeartPulse,
  Info,
  LayoutGrid,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react'

const MS_PER_DAY = 86_400_000

function shiftIsoDays(baseIso: string, deltaDays: number): string {
  const parsed = parseISODate(baseIso)
  if (!parsed) return baseIso
  return fromUtcMs(parsed.utcMs + deltaDays * MS_PER_DAY).iso
}

export default function MenstrualCycleCalculator() {
  const { language } = useI18n()

  const todayISO = useMemo(() => getTodayISO(), [])
  const defaultLmpISO = useMemo(() => shiftIsoDays(todayISO, -7), [todayISO])

  const [lmpInput, setLmpInput] = useState<string>(defaultLmpISO)
  const [cycleInput, setCycleInput] = useState<string>(String(DEFAULT_CYCLE_LENGTH))
  const [periodInput, setPeriodInput] = useState<string>(String(DEFAULT_PERIOD_DAYS))
  const [calendarMode, setCalendarMode] = useState<'all' | 'single'>('all')
  const [activeMonthIndex, setActiveMonthIndex] = useState<number>(0)
  const [selectedDay, setSelectedDay] = useState<CalendarDayCell | null>(null)

  const parsedCycle = useMemo(() => {
    const trimmed = cycleInput.trim()
    if (!trimmed) return NaN
    return Number(trimmed)
  }, [cycleInput])

  const parsedPeriod = useMemo(() => {
    const trimmed = periodInput.trim()
    if (!trimmed) return NaN
    return Number(trimmed)
  }, [periodInput])

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        topDisclaimer:
          'Calendar estimation only — cannot be used for contraception or medical advice. Seek medical care if your cycle is abnormal. · 100% local calculation',
        presetsLabel: 'Quick Presets',
        presets: [
          { label: 'Standard (28d / 5d)', cycle: 28, period: 5 },
          { label: 'Short Cycle (24d / 4d)', cycle: 24, period: 4 },
          { label: 'Long Cycle (32d / 6d)', cycle: 32, period: 6 },
        ],
        lmpPresets: [
          { label: 'Today', daysAgo: 0 },
          { label: '7 days ago', daysAgo: 7 },
          { label: '14 days ago', daysAgo: 14 },
        ],
        resetBtn: 'Reset',
        copyReport: 'Copy Report',
        lmpLabel: 'First Day of Last Period (LMP)',
        lmpPlaceholder: 'YYYY-MM-DD (e.g. 2026-12-06)',
        cycleLabel: 'Average Cycle Length',
        cycleHint: `${MIN_CYCLE_LENGTH}–${MAX_CYCLE_LENGTH} days (default ${DEFAULT_CYCLE_LENGTH})`,
        periodLabel: 'Period Duration',
        periodHint: `${MIN_PERIOD_DAYS}–${MAX_PERIOD_DAYS} days (default ${DEFAULT_PERIOD_DAYS})`,
        daysUnit: 'days',
        projectedNote: (n: number) =>
          `Your LMP was ${n} cycle${n === 1 ? '' : 's'} ago; the calendar below automatically projects forward to your current cycle and the next ${FORECAST_CYCLE_COUNT - 1} cycles.`,
        todayCardTitle: 'Today’s Cycle Status',
        todayBadge: 'Today',
        dayOfCycleText: (day: number, total: number) => `Day ${day} of ${total}`,
        nextPeriodTitle: 'Next Expected Period',
        nextOvulationTitle: 'Next Ovulation Day',
        fertileTitle: 'Current / Upcoming Fertile Window',
        fertileDaysText: '7-day window',
        inDaysText: (days: number) => (days === 0 ? 'Today' : `In ${days} day${days === 1 ? '' : 's'}`),
        statusLabels: {
          menstrual: 'Menstrual Period',
          fertile: 'Fertile Window',
          ovulation: 'Ovulation Day',
          follicular: 'Follicular Phase (Post-Period)',
          luteal: 'Luteal Phase (Pre-Period)',
        } as Record<CycleStatusToday, string>,
        calendarTitle: `${FORECAST_CYCLE_COUNT}-Cycle Calendar Forecast`,
        calendarSubtitle: 'Highlights today, projected menstrual periods, fertile windows, and ovulation days across upcoming months.',
        viewAllMonths: 'All Months',
        viewSingleMonth: 'Single Month',
        jumpToday: 'Jump to Today',
        weekdaysShort: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        formatMonthTitle: (y: number, m: number) =>
          `${y}-${String(m).padStart(2, '0')}`,
        legendPeriod: 'Menstrual Period',
        legendFertile: 'Fertile Window',
        legendOvulation: 'Ovulation Day',
        legendToday: 'Today',
        legendOverlap: 'Period + Fertile Overlap',
        selectedDayTitle: 'Selected Date Details',
        selectedDayCycle: (c: number, d: number) => `Cycle ${c} · Day ${d}`,
        selectedDayNormal: 'Outside period & fertile window (low-fertility / safe estimation)',
        tableTitle: `Next ${FORECAST_CYCLE_COUNT} Cycles Schedule`,
        colCycle: 'Cycle',
        colPeriodRange: 'Period Start – End',
        colFertileWindow: 'Fertile Window',
        colOvulation: 'Ovulation Day',
        colNextPeriod: 'Next Period',
        cycleLabelRow: (n: number, current: boolean) =>
          current ? `Cycle ${n} (Current)` : `Cycle ${n}`,
        disclaimerTitle: 'Important Medical & Contraception Disclaimer',
        disclaimerItems: [
          'This tool provides calendar-based mathematical projections only and CANNOT be used as a contraceptive method or a basis for medical diagnosis or treatment.',
          'Actual ovulation and menstruation vary due to stress, sleep, illness, travel, or hormonal fluctuations.',
          'If your cycle is consistently shorter than 21 days, longer than 35 days, irregular, unusually heavy, or accompanied by severe pain, please consult a gynecologist promptly.',
        ],
        rulesTitle: 'Calculation Rules',
        rulesItems: [
          `Period Duration: starts on projected Cycle Day 1 and lasts ${MIN_PERIOD_DAYS}–${MAX_PERIOD_DAYS} days (inclusive).`,
          `Ovulation Day: estimated as ${LUTEAL_PHASE_DAYS} days before the next expected period (Period Start + Cycle Length − ${LUTEAL_PHASE_DAYS}).`,
          `Fertile Window: ${FERTILE_DAYS_BEFORE_OVULATION} days before ovulation through ${FERTILE_DAYS_AFTER_OVULATION} day after ovulation (7 days total).`,
          `Valid Ranges: average cycle length ${MIN_CYCLE_LENGTH}–${MAX_CYCLE_LENGTH} days; period duration ${MIN_PERIOD_DAYS}–${MAX_PERIOD_DAYS} days.`,
        ],
        errors: {
          empty_lmp: 'Please enter or pick the first day of your last menstrual period.',
          invalid_lmp: 'Invalid date format or nonexistent calendar date (expected YYYY-MM-DD).',
          lmp_in_future: 'Last menstrual period date cannot be in the future (later than today).',
          invalid_cycle_length: `Average cycle length must be an integer between ${MIN_CYCLE_LENGTH} and ${MAX_CYCLE_LENGTH} days.`,
          invalid_period_days: `Period duration must be an integer between ${MIN_PERIOD_DAYS} and ${MAX_PERIOD_DAYS} days.`,
        } as Record<MenstrualCycleErrorCode, string>,
        reportHeader: `Menstrual Cycle & Ovulation ${FORECAST_CYCLE_COUNT}-Cycle Report`,
        reportLmp: 'Last Period Start (LMP)',
        reportCycle: 'Average Cycle',
        reportPeriod: 'Period Duration',
        reportToday: 'Today',
        reportDisclaimer:
          'Note: Calendar estimation only. Cannot be used for contraception or medical diagnosis; consult a doctor if cycles are abnormal.',
      }
    }

    if (language === 'ja-JP') {
      return {
        topDisclaimer:
          'カレンダー法による概算であり、避妊や医療上の判断根拠には使用できません。周期に異常がある場合は医療機関を受診してください · 完全ローカル計算',
        presetsLabel: 'クイックプリセット',
        presets: [
          { label: '標準 (28日 / 経期5日)', cycle: 28, period: 5 },
          { label: '短周期 (24日 / 経期4日)', cycle: 24, period: 4 },
          { label: '長周期 (32日 / 経期6日)', cycle: 32, period: 6 },
        ],
        lmpPresets: [
          { label: '今日', daysAgo: 0 },
          { label: '7日前', daysAgo: 7 },
          { label: '14日前', daysAgo: 14 },
        ],
        resetBtn: 'リセット',
        copyReport: 'レポートをコピー',
        lmpLabel: '前回月経開始日（初日）',
        lmpPlaceholder: 'YYYY-MM-DD（例: 2026-12-06）',
        cycleLabel: '平均月経周期',
        cycleHint: `${MIN_CYCLE_LENGTH}〜${MAX_CYCLE_LENGTH} 日（標準 ${DEFAULT_CYCLE_LENGTH} 日）`,
        periodLabel: '月経期間（経期日数）',
        periodHint: `${MIN_PERIOD_DAYS}〜${MAX_PERIOD_DAYS} 日（標準 ${DEFAULT_PERIOD_DAYS} 日）`,
        daysUnit: '日',
        projectedNote: (n: number) =>
          `入力された開始日は ${n} 周期前のため、現在の周期および以降 ${FORECAST_CYCLE_COUNT - 1} 周期分へ自動換算して表示しています。`,
        todayCardTitle: '今日の周期ステータス',
        todayBadge: '今日',
        dayOfCycleText: (day: number, total: number) => `周期 ${day} 日目 / ${total} 日`,
        nextPeriodTitle: '次回月経予定日',
        nextOvulationTitle: '次回排卵予定日',
        fertileTitle: '妊娠しやすい時期（直近）',
        fertileDaysText: '計 7 日間',
        inDaysText: (days: number) => (days === 0 ? '今日' : `あと ${days} 日`),
        statusLabels: {
          menstrual: '月経期（生理中）',
          fertile: '妊娠しやすい時期',
          ovulation: '推定排卵日',
          follicular: '卵胞期（生理後）',
          luteal: '黄体期（生理前）',
        } as Record<CycleStatusToday, string>,
        calendarTitle: `今後 ${FORECAST_CYCLE_COUNT} 周期のカレンダー予測`,
        calendarSubtitle: '今日・予定月経期間・妊娠しやすい時期・推定排卵日を月別カレンダーで色分け表示します。',
        viewAllMonths: '全月表示',
        viewSingleMonth: '1ヶ月拡大',
        jumpToday: '今日へ戻る',
        weekdaysShort: ['月', '火', '水', '木', '金', '土', '日'],
        formatMonthTitle: (y: number, m: number) => `${y}年${m}月`,
        legendPeriod: '月経期間',
        legendFertile: '妊娠しやすい時期',
        legendOvulation: '推定排卵日',
        legendToday: '今日',
        legendOverlap: '月経・排卵期重複',
        selectedDayTitle: '選択日の詳細',
        selectedDayCycle: (c: number, d: number) => `第 ${c} 周期 · ${d} 日目`,
        selectedDayNormal: '月経期間・妊娠しやすい時期以外の期間（目安）',
        tableTitle: `今後 ${FORECAST_CYCLE_COUNT} 周期の一覧表`,
        colCycle: '周期',
        colPeriodRange: '月経開始〜終了日',
        colFertileWindow: '妊娠しやすい時期',
        colOvulation: '推定排卵日',
        colNextPeriod: '次回月経予定日',
        cycleLabelRow: (n: number, current: boolean) =>
          current ? `第 ${n} 周期（現在）` : `第 ${n} 周期`,
        disclaimerTitle: '重要な免責事項と受診のご案内',
        disclaimerItems: [
          '本ツールはカレンダーに基づく概算のみを行い、避妊目的での使用や医学的診断の根拠にはできません。',
          '実際の排卵日や月経開始日は体調・ストレス・睡眠・ホルモン変動により前後します。',
          '周期が 21 日未満または 35 日超が続く場合、不規則・過多月経・強い痛みがある場合は産婦人科を受診してください。',
        ],
        rulesTitle: '計算ルール',
        rulesItems: [
          `月経期間：各周期 1 日目から ${MIN_PERIOD_DAYS}〜${MAX_PERIOD_DAYS} 日間（開始日を含む）として算出します。`,
          `推定排卵日：次回月経予定日の ${LUTEAL_PHASE_DAYS} 日前（開始日 + 周期 − ${LUTEAL_PHASE_DAYS} 日）として算出します。`,
          `妊娠しやすい時期：推定排卵日の ${FERTILE_DAYS_BEFORE_OVULATION} 日前から ${FERTILE_DAYS_AFTER_OVULATION} 日後までの計 7 日間です。`,
          `入力範囲：平均周期 ${MIN_CYCLE_LENGTH}〜${MAX_CYCLE_LENGTH} 日、月経期間 ${MIN_PERIOD_DAYS}〜${MAX_PERIOD_DAYS} 日。`,
        ],
        errors: {
          empty_lmp: '前回月経開始日を入力または選択してください。',
          invalid_lmp: '日付の形式が不正か、存在しない日付です（YYYY-MM-DD 形式）。',
          lmp_in_future: '前回月経開始日に未来の日付は指定できません。',
          invalid_cycle_length: `平均月経周期は ${MIN_CYCLE_LENGTH}〜${MAX_CYCLE_LENGTH} 日の整数で入力してください。`,
          invalid_period_days: `月経期間は ${MIN_PERIOD_DAYS}〜${MAX_PERIOD_DAYS} 日の整数で入力してください。`,
        } as Record<MenstrualCycleErrorCode, string>,
        reportHeader: `月経周期・排卵日 今後${FORECAST_CYCLE_COUNT}周期予測レポート`,
        reportLmp: '前回月経開始日',
        reportCycle: '平均周期',
        reportPeriod: '月経期間',
        reportToday: '今日',
        reportDisclaimer:
          '※カレンダーによる概算であり、避妊や医学的診断の根拠にはできません。周期異常時は医療機関を受診してください。',
      }
    }

    return {
      topDisclaimer:
        '仅为日历推算，不能用作避孕或医疗依据；若周期异常请及时就医 · 纯本地计算，不上传数据',
      presetsLabel: '快捷预设',
      presets: [
        { label: '标准 (28天 / 经期5天)', cycle: 28, period: 5 },
        { label: '短周期 (24天 / 经期4天)', cycle: 24, period: 4 },
        { label: '长周期 (32天 / 经期6天)', cycle: 32, period: 6 },
      ],
      lmpPresets: [
        { label: '今天', daysAgo: 0 },
        { label: '7天前', daysAgo: 7 },
        { label: '14天前', daysAgo: 14 },
      ],
      resetBtn: '重置',
      copyReport: '复制报告',
      lmpLabel: '上次月经第一天',
      lmpPlaceholder: 'YYYY-MM-DD（如 2026-12-06）',
      cycleLabel: '平均周期天数',
      cycleHint: `${MIN_CYCLE_LENGTH}–${MAX_CYCLE_LENGTH} 天（默认 ${DEFAULT_CYCLE_LENGTH} 天）`,
      periodLabel: '经期天数',
      periodHint: `${MIN_PERIOD_DAYS}–${MAX_PERIOD_DAYS} 天（默认 ${DEFAULT_PERIOD_DAYS} 天）`,
      daysUnit: '天',
      projectedNote: (n: number) =>
        `您输入的上次月经已过去 ${n} 个周期，下方日历与列表已自动顺延至当前周期及未来共 ${FORECAST_CYCLE_COUNT} 个周期。`,
      todayCardTitle: '今日周期状态',
      todayBadge: '今天',
      dayOfCycleText: (day: number, total: number) => `本周期第 ${day} / ${total} 天`,
      nextPeriodTitle: '下次预计经期',
      nextOvulationTitle: '下次预计排卵日',
      fertileTitle: '当前 / 下个易孕窗口',
      fertileDaysText: '共 7 天',
      inDaysText: (days: number) => (days === 0 ? '就是今天' : `还有 ${days} 天`),
      statusLabels: {
        menstrual: '月经期',
        fertile: '易孕窗口期',
        ovulation: '预计排卵日',
        follicular: '卵泡期（经后）',
        luteal: '黄体期（经前）',
      } as Record<CycleStatusToday, string>,
      calendarTitle: `未来 ${FORECAST_CYCLE_COUNT} 个周期月历推算`,
      calendarSubtitle: '在月历中直观标注经期起止、易孕窗口、排卵日并高亮今天，点击日期可查看周期详情。',
      viewAllMonths: '多月总览',
      viewSingleMonth: '单月视图',
      jumpToday: '定位到今天',
      weekdaysShort: ['一', '二', '三', '四', '五', '六', '日'],
      formatMonthTitle: (y: number, m: number) => `${y}年 ${m}月`,
      legendPeriod: '预计经期',
      legendFertile: '易孕窗口',
      legendOvulation: '预计排卵日',
      legendToday: '今天',
      legendOverlap: '经期与易孕重叠',
      selectedDayTitle: '选中日期详情',
      selectedDayCycle: (c: number, d: number) => `第 ${c} 周期 · 第 ${d} 天`,
      selectedDayNormal: '非经期与易孕窗口（常规低受孕风险推算区间）',
      tableTitle: `未来 ${FORECAST_CYCLE_COUNT} 个周期明细表`,
      colCycle: '周期',
      colPeriodRange: '经期起止日期',
      colFertileWindow: '易孕窗口',
      colOvulation: '预计排卵日',
      colNextPeriod: '下次经期',
      cycleLabelRow: (n: number, current: boolean) =>
        current ? `第 ${n} 周期（当前）` : `第 ${n} 周期`,
      disclaimerTitle: '重要提示：仅为日历推算，不可用于避孕或医疗依据',
      disclaimerItems: [
        '本工具仅基于平均周期与固定黄体期做日历数学推算，绝对不能作为避孕手段（安全期避孕失败率高），也不能替代任何医学诊断或临床指导。',
        '实际排卵日与月经来潮受作息、情绪压力、疾病、旅行、药物及内分泌波动影响而提前或推迟。',
        '若周期长期短于 21 天或长于 35 天、周期严重不规律、经期过长/出血量异常或伴随剧烈腹痛，请及时前往正规医院妇科就医。',
      ],
      rulesTitle: '推算规则说明',
      rulesItems: [
        `经期起止：从每个周期第 1 天起连续 ${MIN_PERIOD_DAYS}–${MAX_PERIOD_DAYS} 天（含首尾两天）。`,
        `排卵日：按「下次经期前 ${LUTEAL_PHASE_DAYS} 天」推算，即经期第 1 天 + 平均周期天数 − ${LUTEAL_PHASE_DAYS} 天。`,
        `易孕窗口：排卵日前 ${FERTILE_DAYS_BEFORE_OVULATION} 天至排卵日后 ${FERTILE_DAYS_AFTER_OVULATION} 天（含排卵日共 7 天）。`,
        `参数限制：平均周期 ${MIN_CYCLE_LENGTH}–${MAX_CYCLE_LENGTH} 天、经期天数 ${MIN_PERIOD_DAYS}–${MAX_PERIOD_DAYS} 天，超出范围将给出明确错误提示。`,
      ],
      errors: {
        empty_lmp: '请输入或选择上次月经第一天。',
        invalid_lmp: '日期格式非法或该日期不存在（请使用 YYYY-MM-DD 格式，如 2026-12-06）。',
        lmp_in_future: '上次月经第一天不能晚于今天（未来日期无效）。',
        invalid_cycle_length: `平均周期天数越界：需为 ${MIN_CYCLE_LENGTH}–${MAX_CYCLE_LENGTH} 天之间的整数。`,
        invalid_period_days: `经期天数越界：需为 ${MIN_PERIOD_DAYS}–${MAX_PERIOD_DAYS} 天之间的整数。`,
      } as Record<MenstrualCycleErrorCode, string>,
      reportHeader: `月经周期与排卵期未来 ${FORECAST_CYCLE_COUNT} 个周期推算报告`,
      reportLmp: '上次月经第一天',
      reportCycle: '平均周期天数',
      reportPeriod: '经期天数',
      reportToday: '今日状态',
      reportDisclaimer: '提示：仅为日历推算，不能用作避孕或医疗依据；周期异常应及时就医。',
    }
  }, [language])

  const result = useMemo(
    () => calculateMenstrualCycles(lmpInput, parsedCycle, parsedPeriod, todayISO),
    [lmpInput, parsedCycle, parsedPeriod, todayISO]
  )

  const lmpPickerValue = useMemo(() => parseStrictDateInput(lmpInput)?.iso ?? '', [lmpInput])

  const sliderCycle = useMemo(() => {
    if (!Number.isFinite(parsedCycle)) return DEFAULT_CYCLE_LENGTH
    return Math.min(MAX_CYCLE_LENGTH, Math.max(MIN_CYCLE_LENGTH, Math.round(parsedCycle)))
  }, [parsedCycle])

  const sliderPeriod = useMemo(() => {
    if (!Number.isFinite(parsedPeriod)) return DEFAULT_PERIOD_DAYS
    return Math.min(MAX_PERIOD_DAYS, Math.max(MIN_PERIOD_DAYS, Math.round(parsedPeriod)))
  }, [parsedPeriod])

  const todayMonthIndex = useMemo(() => {
    if (!result.ok) return 0
    const idx = result.months.findIndex(m =>
      m.weeks.some(w => w.some(cell => cell.inCurrentMonth && cell.isToday))
    )
    return idx >= 0 ? idx : 0
  }, [result])

  const safeActiveMonthIndex = useMemo(() => {
    if (!result.ok || result.months.length === 0) return 0
    return Math.min(activeMonthIndex, result.months.length - 1)
  }, [result, activeMonthIndex])

  const copyText = useMemo(() => {
    if (!result.ok) return ''
    const lines = [
      ui.reportHeader,
      `${ui.reportLmp}: ${result.lmp.iso}`,
      `${ui.reportCycle}: ${result.cycleLength} ${ui.daysUnit}`,
      `${ui.reportPeriod}: ${result.periodDays} ${ui.daysUnit}`,
      `${ui.reportToday} (${result.today.iso}): ${ui.statusLabels[result.todayStatus]} · ${ui.dayOfCycleText(
        result.dayOfCycle,
        result.cycleLength
      )}`,
      '',
      ...result.forecast.map(
        c =>
          `${ui.cycleLabelRow(c.cycleNumber, c.isCurrentCycle)}: ${ui.colPeriodRange} ${
            c.periodStartDate.iso
          } ~ ${c.periodEndDate.iso} | ${ui.colFertileWindow} ${c.fertileStartDate.iso} ~ ${
            c.fertileEndDate.iso
          } | ${ui.colOvulation} ${c.ovulationDate.iso} | ${ui.colNextPeriod} ${
            c.nextPeriodDate.iso
          }`
      ),
      '',
      ui.reportDisclaimer,
    ]
    return lines.join('\n')
  }, [result, ui])

  const handleReset = () => {
    setLmpInput(defaultLmpISO)
    setCycleInput(String(DEFAULT_CYCLE_LENGTH))
    setPeriodInput(String(DEFAULT_PERIOD_DAYS))
    setSelectedDay(null)
    setActiveMonthIndex(0)
  }

  const getCellStyle = (cell: CalendarDayCell) => {
    if (!cell.inCurrentMonth) {
      return 'text-gray-300 dark:text-gray-700 bg-transparent border-transparent'
    }

    const base = 'border transition-all cursor-pointer relative '
    const todayRing = cell.isToday
      ? 'ring-2 ring-brand-500 ring-offset-1 dark:ring-offset-gray-900 font-bold '
      : ''

    if (cell.isOvulation) {
      return (
        base +
        todayRing +
        'bg-violet-600 text-white border-violet-700 hover:bg-violet-700 dark:bg-violet-600 dark:border-violet-500 font-semibold shadow-sm'
      )
    }
    if (cell.isPeriod && cell.isFertile) {
      return (
        base +
        todayRing +
        'bg-gradient-to-br from-rose-100 to-emerald-100 dark:from-rose-900/50 dark:to-emerald-900/50 text-rose-900 dark:text-rose-100 border-rose-300 dark:border-rose-700 font-medium'
      )
    }
    if (cell.isPeriod) {
      return (
        base +
        todayRing +
        'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 border-rose-300/80 dark:border-rose-800/70 hover:bg-rose-200/80 dark:hover:bg-rose-900/60 font-medium'
      )
    }
    if (cell.isFertile) {
      return (
        base +
        todayRing +
        'bg-emerald-100/90 dark:bg-emerald-950/55 text-emerald-800 dark:text-emerald-200 border-emerald-300/80 dark:border-emerald-800/70 hover:bg-emerald-200/80 dark:hover:bg-emerald-900/60 font-medium'
      )
    }
    return (
      base +
      todayRing +
      'bg-white dark:bg-gray-900/50 text-gray-700 dark:text-gray-300 border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/70'
    )
  }

  const displayedMonths = useMemo(() => {
    if (!result.ok) return []
    if (calendarMode === 'single') {
      return [result.months[safeActiveMonthIndex]]
    }
    return result.months
  }, [result, calendarMode, safeActiveMonthIndex])

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Prominent Top Disclaimer & Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 border border-amber-300/80 dark:border-amber-800/60 px-3 py-2 rounded-lg">
            <ShieldAlert className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>{ui.topDisclaimer}</span>
          </div>

          <div className="flex items-center gap-2">
            <CopyButton
              text={copyText}
              label={ui.copyReport}
              className="border border-gray-200 dark:border-gray-700"
            />
            <button
              type="button"
              onClick={handleReset}
              className="btn-ghost btn-sm inline-flex items-center gap-1.5 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{ui.resetBtn}</span>
            </button>
          </div>
        </div>

        {/* Input Card */}
        <div className="card p-5 sm:p-6 flex flex-col gap-5">
          {/* Quick Presets */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100 dark:border-gray-800">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {ui.presetsLabel}:
              </span>
              {ui.presets.map(preset => {
                const isActive =
                  Number(cycleInput) === preset.cycle && Number(periodInput) === preset.period
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setCycleInput(String(preset.cycle))
                      setPeriodInput(String(preset.period))
                    }}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                      isActive
                        ? 'bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300 border-brand-300 dark:border-brand-700'
                        : 'bg-gray-50 dark:bg-gray-800/60 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-brand-300 dark:hover:border-brand-700'
                    }`}
                  >
                    {preset.label}
                  </button>
                )
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {ui.lmpPresets.map(p => {
                const targetIso = shiftIsoDays(todayISO, -p.daysAgo)
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => setLmpInput(targetIso)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                      lmpInput.trim() === targetIso
                        ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-700'
                        : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-rose-300'
                    }`}
                  >
                    {p.label}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* LMP Input */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="mc-lmp-text"
                className="label text-xs flex items-center gap-1.5 mb-0"
              >
                <Calendar className="w-3.5 h-3.5 text-rose-500" />
                <span>{ui.lmpLabel}</span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="mc-lmp-text"
                  type="text"
                  inputMode="numeric"
                  value={lmpInput}
                  onChange={e => setLmpInput(e.target.value)}
                  placeholder={ui.lmpPlaceholder}
                  className="input-field font-mono text-sm flex-1 min-w-0"
                />
                <input
                  aria-label={ui.lmpLabel}
                  type="date"
                  value={lmpPickerValue}
                  max={todayISO}
                  onChange={e => setLmpInput(e.target.value)}
                  className="input-field font-mono text-sm w-36 shrink-0"
                />
              </div>
            </div>

            {/* Average Cycle Length (21-35) */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="mc-cycle-input"
                className="label text-xs flex items-center gap-1.5 mb-0"
              >
                <HeartPulse className="w-3.5 h-3.5 text-brand-500" />
                <span>{ui.cycleLabel}</span>
              </label>
              <div className="flex items-center gap-3">
                <input
                  aria-label={ui.cycleLabel}
                  type="range"
                  min={MIN_CYCLE_LENGTH}
                  max={MAX_CYCLE_LENGTH}
                  step={1}
                  value={sliderCycle}
                  onChange={e => setCycleInput(e.target.value)}
                  className="flex-1 accent-brand-500 cursor-pointer"
                />
                <div className="flex items-center gap-1.5 shrink-0">
                  <input
                    id="mc-cycle-input"
                    type="number"
                    min={MIN_CYCLE_LENGTH}
                    max={MAX_CYCLE_LENGTH}
                    step={1}
                    value={cycleInput}
                    onChange={e => setCycleInput(e.target.value)}
                    className="input-field font-mono text-sm w-20 text-center"
                  />
                  <span className="text-xs text-gray-500 dark:text-gray-400">{ui.daysUnit}</span>
                </div>
              </div>
              <span className="text-xs text-gray-500 dark:text-gray-400">{ui.cycleHint}</span>
            </div>

            {/* Period Duration (2-8) */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="mc-period-input"
                className="label text-xs flex items-center gap-1.5 mb-0"
              >
                <Droplets className="w-3.5 h-3.5 text-rose-500" />
                <span>{ui.periodLabel}</span>
              </label>
              <div className="flex items-center gap-3">
                <input
                  aria-label={ui.periodLabel}
                  type="range"
                  min={MIN_PERIOD_DAYS}
                  max={MAX_PERIOD_DAYS}
                  step={1}
                  value={sliderPeriod}
                  onChange={e => setPeriodInput(e.target.value)}
                  className="flex-1 accent-rose-500 cursor-pointer"
                />
                <div className="flex items-center gap-1.5 shrink-0">
                  <input
                    id="mc-period-input"
                    type="number"
                    min={MIN_PERIOD_DAYS}
                    max={MAX_PERIOD_DAYS}
                    step={1}
                    value={periodInput}
                    onChange={e => setPeriodInput(e.target.value)}
                    className="input-field font-mono text-sm w-20 text-center"
                  />
                  <span className="text-xs text-gray-500 dark:text-gray-400">{ui.daysUnit}</span>
                </div>
              </div>
              <span className="text-xs text-gray-500 dark:text-gray-400">{ui.periodHint}</span>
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

        {/* Results */}
        {result.ok && (
          <>
            {result.projectedCyclesElapsed > 0 && (
              <div className="rounded-lg border border-brand-200/80 dark:border-brand-800/50 bg-brand-50/50 dark:bg-brand-950/20 px-3.5 py-2 text-xs text-brand-700 dark:text-brand-300 flex items-center gap-2">
                <Info className="w-3.5 h-3.5 shrink-0" />
                <span>{ui.projectedNote(result.projectedCyclesElapsed)}</span>
              </div>
            )}

            {/* 4 Key Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="card p-4 border-brand-200/80 dark:border-brand-800/60 bg-brand-50/30 dark:bg-brand-950/15 flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-brand-500" />
                    {ui.todayCardTitle}
                  </span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-brand-100 text-brand-700 dark:bg-brand-900/60 dark:text-brand-300">
                    {ui.todayBadge} · {result.today.iso}
                  </span>
                </div>
                <span className="text-lg font-bold text-gray-900 dark:text-gray-100 mt-0.5">
                  {ui.statusLabels[result.todayStatus]}
                </span>
                <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                  {ui.dayOfCycleText(result.dayOfCycle, result.cycleLength)}
                </span>
              </div>

              <div className="card p-4 flex flex-col gap-1">
                <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                  <Droplets className="w-3.5 h-3.5 text-rose-500" />
                  {ui.nextPeriodTitle}
                </span>
                <span className="text-xl font-bold font-mono text-rose-600 dark:text-rose-400 mt-0.5">
                  {result.nextPeriodDate.iso}
                </span>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.inDaysText(result.daysUntilNextPeriod)} ·{' '}
                  {getWeekdayLabel(result.nextPeriodDate.dayOfWeek, language)}
                </span>
              </div>

              <div className="card p-4 flex flex-col gap-1">
                <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                  <CalendarHeart className="w-3.5 h-3.5 text-violet-500" />
                  {ui.nextOvulationTitle}
                </span>
                <span className="text-xl font-bold font-mono text-violet-600 dark:text-violet-400 mt-0.5">
                  {result.nextOvulationDate.iso}
                </span>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.inDaysText(result.daysUntilNextOvulation)} ·{' '}
                  {getWeekdayLabel(result.nextOvulationDate.dayOfWeek, language)}
                </span>
              </div>

              <div className="card p-4 flex flex-col gap-1">
                <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-emerald-500" />
                  {ui.fertileTitle}
                </span>
                <span className="text-sm font-bold font-mono text-emerald-700 dark:text-emerald-300 leading-snug mt-0.5">
                  {(result.today.utcMs <= result.forecast[0].fertileEndDate.utcMs
                    ? result.forecast[0]
                    : result.forecast[1]
                  ).fertileStartDate.iso}{' '}
                  ~{' '}
                  {(result.today.utcMs <= result.forecast[0].fertileEndDate.utcMs
                    ? result.forecast[0]
                    : result.forecast[1]
                  ).fertileEndDate.iso}
                </span>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.fertileDaysText}
                </span>
              </div>
            </div>

            {/* Multi-Month Calendar Card */}
            <div className="card p-5 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-brand-500" />
                    <span>{ui.calendarTitle}</span>
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.calendarSubtitle}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 p-0.5 bg-gray-50 dark:bg-gray-900">
                    <button
                      type="button"
                      onClick={() => setCalendarMode('all')}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1 transition-colors ${
                        calendarMode === 'all'
                          ? 'bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 shadow-sm'
                          : 'text-gray-500 dark:text-gray-400'
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                      <span>{ui.viewAllMonths}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCalendarMode('single')
                        setActiveMonthIndex(todayMonthIndex)
                      }}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1 transition-colors ${
                        calendarMode === 'single'
                          ? 'bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 shadow-sm'
                          : 'text-gray-500 dark:text-gray-400'
                      }`}
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{ui.viewSingleMonth}</span>
                    </button>
                  </div>

                  {calendarMode === 'single' && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label="Previous month"
                        disabled={safeActiveMonthIndex <= 0}
                        onClick={() => setActiveMonthIndex(i => Math.max(0, i - 1))}
                        className="btn-ghost btn-sm p-1.5 border border-gray-200 dark:border-gray-700 disabled:opacity-40"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveMonthIndex(todayMonthIndex)}
                        className="btn-ghost btn-sm text-xs border border-gray-200 dark:border-gray-700"
                      >
                        {ui.jumpToday}
                      </button>
                      <button
                        type="button"
                        aria-label="Next month"
                        disabled={safeActiveMonthIndex >= result.months.length - 1}
                        onClick={() =>
                          setActiveMonthIndex(i => Math.min(result.months.length - 1, i + 1))
                        }
                        className="btn-ghost btn-sm p-1.5 border border-gray-200 dark:border-gray-700 disabled:opacity-40"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Color Legend */}
              <div className="flex flex-wrap items-center gap-4 text-xs text-gray-600 dark:text-gray-300 bg-gray-50/70 dark:bg-gray-900/50 px-3.5 py-2 rounded-lg border border-gray-100 dark:border-gray-800">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-rose-200 dark:bg-rose-900 border border-rose-400" />
                  <span>{ui.legendPeriod}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-emerald-200 dark:bg-emerald-900 border border-emerald-400" />
                  <span>{ui.legendFertile}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-violet-600 border border-violet-700" />
                  <span>{ui.legendOvulation}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded ring-2 ring-brand-500 bg-white dark:bg-gray-800" />
                  <span>{ui.legendToday}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-gradient-to-br from-rose-200 to-emerald-200 border border-rose-400" />
                  <span>{ui.legendOverlap}</span>
                </span>
              </div>

              {/* Month Grids */}
              <div
                className={
                  calendarMode === 'single'
                    ? 'max-w-lg mx-auto w-full'
                    : 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4'
                }
              >
                {displayedMonths.map(monthGrid => (
                  <div
                    key={monthGrid.key}
                    className="rounded-xl border border-gray-200 dark:border-gray-800 p-3.5 bg-white dark:bg-gray-900/40 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {ui.formatMonthTitle(monthGrid.year, monthGrid.month)}
                      </span>
                      <span className="text-[11px] font-mono text-gray-400">{monthGrid.key}</span>
                    </div>

                    <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-gray-400 dark:text-gray-500">
                      {ui.weekdaysShort.map(wd => (
                        <div key={wd} className="py-1">
                          {wd}
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-col gap-1">
                      {monthGrid.weeks.map((week, wIdx) => (
                        <div key={wIdx} className="grid grid-cols-7 gap-1">
                          {week.map(cell => (
                            <button
                              key={`${monthGrid.key}-${cell.iso}`}
                              type="button"
                              disabled={!cell.inCurrentMonth}
                              onClick={() => cell.inCurrentMonth && setSelectedDay(cell)}
                              title={cell.iso}
                              className={`h-9 rounded-lg text-xs font-mono flex flex-col items-center justify-center ${getCellStyle(
                                cell
                              )}`}
                            >
                              <span>{cell.day}</span>
                              {cell.inCurrentMonth && cell.isToday && (
                                <span className="w-1 h-1 rounded-full bg-brand-500 mt-0.5" />
                              )}
                            </button>
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Selected Day Detail Bar */}
              {selectedDay && (
                <div className="rounded-lg border border-brand-200 dark:border-brand-800/60 bg-brand-50/40 dark:bg-brand-950/20 px-4 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-gray-900 dark:text-gray-100">
                      {ui.selectedDayTitle}: {selectedDay.iso} (
                      {getWeekdayLabel(selectedDay.dayOfWeek, language)})
                    </span>
                    {selectedDay.isToday && (
                      <span className="px-2 py-0.5 rounded-full bg-brand-100 text-brand-700 dark:bg-brand-900/60 dark:text-brand-300 font-medium">
                        {ui.todayBadge}
                      </span>
                    )}
                    {selectedDay.cycleNumber !== null && selectedDay.dayOfCycle !== null && (
                      <span className="font-mono text-gray-600 dark:text-gray-300">
                        {ui.selectedDayCycle(selectedDay.cycleNumber, selectedDay.dayOfCycle)}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {selectedDay.isPeriod && (
                      <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-200 font-medium">
                        {ui.legendPeriod}
                      </span>
                    )}
                    {selectedDay.isFertile && (
                      <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200 font-medium">
                        {ui.legendFertile}
                      </span>
                    )}
                    {selectedDay.isOvulation && (
                      <span className="px-2 py-0.5 rounded bg-violet-600 text-white font-medium">
                        {ui.legendOvulation}
                      </span>
                    )}
                    {!selectedDay.isPeriod && !selectedDay.isFertile && !selectedDay.isOvulation && (
                      <span className="text-gray-500 dark:text-gray-400">
                        {ui.selectedDayNormal}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* 6-Cycle Forecast Table */}
            <div className="card p-5 flex flex-col gap-4">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-brand-500" />
                <span>{ui.tableTitle}</span>
              </h2>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                      <th className="py-2.5 pr-3 font-medium whitespace-nowrap">{ui.colCycle}</th>
                      <th className="py-2.5 px-3 font-medium whitespace-nowrap">
                        {ui.colPeriodRange}
                      </th>
                      <th className="py-2.5 px-3 font-medium whitespace-nowrap">
                        {ui.colFertileWindow}
                      </th>
                      <th className="py-2.5 px-3 font-medium whitespace-nowrap">
                        {ui.colOvulation}
                      </th>
                      <th className="py-2.5 pl-3 font-medium whitespace-nowrap">
                        {ui.colNextPeriod}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70">
                    {result.forecast.map(row => (
                      <tr
                        key={row.cycleNumber}
                        className={
                          row.isCurrentCycle
                            ? 'bg-brand-50/40 dark:bg-brand-950/15'
                            : 'hover:bg-gray-50/70 dark:hover:bg-gray-800/30'
                        }
                      >
                        <td className="py-3 pr-3 font-semibold text-gray-900 dark:text-gray-100 whitespace-nowrap">
                          {ui.cycleLabelRow(row.cycleNumber, row.isCurrentCycle)}
                        </td>
                        <td className="py-3 px-3 font-mono text-rose-700 dark:text-rose-300 whitespace-nowrap">
                          {row.periodStartDate.iso} ~ {row.periodEndDate.iso} ({result.periodDays}
                          {ui.daysUnit})
                        </td>
                        <td className="py-3 px-3 font-mono text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
                          {row.fertileStartDate.iso} ~ {row.fertileEndDate.iso}
                        </td>
                        <td className="py-3 px-3 font-mono font-semibold text-violet-600 dark:text-violet-400 whitespace-nowrap">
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
          <div className="card p-4 border-amber-300/80 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/25 text-xs text-amber-900 dark:text-amber-200 flex flex-col gap-2">
            <div className="font-semibold flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>{ui.disclaimerTitle}</span>
            </div>
            <ul className="list-disc pl-5 space-y-1 leading-relaxed">
              {ui.disclaimerItems.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="card p-4 bg-gray-50/70 dark:bg-gray-900/50 text-xs text-gray-600 dark:text-gray-400 flex flex-col gap-2">
            <div className="font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
              <Info className="w-4 h-4 text-brand-500" />
              <span>{ui.rulesTitle}</span>
            </div>
            <ul className="list-disc pl-5 space-y-1 leading-relaxed">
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
