import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  DEFAULT_TARGET_SLEEP_HOURS,
  DEFAULT_WEEKDAY_SLEEP_HOURS,
  DEFAULT_WEEKEND_SLEEP_HOURS,
  MAX_DAILY_SLEEP_HOURS,
  MAX_TARGET_SLEEP_HOURS,
  MIN_DAILY_SLEEP_HOURS,
  MIN_TARGET_SLEEP_HOURS,
  SLEEP_DEBT_PRESETS,
  buildWeekdayWeekendHours,
  calculateSleepDebt,
  isWeekendDayIndex,
  resizeDailyHours,
  splitMinutesToHm,
  validateWeekdayWeekendInputs,
  type DailySleepStatus,
  type SleepDebtErrorCode,
  type SleepDebtPreset,
  type SleepDebtSeverity,
  type SleepDebtWindowDays,
} from '../../lib/sleepDebtCalculator'
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BedDouble,
  CalendarDays,
  CheckCircle2,
  Clock,
  Info,
  Moon,
  RotateCcw,
  Sparkles,
} from 'lucide-react'

const TARGET_PRESETS = [7, 7.5, 8, 8.5, 9]

function createDefaultDailyStrings(windowDays: SleepDebtWindowDays = 7): string[] {
  return buildWeekdayWeekendHours(
    windowDays,
    DEFAULT_WEEKDAY_SLEEP_HOURS,
    DEFAULT_WEEKEND_SLEEP_HOURS
  ).map(h => String(h))
}

function parseInputNumber(raw: string): number {
  const trimmed = raw.trim()
  if (!trimmed) return Number.NaN
  return Number(trimmed)
}

export default function SleepDebtCalculator() {
  const { language } = useI18n()

  const [windowDays, setWindowDays] = useState<SleepDebtWindowDays>(7)
  const [targetInput, setTargetInput] = useState<string>(String(DEFAULT_TARGET_SLEEP_HOURS))
  const [weekdayFillInput, setWeekdayFillInput] = useState<string>(
    String(DEFAULT_WEEKDAY_SLEEP_HOURS)
  )
  const [weekendFillInput, setWeekendFillInput] = useState<string>(
    String(DEFAULT_WEEKEND_SLEEP_HOURS)
  )
  const [fillError, setFillError] = useState<boolean>(false)
  const [dailyInputs, setDailyInputs] = useState<string[]>(() => createDefaultDailyStrings(7))

  const parsedTarget = useMemo(() => parseInputNumber(targetInput), [targetInput])
  const parsedDaily = useMemo(() => dailyInputs.map(parseInputNumber), [dailyInputs])

  const result = useMemo(
    () =>
      calculateSleepDebt({
        targetHours: parsedTarget,
        dailyHours: parsedDaily,
        windowDays,
      }),
    [parsedTarget, parsedDaily, windowDays]
  )

  const ui = useMemo(() => {
    const formatHm = (minutes: number, lang: string) => {
      const { sign, hours, minutes: mins } = splitMinutesToHm(minutes)
      const prefix = sign < 0 ? '−' : ''
      if (lang === 'en-US') {
        if (hours === 0) return `${prefix}${mins}m`
        if (mins === 0) return `${prefix}${hours}h`
        return `${prefix}${hours}h ${mins}m`
      }
      if (lang === 'ja-JP') {
        if (hours === 0) return `${prefix}${mins}分`
        if (mins === 0) return `${prefix}${hours}時間`
        return `${prefix}${hours}時間${mins}分`
      }
      if (hours === 0) return `${prefix}${mins} 分钟`
      if (mins === 0) return `${prefix}${hours} 小时`
      return `${prefix}${hours} 小时 ${mins} 分钟`
    }

    if (language === 'en-US') {
      return {
        presetsTitle: 'Quick Presets',
        presetNames: {
          workaholic: 'Late-Night Workweek (6h / 9h)',
          mild_debt: 'Mild Weekday Deficit (7h / 8h)',
          severe_debt: 'Heavy Sleep Debt (5.5h / 7.5h)',
          balanced: 'Consistent 8h Schedule',
        } as Record<SleepDebtPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        windowLabel: 'Tracking Window',
        daysOption: (d: number) => `Past ${d} Days`,
        targetLabel: 'Nightly Sleep Target',
        hoursUnit: 'h',
        targetHint: `${MIN_TARGET_SLEEP_HOURS}–${MAX_TARGET_SLEEP_HOURS} h/night (adults typically 7–9 h)`,
        quickFillTitle: 'Weekday & Weekend Quick Fill',
        weekdayHoursLabel: 'Weekday (Mon–Fri)',
        weekendHoursLabel: 'Weekend (Sat–Sun)',
        applyFill: 'Apply to All Days',
        dailyInputsTitle: 'Daily Actual Sleep Duration',
        dailyInputsSubtitle: 'Edit each day individually or use weekday/weekend quick fill above',
        dayNames7: ['Day 1 (Mon)', 'Day 2 (Tue)', 'Day 3 (Wed)', 'Day 4 (Thu)', 'Day 5 (Fri)', 'Day 6 (Sat)', 'Day 7 (Sun)'],
        dayLabel: (idx: number) => {
          const week = Math.floor(idx / 7) + 1
          const dow = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][idx % 7]
          return windowDays === 7 ? `Day ${idx + 1} · ${dow}` : `W${week} · ${dow}`
        },
        weekdayBadge: 'Weekday',
        weekendBadge: 'Weekend',
        formatHm: (m: number) => formatHm(m, 'en-US'),
        cumulativeDebtLabel: 'Cumulative Sleep Debt',
        noDebtText: 'No Sleep Debt',
        surplusNote: (h: number, hm: string) => `Net surplus +${h} h (${hm})`,
        grossVsOffsetNote: (grossH: number, offsetH: number) =>
          `Gross deficit ${grossH} h − extra catch-up ${offsetH} h`,
        averageSleepLabel: 'Average Nightly Sleep',
        vsTargetDelta: (deltaH: number, deltaMin: number) =>
          deltaMin === 0
            ? 'On target'
            : `${deltaMin > 0 ? '+' : ''}${deltaH} h/night vs target`,
        targetMetLabel: 'Target-Met Days',
        daysMetOf: (met: number, total: number) => `${met} / ${total} days`,
        recoveryCardTitle: 'Recovery Plan (Extra Sleep Needed)',
        recovery30Title: '+30 min / night',
        recovery60Title: '+60 min / night',
        recoveryTargetNight: (h: number) => `Sleep ${h} h/night`,
        recoveryDays: (days: number, exact: number) =>
          days === 0
            ? '0 days (Already caught up)'
            : exact === days
              ? `${days} ${days === 1 ? 'night' : 'nights'}`
              : `${days} nights (≈ ${exact} d)`,
        recoveryInfeasible: 'Exceeds 24h/day limit',
        severityLabels: {
          none: 'Well Rested',
          mild: 'Mild Debt (< 4h)',
          moderate: 'Moderate Debt (4–10h)',
          severe: 'Severe Debt (≥ 10h)',
        } as Record<SleepDebtSeverity, string>,
        statusLabels: {
          surplus: 'Surplus',
          met: 'On Target',
          mild_deficit: 'Short',
          severe_deficit: 'Severe Deficit',
        } as Record<DailySleepStatus, string>,
        chartTitle: 'Daily Sleep vs. Target Chart',
        chartTargetLine: (h: number) => `Target (${h} h)`,
        chartMetBar: 'Met / Surplus',
        chartDeficitBar: 'Below Target',
        cycleLinkTitle: 'Plan Tonight’s Bedtime & Wake-Up Cycles',
        cycleLinkDesc:
          'Pair your recovery target with 90-minute sleep cycles to pick the best bedtime or alarm time.',
        cycleLinkButton: 'Open Sleep Cycle Calculator',
        healthTitle: 'Chronic Sleep Deprivation Health Notice & Disclaimer',
        healthParagraphs: [
          'Long-term sleep debt impairs focus, reaction speed, memory consolidation, and mood regulation, and is associated with elevated metabolic, immune, and cardiovascular risks.',
          'Recovery works best by adding 30–60 minutes of extra sleep consistently across several nights while keeping a steady wake-up time, rather than oversleeping heavily only on weekends (which causes social jetlag).',
          'Note: Severe chronic sleep loss cannot always be reversed 1:1 in a single weekend. This calculator is for personal sleep tracking and educational reference only—not medical advice. Consult a physician if you experience persistent insomnia, loud snoring, or excessive daytime sleepiness.',
        ],
        errors: {
          invalid_window_days: 'Tracking window must be 7 or 14 days.',
          invalid_target_sleep: `Nightly target sleep must be between ${MIN_TARGET_SLEEP_HOURS} and ${MAX_TARGET_SLEEP_HOURS} hours.`,
          invalid_entries_length: 'Daily sleep entries count does not match the selected window.',
          invalid_daily_sleep: (day?: number) =>
            day !== undefined
              ? `Day ${day + 1} sleep hours must be between ${MIN_DAILY_SLEEP_HOURS} and ${MAX_DAILY_SLEEP_HOURS} hours.`
              : `Each day's sleep hours must be between ${MIN_DAILY_SLEEP_HOURS} and ${MAX_DAILY_SLEEP_HOURS} hours.`,
          invalid_weekday_weekend_fill: `Quick-fill hours must be between ${MIN_DAILY_SLEEP_HOURS} and ${MAX_DAILY_SLEEP_HOURS} hours.`,
        },
        reportHeader: 'Sleep Debt & Recovery Report',
        reportWindow: 'Window',
        reportTarget: 'Target',
        reportDebt: 'Cumulative Debt',
        reportAvg: 'Average Sleep',
        reportMet: 'Target-Met Days',
        reportPlan30: 'Payoff (+30 min/night)',
        reportPlan60: 'Payoff (+60 min/night)',
        reportDaily: 'Daily Log',
      }
    }

    if (language === 'ja-JP') {
      return {
        presetsTitle: 'クイックプリセット',
        presetNames: {
          workaholic: '平日の夜更かし型 (6h / 9h)',
          mild_debt: '軽度の睡眠不足 (7h / 8h)',
          severe_debt: '深刻な睡眠負債 (5.5h / 7.5h)',
          balanced: '毎日8時間の規則的睡眠',
        } as Record<SleepDebtPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        windowLabel: '集計期間',
        daysOption: (d: number) => `過去 ${d} 日間`,
        targetLabel: '1晩の目標睡眠時間',
        hoursUnit: '時間',
        targetHint: `${MIN_TARGET_SLEEP_HOURS}〜${MAX_TARGET_SLEEP_HOURS} 時間（成人の目安は 7〜9 時間）`,
        quickFillTitle: '平日・週末の一括入力',
        weekdayHoursLabel: '平日（月〜金）',
        weekendHoursLabel: '週末（土日）',
        applyFill: '全日に反映',
        dailyInputsTitle: '日別の実睡眠時間',
        dailyInputsSubtitle: '各日を直接編集するか、上の平日・週末一括入力をご利用ください',
        dayLabel: (idx: number) => {
          const week = Math.floor(idx / 7) + 1
          const dow = ['月', '火', '水', '木', '金', '土', '日'][idx % 7]
          return windowDays === 7 ? `${idx + 1}日目 (${dow})` : `第${week}週 (${dow})`
        },
        weekdayBadge: '平日',
        weekendBadge: '週末',
        formatHm: (m: number) => formatHm(m, 'ja-JP'),
        cumulativeDebtLabel: '累積睡眠負債',
        noDebtText: '睡眠負債なし',
        surplusNote: (h: number, hm: string) => `合計 +${h} 時間 (${hm}) の余裕`,
        grossVsOffsetNote: (grossH: number, offsetH: number) =>
          `不足計 ${grossH} 時間 − 週末補填 ${offsetH} 時間`,
        averageSleepLabel: '1晩あたりの平均睡眠',
        vsTargetDelta: (deltaH: number, deltaMin: number) =>
          deltaMin === 0
            ? '目標どおり'
            : `目標比 ${deltaMin > 0 ? '+' : ''}${deltaH} 時間/晩`,
        targetMetLabel: '目標達成日の割合',
        daysMetOf: (met: number, total: number) => `${met} / ${total} 日`,
        recoveryCardTitle: '返済プラン（1晩あたりの追加睡眠）',
        recovery30Title: '毎晩 +30 分多く寝る',
        recovery60Title: '毎晩 +60 分多く寝る',
        recoveryTargetNight: (h: number) => `目標 ${h} 時間/晩`,
        recoveryDays: (days: number, exact: number) =>
          days === 0
            ? '0 日（負債なし）'
            : exact === days
              ? `${days} 日間`
              : `${days} 日間（約 ${exact} 日）`,
        recoveryInfeasible: '1日24時間の上限を超えます',
        severityLabels: {
          none: '良好（負債なし）',
          mild: '軽度（4時間未満）',
          moderate: '中程度（4〜10時間）',
          severe: '重度（10時間以上）',
        } as Record<SleepDebtSeverity, string>,
        statusLabels: {
          surplus: '余裕あり',
          met: '達成',
          mild_deficit: 'やや不足',
          severe_deficit: '大幅不足',
        } as Record<DailySleepStatus, string>,
        chartTitle: '日別睡眠時間と目標ライン',
        chartTargetLine: (h: number) => `目標 (${h} 時間)`,
        chartMetBar: '達成・余裕',
        chartDeficitBar: '目標未満',
        cycleLinkTitle: '今夜の就寝・起床タイミングを計画する',
        cycleLinkDesc:
          '返済計画で増やす睡眠時間にあわせて、90分睡眠サイクル計算機で起きやすい時刻を確認できます。',
        cycleLinkButton: '睡眠サイクル計算機を開く',
        healthTitle: '慢性的な睡眠不足に関する健康上の注意・免責事項',
        healthParagraphs: [
          '慢性的な睡眠不足が続くと、集中力・反応速度・記憶の定着・感情コントロールが低下し、代謝や免疫機能、心血管系への負担が高まる恐れがあります。',
          '週末だけの極端な寝だめは体内時計の乱れ（ソーシャル・ジェットラグ）を招きやすいため、起床時刻を大きくずらさず、毎晩 30〜60 分ずつ早めに就寝して返済する方法が推奨されます。',
          'ご注意：長期の深刻な睡眠負債は、短期間で単純に1対1で返済できるとは限りません。本ツールの算出結果は生活リズム把握のための参考値であり、医療診断の代替にはなりません。慢性の不眠や強いいびき、日中の強い眠気がある場合は医療機関へご相談ください。',
        ],
        errors: {
          invalid_window_days: '集計期間は 7 日または 14 日を選択してください。',
          invalid_target_sleep: `目標睡眠時間は ${MIN_TARGET_SLEEP_HOURS}〜${MAX_TARGET_SLEEP_HOURS} 時間の範囲で入力してください。`,
          invalid_entries_length: '日別データ数が選択した期間と一致しません。',
          invalid_daily_sleep: (day?: number) =>
            day !== undefined
              ? `${day + 1}日目の睡眠時間は ${MIN_DAILY_SLEEP_HOURS}〜${MAX_DAILY_SLEEP_HOURS} 時間の範囲で入力してください。`
              : `各日の睡眠時間は ${MIN_DAILY_SLEEP_HOURS}〜${MAX_DAILY_SLEEP_HOURS} 時間の範囲で入力してください。`,
          invalid_weekday_weekend_fill: `一括入力の時間は ${MIN_DAILY_SLEEP_HOURS}〜${MAX_DAILY_SLEEP_HOURS} 時間の範囲で入力してください。`,
        },
        reportHeader: '睡眠負債・リカバリー計画レポート',
        reportWindow: '集計期間',
        reportTarget: '目標睡眠',
        reportDebt: '累積睡眠負債',
        reportAvg: '平均睡眠時間',
        reportMet: '目標達成率',
        reportPlan30: '返済日数 (+30分/晩)',
        reportPlan60: '返済日数 (+60分/晩)',
        reportDaily: '日別記録',
      }
    }

    return {
      presetsTitle: '快捷场景预设',
      presetNames: {
        workaholic: '打工人熬夜周 (6h / 9h)',
        mild_debt: '轻度欠睡周 (7h / 8h)',
        severe_debt: '严重睡眠债 (5.5h / 7.5h)',
        balanced: '规律作息 (每日 8h)',
      } as Record<SleepDebtPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      windowLabel: '统计周期',
      daysOption: (d: number) => `过去 ${d} 天`,
      targetLabel: '每晚目标睡眠时长',
      hoursUnit: '小时',
      targetHint: `${MIN_TARGET_SLEEP_HOURS}–${MAX_TARGET_SLEEP_HOURS} 小时/晚（成年人通常建议 7–9 小时）`,
      quickFillTitle: '工作日 / 周末快捷填充',
      weekdayHoursLabel: '工作日（周一至五）',
      weekendHoursLabel: '周末（周六、周日）',
      applyFill: '一键填充全部天数',
      dailyInputsTitle: '逐日实际睡眠时长',
      dailyInputsSubtitle: '可逐天微调每天睡眠小时数，或使用上方工作日/周末快捷填充',
      dayLabel: (idx: number) => {
        const week = Math.floor(idx / 7) + 1
        const dow = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'][idx % 7]
        return windowDays === 7 ? `第 ${idx + 1} 天 · ${dow}` : `第${week}周 · ${dow}`
      },
      weekdayBadge: '工作日',
      weekendBadge: '周末',
      formatHm: (m: number) => formatHm(m, 'zh-CN'),
      cumulativeDebtLabel: '累计睡眠债',
      noDebtText: '暂无睡眠债',
      surplusNote: (h: number, hm: string) => `周期净盈余 +${h} 小时（${hm}）`,
      grossVsOffsetNote: (grossH: number, offsetH: number) =>
        `累计少睡 ${grossH} 小时 − 盈余抵扣 ${offsetH} 小时`,
      averageSleepLabel: '平均每晚睡眠',
      vsTargetDelta: (deltaH: number, deltaMin: number) =>
        deltaMin === 0
          ? '恰好达到每晚目标'
          : `较目标 ${deltaMin > 0 ? '+' : ''}${deltaH} 小时/晚`,
      targetMetLabel: '达标天数占比',
      daysMetOf: (met: number, total: number) => `${met} / ${total} 天`,
      recoveryCardTitle: '补觉还清计划（所需天数）',
      recovery30Title: '每晚多睡 30 分钟',
      recovery60Title: '每晚多睡 60 分钟',
      recoveryTargetNight: (h: number) => `每晚睡 ${h} 小时`,
      recoveryDays: (days: number, exact: number) =>
        days === 0
          ? '0 天（无需补觉）'
          : exact === days
            ? `${days} 天`
            : `${days} 天（约 ${exact} 晚）`,
      recoveryInfeasible: '超出单日 24 小时上限',
      severityLabels: {
        none: '睡眠充足',
        mild: '轻度睡眠债（< 4h）',
        moderate: '中度睡眠债（4–10h）',
        severe: '重度睡眠债（≥ 10h）',
      } as Record<SleepDebtSeverity, string>,
      statusLabels: {
        surplus: '超出目标',
        met: '已达标',
        mild_deficit: '略不足',
        severe_deficit: '严重不足',
      } as Record<DailySleepStatus, string>,
      chartTitle: '每日实际睡眠 vs 目标睡眠对比图',
      chartTargetLine: (h: number) => `目标线 (${h} h)`,
      chartMetBar: '达标 / 盈余',
      chartDeficitBar: '未达标',
      cycleLinkTitle: '结合睡眠周期，安排今晚入睡时间',
      cycleLinkDesc:
        '确定每晚需要多睡 30 或 60 分钟后，可前往睡眠周期计算器按 90 分钟周期挑选最佳上床或起床时间。',
      cycleLinkButton: '打开睡眠周期计算器',
      healthTitle: '长期睡眠不足健康提示与免责声明',
      healthParagraphs: [
        '长期睡眠不足（持续累积睡眠债）会显著削弱注意力、反应速度、记忆巩固与情绪稳定性，并可能增加代谢紊乱、免疫力下降及心血管疾病风险。',
        '科学补觉建议保持规律起床时间，通过连续多晚每晚提前入睡 30–60 分钟逐步偿还欠睡；尽量避免仅靠周末大幅赖床（容易引发“社会性时差”，扰乱昼夜节律）。',
        '仅供参考声明：严重或长期慢性睡眠剥夺并非总能按 1:1 在短时间内完全补回。本工具计算结果仅用于个人作息参考与科普测算，不能替代医生诊断或专业医疗建议；若长期存在失眠、打鼾呼吸暂停或白天严重嗜睡，请及时就医。',
      ],
      errors: {
        invalid_window_days: '统计天数仅支持 7 天或 14 天。',
        invalid_target_sleep: `每晚目标睡眠时长需在 ${MIN_TARGET_SLEEP_HOURS}–${MAX_TARGET_SLEEP_HOURS} 小时之间。`,
        invalid_entries_length: '每日记录数量与当前统计天数不一致。',
        invalid_daily_sleep: (day?: number) =>
          day !== undefined
            ? `第 ${day + 1} 天的睡眠时长非法：单日需在 ${MIN_DAILY_SLEEP_HOURS}–${MAX_DAILY_SLEEP_HOURS} 小时之间。`
            : `每日睡眠时长需在 ${MIN_DAILY_SLEEP_HOURS}–${MAX_DAILY_SLEEP_HOURS} 小时之间。`,
        invalid_weekday_weekend_fill: `快捷填充时长需在 ${MIN_DAILY_SLEEP_HOURS}–${MAX_DAILY_SLEEP_HOURS} 小时之间。`,
      },
      reportHeader: '睡眠债与补觉计划报告',
      reportWindow: '统计周期',
      reportTarget: '每晚目标',
      reportDebt: '累计睡眠债',
      reportAvg: '平均睡眠',
      reportMet: '达标天数',
      reportPlan30: '每晚多睡 30 分钟还清',
      reportPlan60: '每晚多睡 60 分钟还清',
      reportDaily: '逐日明细',
    }
  }, [language, windowDays])

  const handleWindowChange = (nextDays: SleepDebtWindowDays) => {
    if (nextDays === windowDays) return
    setWindowDays(nextDays)
    setDailyInputs(prev => {
      const numeric = prev.map(v => {
        const n = Number(v)
        return Number.isFinite(n) && n >= MIN_DAILY_SLEEP_HOURS && n <= MAX_DAILY_SLEEP_HOURS
          ? n
          : DEFAULT_TARGET_SLEEP_HOURS
      })
      return resizeDailyHours(numeric, nextDays).map(h => String(h))
    })
  }

  const handleApplyPreset = (preset: SleepDebtPreset) => {
    setWindowDays(preset.windowDays)
    setTargetInput(String(preset.targetHours))
    setWeekdayFillInput(String(preset.weekdayHours))
    setWeekendFillInput(String(preset.weekendHours))
    setFillError(false)
    setDailyInputs(
      buildWeekdayWeekendHours(
        preset.windowDays,
        preset.weekdayHours,
        preset.weekendHours
      ).map(h => String(h))
    )
  }

  const handleReset = () => {
    setWindowDays(7)
    setTargetInput(String(DEFAULT_TARGET_SLEEP_HOURS))
    setWeekdayFillInput(String(DEFAULT_WEEKDAY_SLEEP_HOURS))
    setWeekendFillInput(String(DEFAULT_WEEKEND_SLEEP_HOURS))
    setFillError(false)
    setDailyInputs(createDefaultDailyStrings(7))
  }

  const handleApplyWeekdayWeekendFill = () => {
    const wd = parseInputNumber(weekdayFillInput)
    const we = parseInputNumber(weekendFillInput)
    if (!validateWeekdayWeekendInputs(wd, we)) {
      setFillError(true)
      return
    }
    setFillError(false)
    setDailyInputs(buildWeekdayWeekendHours(windowDays, wd, we).map(h => String(h)))
  }

  const handleDailyChange = (idx: number, value: string) => {
    setDailyInputs(prev => prev.map((v, i) => (i === idx ? value : v)))
  }

  const handleDailyStep = (idx: number, delta: number) => {
    setDailyInputs(prev =>
      prev.map((v, i) => {
        if (i !== idx) return v
        const current = Number(v)
        const base = Number.isFinite(current) ? current : DEFAULT_TARGET_SLEEP_HOURS
        const next = Math.min(MAX_DAILY_SLEEP_HOURS, Math.max(MIN_DAILY_SLEEP_HOURS, Number((base + delta).toFixed(2))))
        return String(next)
      })
    )
  }

  const severityStyle = (severity: SleepDebtSeverity) => {
    switch (severity) {
      case 'none':
        return {
          badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
          value: 'text-emerald-600 dark:text-emerald-400',
        }
      case 'mild':
        return {
          badge: 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300 border-amber-200 dark:border-amber-800',
          value: 'text-amber-600 dark:text-amber-400',
        }
      case 'moderate':
        return {
          badge: 'bg-orange-100 text-orange-800 dark:bg-orange-900/60 dark:text-orange-300 border-orange-200 dark:border-orange-800',
          value: 'text-orange-600 dark:text-orange-400',
        }
      case 'severe':
        return {
          badge: 'bg-rose-100 text-rose-800 dark:bg-rose-900/60 dark:text-rose-300 border-rose-200 dark:border-rose-800',
          value: 'text-rose-600 dark:text-rose-400',
        }
    }
  }

  const copyReportText = useMemo(() => {
    if (!result.ok) return ''
    const debtStr =
      result.cumulativeDebtMinutes > 0
        ? `${result.cumulativeDebtHours} ${ui.hoursUnit} (${ui.formatHm(result.cumulativeDebtMinutes)})`
        : ui.noDebtText
    const lines = [
      ui.reportHeader,
      `${ui.reportWindow}: ${ui.daysOption(result.windowDays)}`,
      `${ui.reportTarget}: ${result.targetHours} ${ui.hoursUnit}`,
      `${ui.reportDebt}: ${debtStr} [${ui.severityLabels[result.severity]}]`,
      `${ui.reportAvg}: ${result.averageSleepHours} ${ui.hoursUnit} (${ui.formatHm(result.averageSleepMinutes)})`,
      `${ui.reportMet}: ${ui.daysMetOf(result.targetMetDays, result.windowDays)} (${result.targetMetPercent}%)`,
      `${ui.reportPlan30}: ${ui.recoveryDays(result.recovery30Min.daysRequired, result.recovery30Min.exactDays)} (${ui.recoveryTargetNight(result.recovery30Min.nightlySleepHours)})`,
      `${ui.reportPlan60}: ${ui.recoveryDays(result.recovery60Min.daysRequired, result.recovery60Min.exactDays)} (${ui.recoveryTargetNight(result.recovery60Min.nightlySleepHours)})`,
      `${ui.reportDaily}:`,
      ...result.daily.map(d => {
        const sign = d.deltaMinutes > 0 ? '+' : ''
        return `  - ${ui.dayLabel(d.dayIndex)}: ${d.actualHours} ${ui.hoursUnit} (${sign}${d.deltaHours} ${ui.hoursUnit})`
      }),
    ]
    return lines.join('\n')
  }, [result, ui])

  const errorMessage = useMemo(() => {
    if (fillError) return ui.errors.invalid_weekday_weekend_fill
    if (!('error' in result)) return null
    if (result.error === 'invalid_daily_sleep') {
      return ui.errors.invalid_daily_sleep(result.invalidDayIndex)
    }
    return ui.errors[result.error as Exclude<SleepDebtErrorCode, 'invalid_daily_sleep'>]
  }, [fillError, result, ui])

  const chartConfig = useMemo(() => {
    if (!result.ok) return null
    const maxActual = Math.max(...result.daily.map(d => d.actualHours), result.targetHours, 10)
    const yMax = Math.min(MAX_DAILY_SLEEP_HOURS, Math.max(10, Math.ceil(maxActual + 1)))
    const svgWidth = 720
    const svgHeight = 230
    const padLeft = 36
    const padRight = 16
    const padTop = 20
    const padBottom = 38
    const plotWidth = svgWidth - padLeft - padRight
    const plotHeight = svgHeight - padTop - padBottom
    const slotWidth = plotWidth / result.daily.length
    const barWidth = Math.min(34, Math.max(14, slotWidth * 0.56))
    const targetY = padTop + plotHeight * (1 - result.targetHours / yMax)
    const ticks = Array.from({ length: 5 }, (_, i) => Number(((yMax * i) / 4).toFixed(1)))

    return {
      yMax,
      svgWidth,
      svgHeight,
      padLeft,
      padRight,
      padTop,
      padBottom,
      plotWidth,
      plotHeight,
      slotWidth,
      barWidth,
      targetY,
      ticks,
    }
  }, [result])

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Top Action Bar: Presets, Reset, Copy */}
        <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 flex items-center gap-1.5 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-brand-500" />
              <span>{ui.presetsTitle}:</span>
            </span>
            {SLEEP_DEBT_PRESETS.map(preset => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleApplyPreset(preset)}
                className="px-2.5 py-1 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-brand-400 dark:hover:border-brand-500 hover:bg-brand-50/60 dark:hover:bg-brand-950/30 transition-colors"
              >
                {ui.presetNames[preset.id]}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="btn-secondary btn-sm"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{ui.reset}</span>
            </button>
            <CopyButton
              text={copyReportText}
              label={ui.copyReport}
              className="border border-gray-200 dark:border-gray-700"
            />
          </div>
        </div>

        {/* Configuration Card */}
        <div className="card p-5 sm:p-6 flex flex-col gap-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Target Sleep */}
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="sleep-debt-target"
                  className="label text-xs flex items-center gap-1.5 mb-0"
                >
                  <Moon className="w-3.5 h-3.5 text-brand-500" />
                  <span>{ui.targetLabel}</span>
                </label>

                <div className="inline-flex p-0.5 rounded-lg bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                  {([7, 14] as SleepDebtWindowDays[]).map(days => (
                    <button
                      key={days}
                      type="button"
                      onClick={() => handleWindowChange(days)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                        windowDays === days
                          ? 'bg-white dark:bg-gray-900 text-brand-600 dark:text-brand-400 shadow-sm'
                          : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                      }`}
                    >
                      {ui.daysOption(days)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <input
                  aria-label={ui.targetLabel}
                  type="range"
                  min={4}
                  max={12}
                  step={0.5}
                  value={
                    Number.isFinite(parsedTarget)
                      ? Math.min(12, Math.max(4, parsedTarget))
                      : DEFAULT_TARGET_SLEEP_HOURS
                  }
                  onChange={e => setTargetInput(e.target.value)}
                  className="flex-1 accent-brand-500 cursor-pointer"
                />
                <div className="flex items-center gap-1.5 shrink-0">
                  <input
                    id="sleep-debt-target"
                    type="number"
                    min={MIN_TARGET_SLEEP_HOURS}
                    max={MAX_TARGET_SLEEP_HOURS}
                    step={0.5}
                    value={targetInput}
                    onChange={e => setTargetInput(e.target.value)}
                    className="input-field font-mono text-sm w-20 text-center font-semibold"
                  />
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {ui.hoursUnit}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.targetHint}
                </span>
                <div className="flex items-center gap-1">
                  {TARGET_PRESETS.map(presetH => (
                    <button
                      key={presetH}
                      type="button"
                      onClick={() => setTargetInput(String(presetH))}
                      className={`px-2 py-0.5 rounded-md text-xs font-mono border transition-colors ${
                        parsedTarget === presetH
                          ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400 font-semibold'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-600'
                      }`}
                    >
                      {presetH}h
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Weekday / Weekend Quick Fill */}
            <div className="flex flex-col gap-2.5 p-3.5 rounded-xl bg-gray-50/80 dark:bg-gray-800/40 border border-gray-200/80 dark:border-gray-800">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-gray-700 dark:text-gray-200 flex items-center gap-1.5">
                  <CalendarDays className="w-3.5 h-3.5 text-brand-500" />
                  <span>{ui.quickFillTitle}</span>
                </span>
                <button
                  type="button"
                  onClick={handleApplyWeekdayWeekendFill}
                  className="btn-primary btn-sm"
                >
                  {ui.applyFill}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="sleep-debt-weekday-fill"
                    className="text-xs text-gray-600 dark:text-gray-400"
                  >
                    {ui.weekdayHoursLabel}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="sleep-debt-weekday-fill"
                      type="number"
                      min={MIN_DAILY_SLEEP_HOURS}
                      max={MAX_DAILY_SLEEP_HOURS}
                      step={0.5}
                      value={weekdayFillInput}
                      onChange={e => {
                        setWeekdayFillInput(e.target.value)
                        setFillError(false)
                      }}
                      className="input-field font-mono text-sm"
                    />
                    <span className="text-xs text-gray-500 dark:text-gray-400 shrink-0">
                      {ui.hoursUnit}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="sleep-debt-weekend-fill"
                    className="text-xs text-gray-600 dark:text-gray-400"
                  >
                    {ui.weekendHoursLabel}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="sleep-debt-weekend-fill"
                      type="number"
                      min={MIN_DAILY_SLEEP_HOURS}
                      max={MAX_DAILY_SLEEP_HOURS}
                      step={0.5}
                      value={weekendFillInput}
                      onChange={e => {
                        setWeekendFillInput(e.target.value)
                        setFillError(false)
                      }}
                      className="input-field font-mono text-sm"
                    />
                    <span className="text-xs text-gray-500 dark:text-gray-400 shrink-0">
                      {ui.hoursUnit}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Daily Inputs Grid */}
          <div className="pt-4 border-t border-gray-100 dark:border-gray-800 flex flex-col gap-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                <BedDouble className="w-4 h-4 text-brand-500" />
                <span>{ui.dailyInputsTitle}</span>
              </h2>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {ui.dailyInputsSubtitle}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2.5">
              {dailyInputs.map((val, idx) => {
                const isWeekend = isWeekendDayIndex(idx)
                const num = parseInputNumber(val)
                const isInvalid =
                  !Number.isFinite(num) ||
                  num < MIN_DAILY_SLEEP_HOURS ||
                  num > MAX_DAILY_SLEEP_HOURS
                const daySummary = result.ok ? result.daily[idx] : null

                return (
                  <div
                    key={idx}
                    className={`rounded-xl border p-2.5 flex flex-col gap-2 transition-colors ${
                      isInvalid
                        ? 'border-red-300 dark:border-red-800 bg-red-50/60 dark:bg-red-950/20'
                        : isWeekend
                          ? 'border-indigo-200/80 dark:border-indigo-900/60 bg-indigo-50/40 dark:bg-indigo-950/20'
                          : 'border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-medium text-gray-700 dark:text-gray-300 truncate">
                        {ui.dayLabel(idx)}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-medium shrink-0 ${
                          isWeekend
                            ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-300'
                            : 'bg-gray-200/70 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                        }`}
                      >
                        {isWeekend ? ui.weekendBadge : ui.weekdayBadge}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label="-0.5h"
                        onClick={() => handleDailyStep(idx, -0.5)}
                        className="w-7 h-8 rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs font-mono text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 shrink-0"
                      >
                        −
                      </button>
                      <input
                        aria-label={ui.dayLabel(idx)}
                        type="number"
                        min={MIN_DAILY_SLEEP_HOURS}
                        max={MAX_DAILY_SLEEP_HOURS}
                        step={0.5}
                        value={val}
                        onChange={e => handleDailyChange(idx, e.target.value)}
                        className={`input-field font-mono text-sm text-center px-1.5 py-1 h-8 ${
                          isInvalid ? 'border-red-400 focus:border-red-500' : ''
                        }`}
                      />
                      <button
                        type="button"
                        aria-label="+0.5h"
                        onClick={() => handleDailyStep(idx, 0.5)}
                        className="w-7 h-8 rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs font-mono text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 shrink-0"
                      >
                        +
                      </button>
                    </div>

                    {daySummary && (
                      <div className="flex items-center justify-between text-[11px]">
                        <span
                          className={`font-mono font-medium ${
                            daySummary.deltaMinutes >= 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {daySummary.deltaMinutes > 0 ? '+' : ''}
                          {daySummary.deltaHours}h
                        </span>
                        <span className="text-gray-500 dark:text-gray-400">
                          {ui.statusLabels[daySummary.status]}
                        </span>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div
            role="alert"
            className="card p-4 border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 flex items-start gap-2.5 text-sm text-red-700 dark:text-red-300"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Results Dashboard */}
        {result.ok && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Cumulative Sleep Debt */}
              <div className="card p-4 flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {ui.cumulativeDebtLabel}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${severityStyle(result.severity).badge}`}
                  >
                    {ui.severityLabels[result.severity]}
                  </span>
                </div>
                <div className={`text-2xl sm:text-3xl font-bold font-mono ${severityStyle(result.severity).value}`}>
                  {result.cumulativeDebtMinutes > 0
                    ? `${result.cumulativeDebtHours} ${ui.hoursUnit}`
                    : ui.noDebtText}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {result.cumulativeDebtMinutes > 0 ? (
                    <>
                      <span>{ui.formatHm(result.cumulativeDebtMinutes)}</span>
                      {result.totalSurplusOffsetMinutes > 0 && (
                        <div className="mt-0.5 text-[11px] text-gray-400 dark:text-gray-500">
                          {ui.grossVsOffsetNote(
                            result.grossDeficitHours,
                            result.totalSurplusOffsetHours
                          )}
                        </div>
                      )}
                    </>
                  ) : (
                    <span>
                      {result.netSurplusMinutes > 0
                        ? ui.surplusNote(
                            result.netSurplusHours,
                            ui.formatHm(result.netSurplusMinutes)
                          )
                        : ui.severityLabels.none}
                    </span>
                  )}
                </div>
              </div>

              {/* Average Nightly Sleep */}
              <div className="card p-4 flex flex-col justify-between gap-2">
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.averageSleepLabel}
                </span>
                <div className="text-2xl sm:text-3xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  {result.averageSleepHours} {ui.hoursUnit}
                </div>
                <div className="text-xs flex flex-col gap-0.5">
                  <span className="text-gray-500 dark:text-gray-400">
                    {ui.formatHm(result.averageSleepMinutes)}
                  </span>
                  <span
                    className={
                      result.averageDeltaMinutes >= 0
                        ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                        : 'text-rose-600 dark:text-rose-400 font-medium'
                    }
                  >
                    {ui.vsTargetDelta(result.averageDeltaHours, result.averageDeltaMinutes)}
                  </span>
                </div>
              </div>

              {/* Target Met Ratio */}
              <div className="card p-4 flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {ui.targetMetLabel}
                  </span>
                  <CheckCircle2 className="w-4 h-4 text-brand-500 shrink-0" />
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl sm:text-3xl font-bold font-mono text-gray-900 dark:text-gray-100">
                    {result.targetMetPercent}%
                  </span>
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {ui.daysMetOf(result.targetMetDays, result.windowDays)}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-brand-500 transition-all duration-300"
                    style={{ width: `${result.targetMetPercent}%` }}
                  />
                </div>
              </div>

              {/* Recovery Plan (+30 / +60 min) */}
              <div className="card p-4 flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {ui.recoveryCardTitle}
                  </span>
                  <Clock className="w-4 h-4 text-brand-500 shrink-0" />
                </div>
                <div className="flex flex-col gap-2 text-xs">
                  <div className="p-2 rounded-lg bg-brand-50/70 dark:bg-brand-950/30 border border-brand-200/70 dark:border-brand-900/50">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        {ui.recovery30Title}
                      </span>
                      <span className="text-[11px] font-mono text-gray-500 dark:text-gray-400">
                        {ui.recoveryTargetNight(result.recovery30Min.nightlySleepHours)}
                      </span>
                    </div>
                    <div className="mt-0.5 text-sm font-bold font-mono text-brand-700 dark:text-brand-300">
                      {result.recovery30Min.feasible
                        ? ui.recoveryDays(
                            result.recovery30Min.daysRequired,
                            result.recovery30Min.exactDays
                          )
                        : ui.recoveryInfeasible}
                    </div>
                  </div>

                  <div className="p-2 rounded-lg bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-900/50">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        {ui.recovery60Title}
                      </span>
                      <span className="text-[11px] font-mono text-gray-500 dark:text-gray-400">
                        {ui.recoveryTargetNight(result.recovery60Min.nightlySleepHours)}
                      </span>
                    </div>
                    <div className="mt-0.5 text-sm font-bold font-mono text-indigo-700 dark:text-indigo-300">
                      {result.recovery60Min.feasible
                        ? ui.recoveryDays(
                            result.recovery60Min.daysRequired,
                            result.recovery60Min.exactDays
                          )
                        : ui.recoveryInfeasible}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Daily Comparison Chart */}
            {chartConfig && (
              <div className="card p-5 sm:p-6 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {ui.chartTitle}
                  </h2>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-gray-600 dark:text-gray-300">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                      <span>{ui.chartMetBar}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" />
                      <span>{ui.chartDeficitBar}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-4 border-t-2 border-dashed border-brand-500" />
                      <span>{ui.chartTargetLine(result.targetHours)}</span>
                    </span>
                  </div>
                </div>

                <div className="w-full overflow-x-auto">
                  <svg
                    viewBox={`0 0 ${chartConfig.svgWidth} ${chartConfig.svgHeight}`}
                    className="w-full min-w-[460px] h-auto"
                    role="img"
                    aria-label={ui.chartTitle}
                  >
                    {/* Horizontal grid lines */}
                    {chartConfig.ticks.map((tick, idx) => {
                      const y =
                        chartConfig.padTop +
                        chartConfig.plotHeight * (1 - tick / chartConfig.yMax)
                      return (
                        <g key={idx}>
                          <line
                            x1={chartConfig.padLeft}
                            y1={y}
                            x2={chartConfig.svgWidth - chartConfig.padRight}
                            y2={y}
                            className="stroke-gray-200 dark:stroke-gray-800"
                            strokeWidth="1"
                          />
                          <text
                            x={chartConfig.padLeft - 6}
                            y={y + 4}
                            textAnchor="end"
                            className="fill-gray-400 dark:fill-gray-500 text-[10px] font-mono"
                          >
                            {tick}h
                          </text>
                        </g>
                      )
                    })}

                    {/* Bars */}
                    {result.daily.map((d, idx) => {
                      const barHeight =
                        (d.actualHours / chartConfig.yMax) * chartConfig.plotHeight
                      const x =
                        chartConfig.padLeft +
                        idx * chartConfig.slotWidth +
                        (chartConfig.slotWidth - chartConfig.barWidth) / 2
                      const y = chartConfig.padTop + chartConfig.plotHeight - barHeight
                      const met = d.actualMinutes >= d.targetMinutes

                      return (
                        <g key={d.dayIndex}>
                          <rect
                            x={x}
                            y={y}
                            width={chartConfig.barWidth}
                            height={Math.max(2, barHeight)}
                            rx={4}
                            className={
                              met
                                ? 'fill-emerald-500/85 dark:fill-emerald-400/85'
                                : 'fill-rose-500/85 dark:fill-rose-400/85'
                            }
                          />
                          <text
                            x={x + chartConfig.barWidth / 2}
                            y={Math.max(12, y - 5)}
                            textAnchor="middle"
                            className="fill-gray-600 dark:fill-gray-300 text-[10px] font-mono"
                          >
                            {d.actualHours}
                          </text>
                          <text
                            x={x + chartConfig.barWidth / 2}
                            y={chartConfig.svgHeight - 14}
                            textAnchor="middle"
                            className="fill-gray-500 dark:fill-gray-400 text-[10px]"
                          >
                            {windowDays === 7 ? `D${d.dayNumber}` : `${d.dayNumber}`}
                          </text>
                        </g>
                      )
                    })}

                    {/* Target dashed reference line */}
                    <line
                      x1={chartConfig.padLeft}
                      y1={chartConfig.targetY}
                      x2={chartConfig.svgWidth - chartConfig.padRight}
                      y2={chartConfig.targetY}
                      className="stroke-brand-500"
                      strokeWidth="2"
                      strokeDasharray="6 4"
                    />
                  </svg>
                </div>
              </div>
            )}
          </>
        )}

        {/* Complementary link to Sleep Cycle Calculator */}
        <div className="card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 bg-brand-50/40 dark:bg-brand-950/20 border-brand-200/70 dark:border-brand-900/50">
          <div className="flex items-start gap-3">
            <Moon className="w-5 h-5 text-brand-500 mt-0.5 shrink-0" />
            <div>
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.cycleLinkTitle}
              </h2>
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">
                {ui.cycleLinkDesc}
              </p>
            </div>
          </div>
          <Link
            to="/misc/sleep-cycle-calculator"
            className="btn-primary btn-sm shrink-0"
          >
            <span>{ui.cycleLinkButton}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Health Notice & Disclaimer */}
        <div className="card p-5 sm:p-6 flex flex-col gap-3">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
            <span>{ui.healthTitle}</span>
          </h2>
          <div className="space-y-2 text-xs sm:text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
            {ui.healthParagraphs.map((paragraph, idx) => (
              <p key={idx} className="flex items-start gap-2">
                <Info className="w-3.5 h-3.5 text-gray-400 mt-1 shrink-0" />
                <span>{paragraph}</span>
              </p>
            ))}
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
