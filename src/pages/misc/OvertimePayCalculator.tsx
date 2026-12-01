import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  calculateOvertimePay,
  DAILY_WORKING_HOURS,
  HOLIDAY_MULTIPLIER,
  MONTHLY_WORKING_DAYS,
  MONTHLY_WORKING_HOURS,
  WEEKDAY_MULTIPLIER,
  WEEKEND_MULTIPLIER,
  type OvertimePayErrorCode,
  type WageInputMode,
} from '../../lib/overtimePayCalculator'
import {
  AlertCircle,
  CalendarCheck,
  Clock,
  Info,
  Scale,
  Trash2,
  Wallet,
} from 'lucide-react'

const QUICK_MONTHLY_SALARIES = [6000, 10000, 15000, 25000]
const QUICK_HOURLY_WAGES = [30, 50, 80, 120]

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatTrim(value: number): string {
  if (!Number.isFinite(value)) return '0'
  return String(Number(value.toFixed(2)))
}

export default function OvertimePayCalculator() {
  const { language } = useI18n()

  const [wageMode, setWageMode] = useState<WageInputMode>('monthly')
  const [monthlySalary, setMonthlySalary] = useState<string>('10000')
  const [hourlyWage, setHourlyWage] = useState<string>('60')
  const [weekdayHours, setWeekdayHours] = useState<string>('10')
  const [weekendHours, setWeekendHours] = useState<string>('8')
  const [holidayHours, setHolidayHours] = useState<string>('0')
  const [compLeaveWeekend, setCompLeaveWeekend] = useState<boolean>(false)

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        inputTitle: 'Salary & Overtime Hours',
        modeMonthly: 'Monthly Salary',
        modeHourly: 'Hourly Wage',
        monthlySalaryLabel: 'Monthly Base Salary (CNY)',
        monthlySalaryPlaceholder: 'e.g. 10000',
        hourlyWageLabel: 'Hourly Wage (CNY/h)',
        hourlyWagePlaceholder: 'e.g. 60',
        quickPresets: 'Quick Presets',
        monthlyFormulaHint: `Hourly wage = Monthly salary ÷ ${MONTHLY_WORKING_DAYS} days ÷ ${DAILY_WORKING_HOURS} h (${MONTHLY_WORKING_HOURS} h/mo)`,
        hourlyFormulaHint: `Equivalent monthly base = Hourly wage × ${MONTHLY_WORKING_DAYS} days × ${DAILY_WORKING_HOURS} h (${MONTHLY_WORKING_HOURS} h/mo)`,
        hoursSectionTitle: 'Overtime Hours by Category',
        weekdayLabel: 'Weekday Overtime (h)',
        weekdayBadge: '1.5×',
        weekdayHint: 'Extended workdays',
        weekendLabel: 'Rest Day / Weekend (h)',
        weekendBadge: '2×',
        weekendHint: 'Sat/Sun without comp leave',
        holidayLabel: 'Statutory Holiday (h)',
        holidayBadge: '3×',
        holidayHint: 'Cannot be replaced by leave',
        compLeaveTitle: 'Offset Rest-Day Overtime with Compensatory Leave',
        compLeaveDesc:
          'When enabled, rest-day overtime hours are recorded as compensatory time-off instead of 2× overtime pay (weekday and statutory holiday overtime still require pay).',
        compLeaveOnBadge: 'Comp Leave Enabled',
        clear: 'Clear',
        copyResult: 'Copy Result',
        emptyHint:
          'Enter a valid monthly salary or hourly wage to calculate your overtime pay breakdown and total monthly gross pay.',
        kpiTotalGrossTitle: 'Total Monthly Gross Pay',
        kpiTotalGrossNote: (base: string, ot: string) => `Base ¥${base} + OT ¥${ot}`,
        kpiTotalOtTitle: 'Total Overtime Pay',
        kpiTotalOtNote: (pct: string, eqHours: string) =>
          `${pct}% of gross · ${eqHours}h std equiv.`,
        kpiHourlyTitle: 'Hourly Wage Rate',
        kpiHourlyNoteMonthly: (base: string) => `From ¥${base} ÷ ${MONTHLY_WORKING_HOURS}h`,
        kpiHourlyNoteHourly: (base: string) => `Equiv. monthly ¥${base}`,
        kpiCompLeaveTitle: 'Compensatory Leave Hours',
        kpiCompLeaveNote: (savedPay: string) => `Rest-day leave (offset ¥${savedPay})`,
        kpiTotalHoursTitle: 'Total Overtime Hours',
        kpiTotalHoursNote: (paid: string) => `Paid overtime: ${paid} h`,
        compBarTitle: 'Monthly Gross Pay Composition',
        legendBase: 'Base Salary',
        legendWeekday: 'Weekday (1.5×)',
        legendWeekend: 'Rest Day (2×)',
        legendHoliday: 'Holiday (3×)',
        tableTitle: 'Overtime Pay & Payroll Breakdown',
        colItem: 'Item',
        colRule: 'Hours / Calculation Basis',
        colAmount: 'Amount / Hours',
        rowWeekday: 'Weekday Overtime Pay (1.5×)',
        rowWeekend: 'Rest-Day Overtime Pay (2×)',
        rowHoliday: 'Statutory Holiday Pay (3×)',
        rowOtSubtotal: 'Total Overtime Pay',
        rowCompLeave: 'Rest-Day Compensatory Leave (Not Paid)',
        rowBaseMonthly: 'Monthly Base Salary',
        rowBaseHourlyDerived: 'Equivalent Monthly Base (Hourly × 174h)',
        rowTotalGross: 'Total Monthly Gross Pay (Base + OT)',
        ruleFormula: (h: string, rate: string, mult: string) => `${h} h × ¥${rate} × ${mult}`,
        ruleWeekendCompLeave: (h: string) => `${h} h offset by comp leave (excluded from pay)`,
        ruleSubtotal: (paidH: string, eqH: string) =>
          `${paidH} paid h (${eqH} standard equiv. h)`,
        ruleCompLeave: () => '1:1 rest-day compensatory time-off',
        compLeaveHoursValue: (h: string) => `${h} h`,
        compLeaveBadge: 'Comp Leave',
        refTitle: 'China Labor Law Overtime Reference (Art. 44)',
        colCategory: 'Overtime Type',
        colMultiplier: 'Rate Multiplier',
        colCompAllowed: 'Comp Leave Allowed?',
        colNotes: 'Standard Rule',
        refRows: [
          {
            type: 'Weekday Extension',
            mult: '150% (1.5×)',
            comp: 'No',
            note: 'Must be paid at least 1.5× hourly wage.',
          },
          {
            type: 'Rest Day (Weekend)',
            mult: '200% (2×)',
            comp: 'Yes',
            note: 'Arrange equal compensatory leave first; otherwise pay at least 2×.',
          },
          {
            type: 'Statutory Holiday',
            mult: '300% (3×)',
            comp: 'No',
            note: 'Must be paid at least 3× in addition to normal holiday pay.',
          },
        ],
        disclaimer:
          'Calculated using standard China Labor Law reference rules (21.75 working days/month, 8 hours/day, 1.5× / 2× / 3× multipliers). For reference only; actual payout is subject to your employer’s policy and local labor authority regulations.',
        copySummary: (d: {
          modeLabel: string
          baseMonthly: string
          hourly: string
          weekdayH: string
          weekdayPay: string
          weekendNote: string
          weekendPay: string
          holidayH: string
          holidayPay: string
          compLeaveLine: string
          totalOt: string
          totalGross: string
        }) =>
          [
            `Overtime Pay Calculator Result (${d.modeLabel})`,
            `Monthly Base: ¥${d.baseMonthly} | Hourly Rate: ¥${d.hourly}/h`,
            `Weekday OT (${d.weekdayH}h × 1.5): ¥${d.weekdayPay}`,
            `Rest-Day OT (${d.weekendNote}): ¥${d.weekendPay}`,
            `Statutory Holiday OT (${d.holidayH}h × 3): ¥${d.holidayPay}`,
            ...(d.compLeaveLine ? [d.compLeaveLine] : []),
            `Total Overtime Pay: ¥${d.totalOt}`,
            `Total Monthly Gross Pay: ¥${d.totalGross}`,
            'Note: Calculated by reference Labor Law rules; actual payout depends on employer policy and labor regulations.',
          ].join('\n'),
        errors: {
          invalid_monthly_salary: 'Monthly salary must be a valid number greater than 0.',
          monthly_salary_out_of_range: 'Monthly salary exceeds the supported maximum.',
          invalid_hourly_wage: 'Hourly wage must be a valid number greater than 0.',
          hourly_wage_out_of_range: 'Hourly wage exceeds the supported maximum.',
          invalid_weekday_hours: 'Weekday overtime hours must be a non-negative number.',
          weekday_hours_out_of_range: 'Weekday overtime hours cannot exceed 744 hours/month.',
          invalid_weekend_hours: 'Rest-day overtime hours must be a non-negative number.',
          weekend_hours_out_of_range: 'Rest-day overtime hours cannot exceed 744 hours/month.',
          invalid_holiday_hours: 'Statutory holiday overtime hours must be a non-negative number.',
          holiday_hours_out_of_range: 'Statutory holiday overtime hours cannot exceed 744 hours/month.',
        } as Record<OvertimePayErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        inputTitle: '給与基準と残業時間',
        modeMonthly: '月給から換算',
        modeHourly: '時給を直接入力',
        monthlySalaryLabel: '月給（元）',
        monthlySalaryPlaceholder: '例: 10000',
        hourlyWageLabel: '時給（元/時間）',
        hourlyWagePlaceholder: '例: 60',
        quickPresets: 'クイック入力',
        monthlyFormulaHint: `時給 = 月給 ÷ ${MONTHLY_WORKING_DAYS} 日 ÷ ${DAILY_WORKING_HOURS} 時間（月 ${MONTHLY_WORKING_HOURS} 時間）`,
        hourlyFormulaHint: `換算月給 = 時給 × ${MONTHLY_WORKING_DAYS} 日 × ${DAILY_WORKING_HOURS} 時間（月 ${MONTHLY_WORKING_HOURS} 時間）`,
        hoursSectionTitle: '区分別の残業時間',
        weekdayLabel: '平日残業（時間）',
        weekdayBadge: '1.5倍',
        weekdayHint: '所定労働日の時間外',
        weekendLabel: '休日出勤（時間）',
        weekendBadge: '2倍',
        weekendHint: '振替休日なしの場合',
        holidayLabel: '法定祝日出勤（時間）',
        holidayBadge: '3倍',
        holidayHint: '振替休日での相殺不可',
        compLeaveTitle: '休日出勤を代休（振替）で相殺する',
        compLeaveDesc:
          'オンにすると休日出勤時間は残業代（2倍）に含めず、代休時間として別枠で表示します（平日・法定祝日は法令上、割増賃金の支払いが必要です）。',
        compLeaveOnBadge: '代休相殺中',
        clear: 'クリア',
        copyResult: '結果をコピー',
        emptyHint: '有効な月給または時給を入力すると、残業代の内訳と今月の総支給額を試算します。',
        kpiTotalGrossTitle: '今月の総支給額（月給＋残業代）',
        kpiTotalGrossNote: (base: string, ot: string) => `月給 ¥${base} ＋ 残業代 ¥${ot}`,
        kpiTotalOtTitle: '残業代合計',
        kpiTotalOtNote: (pct: string, eqHours: string) =>
          `総支給の ${pct}% ・ 換算 ${eqHours}h`,
        kpiHourlyTitle: '換算時給',
        kpiHourlyNoteMonthly: (base: string) => `¥${base} ÷ ${MONTHLY_WORKING_HOURS}h`,
        kpiHourlyNoteHourly: (base: string) => `換算月給 ¥${base}`,
        kpiCompLeaveTitle: '代休時間（休日出勤分）',
        kpiCompLeaveNote: (savedPay: string) => `賃金換算 ¥${savedPay} 相当を代休振替`,
        kpiTotalHoursTitle: '総残業時間',
        kpiTotalHoursNote: (paid: string) => `割増支給対象: ${paid} 時間`,
        compBarTitle: '総支給額の構成比',
        legendBase: '基本月給',
        legendWeekday: '平日 (1.5倍)',
        legendWeekend: '休日 (2倍)',
        legendHoliday: '法定祝日 (3倍)',
        tableTitle: '残業代・支給明細',
        colItem: '項目',
        colRule: '時間・計算根拠',
        colAmount: '金額 / 時間',
        rowWeekday: '平日残業代（1.5倍）',
        rowWeekend: '休日出勤手当（2倍）',
        rowHoliday: '法定祝日手当（3倍）',
        rowOtSubtotal: '残業代小計',
        rowCompLeave: '休日出勤の代休時間（残業代対象外）',
        rowBaseMonthly: '基本月給',
        rowBaseHourlyDerived: '換算月給（時給 × 174時間）',
        rowTotalGross: '今月の総支給額（月給＋残業代）',
        ruleFormula: (h: string, rate: string, mult: string) => `${h} 時間 × ¥${rate} × ${mult}`,
        ruleWeekendCompLeave: (h: string) => `${h} 時間（代休相殺により残業代不算入）`,
        ruleSubtotal: (paidH: string, eqH: string) =>
          `支給対象 ${paidH} 時間（標準換算 ${eqH} 時間）`,
        ruleCompLeave: () => `1:1 で代休付与対象`,
        compLeaveHoursValue: (h: string) => `${h} 時間`,
        compLeaveBadge: '代休相殺',
        refTitle: '中国《労働法》残業割増率の参考基準',
        colCategory: '残業区分',
        colMultiplier: '割増倍率',
        colCompAllowed: '代休振替',
        colNotes: '基準ルール',
        refRows: [
          {
            type: '平日時間外',
            mult: '150%（1.5倍）',
            comp: '不可',
            note: '時給の150%以上の割増賃金が必要です。',
          },
          {
            type: '休日出勤（土日等）',
            mult: '200%（2倍）',
            comp: '可',
            note: '代休を付与する場合は割増不要、付与しない場合は200%以上を支給。',
          },
          {
            type: '法定祝日出勤',
            mult: '300%（3倍）',
            comp: '不可',
            note: '代休での代替は不可。通常賃金に加えて300%以上の支給が必要です。',
          },
        ],
        disclaimer:
          '注：現行の中国《労働法》参考基準（月 21.75 日・1 日 8 時間、1.5 / 2 / 3 倍）に基づく試算です。実際の支給額は勤務先の就業規則および労働当局の規定をご確認ください。',
        copySummary: (d: {
          modeLabel: string
          baseMonthly: string
          hourly: string
          weekdayH: string
          weekdayPay: string
          weekendNote: string
          weekendPay: string
          holidayH: string
          holidayPay: string
          compLeaveLine: string
          totalOt: string
          totalGross: string
        }) =>
          [
            `残業代計算結果（${d.modeLabel}）`,
            `月給基準: ¥${d.baseMonthly} | 換算時給: ¥${d.hourly}/h`,
            `平日残業 (${d.weekdayH}h × 1.5): ¥${d.weekdayPay}`,
            `休日出勤 (${d.weekendNote}): ¥${d.weekendPay}`,
            `法定祝日 (${d.holidayH}h × 3): ¥${d.holidayPay}`,
            ...(d.compLeaveLine ? [d.compLeaveLine] : []),
            `残業代合計: ¥${d.totalOt}`,
            `今月の総支給額: ¥${d.totalGross}`,
            '※現行参考基準による試算です。実際の支給は勤務先規定および労働部門基準に準じます。',
          ].join('\n'),
        errors: {
          invalid_monthly_salary: '月給は 0 より大きい有効な数値を入力してください。',
          monthly_salary_out_of_range: '月給がサポート上限を超えています。',
          invalid_hourly_wage: '時給は 0 より大きい有効な数値を入力してください。',
          hourly_wage_out_of_range: '時給がサポート上限を超えています。',
          invalid_weekday_hours: '平日残業時間は 0 以上の数値を入力してください。',
          weekday_hours_out_of_range: '平日残業時間は月 744 時間以内で入力してください。',
          invalid_weekend_hours: '休日出勤時間は 0 以上の数値を入力してください。',
          weekend_hours_out_of_range: '休日出勤時間は月 744 時間以内で入力してください。',
          invalid_holiday_hours: '法定祝日出勤時間は 0 以上の数値を入力してください。',
          holiday_hours_out_of_range: '法定祝日出勤時間は月 744 時間以内で入力してください。',
        } as Record<OvertimePayErrorCode, string>,
      }
    }

    return {
      inputTitle: '工资基数与加班时长',
      modeMonthly: '输入月工资',
      modeHourly: '输入小时工资',
      monthlySalaryLabel: '月工资基数（元）',
      monthlySalaryPlaceholder: '例如：10000',
      hourlyWageLabel: '小时工资（元/小时）',
      hourlyWagePlaceholder: '例如：60',
      quickPresets: '常用预设',
      monthlyFormulaHint: `折算公式：小时工资 = 月工资 ÷ ${MONTHLY_WORKING_DAYS} 天 ÷ ${DAILY_WORKING_HOURS} 小时（月计薪 ${MONTHLY_WORKING_HOURS} 小时）`,
      hourlyFormulaHint: `折算公式：月工资 = 小时工资 × ${MONTHLY_WORKING_DAYS} 天 × ${DAILY_WORKING_HOURS} 小时（按 ${MONTHLY_WORKING_HOURS} 小时计）`,
      hoursSectionTitle: '三类加班小时数',
      weekdayLabel: '平时加班（小时）',
      weekdayBadge: '1.5 倍',
      weekdayHint: '工作日延长工作时间',
      weekendLabel: '休息日加班（小时）',
      weekendBadge: '2 倍',
      weekendHint: '周末未安排补休',
      holidayLabel: '法定节假日加班（小时）',
      holidayBadge: '3 倍',
      holidayHint: '不可用调休替代',
      compLeaveTitle: '休息日加班使用调休抵扣',
      compLeaveDesc:
        '开启后，休息日加班小时数将不计入加班费（0 元），但会单独列出可调休小时数；平时加班与法定节假日加班按规定不可调休抵扣。',
      compLeaveOnBadge: '已开启调休抵扣',
      clear: '清空',
      copyResult: '复制结果',
      emptyHint: '请输入有效的月工资或小时工资，即可实时计算三类加班费与本月应发工资。',
      kpiTotalGrossTitle: '本月应发工资（月工资 + 加班费）',
      kpiTotalGrossNote: (base: string, ot: string) => `月工资 ¥${base} + 加班费 ¥${ot}`,
      kpiTotalOtTitle: '加班费合计',
      kpiTotalOtNote: (pct: string, eqHours: string) =>
        `占应发 ${pct}% · 折合 ${eqHours} 标准工时`,
      kpiHourlyTitle: '小时工资基数',
      kpiHourlyNoteMonthly: (base: string) => `¥${base} ÷ ${MONTHLY_WORKING_HOURS} 小时`,
      kpiHourlyNoteHourly: (base: string) => `折算月工资 ¥${base}`,
      kpiCompLeaveTitle: '调休抵扣小时数',
      kpiCompLeaveNote: (savedPay: string) => `休息日调休（抵扣 ¥${savedPay} 加班费）`,
      kpiTotalHoursTitle: '加班总工时',
      kpiTotalHoursNote: (paid: string) => `计薪加班工时：${paid} 小时`,
      compBarTitle: '本月应发工资构成',
      legendBase: '月工资基数',
      legendWeekday: '平时加班 (1.5倍)',
      legendWeekend: '休息日加班 (2倍)',
      legendHoliday: '法定节假日 (3倍)',
      tableTitle: '加班费分项与应发工资明细',
      colItem: '项目',
      colRule: '工时 / 计算口径',
      colAmount: '金额 / 时长',
      rowWeekday: '平时加班费（1.5 倍）',
      rowWeekend: '休息日加班费（2 倍）',
      rowHoliday: '法定节假日加班费（3 倍）',
      rowOtSubtotal: '加班费合计',
      rowCompLeave: '休息日调休抵扣工时（不计入加班费）',
      rowBaseMonthly: '月工资基数',
      rowBaseHourlyDerived: '折算月工资（小时工资 × 174 小时）',
      rowTotalGross: '本月应发工资（月工资 + 加班费）',
      ruleFormula: (h: string, rate: string, mult: string) => `${h} 小时 × ¥${rate} × ${mult}`,
      ruleWeekendCompLeave: (h: string) => `${h} 小时已选调休抵扣，不计入加班费`,
      ruleSubtotal: (paidH: string, eqH: string) =>
        `计薪加班 ${paidH} 小时（折算 ${eqH} 标准工时）`,
      ruleCompLeave: () => `按 1:1 安排补休`,
      compLeaveHoursValue: (h: string) => `${h} 小时`,
      compLeaveBadge: '调休抵扣',
      refTitle: '中国《劳动法》第四十四条加班工资参考口径',
      colCategory: '加班类型',
      colMultiplier: '法定倍率',
      colCompAllowed: '能否调休抵扣',
      colNotes: '规则说明',
      refRows: [
        {
          type: '平时延长工时',
          mult: '150%（1.5 倍）',
          comp: '否',
          note: '安排劳动者延长工作时间的，支付不低于工资 150% 的工资报酬。',
        },
        {
          type: '休息日加班',
          mult: '200%（2 倍）',
          comp: '可以',
          note: '休息日安排工作又不能安排补休的，支付不低于工资 200% 的工资报酬。',
        },
        {
          type: '法定休假日加班',
          mult: '300%（3 倍）',
          comp: '否',
          note: '法定休假日安排工作的，支付不低于工资 300% 的工资报酬，不得以调休替代。',
        },
      ],
      disclaimer:
        '注：以上结果按中国《劳动法》现行参考口径（21.75 天/月、8 小时/天，1.5 / 2 / 3 倍）测算，仅供参考；实际发放以用人单位依法制定的规章制度与当地劳动部门规定为准。',
      copySummary: (d: {
        modeLabel: string
        baseMonthly: string
        hourly: string
        weekdayH: string
        weekdayPay: string
        weekendNote: string
        weekendPay: string
        holidayH: string
        holidayPay: string
        compLeaveLine: string
        totalOt: string
        totalGross: string
      }) =>
        [
          `加班费计算器结果（${d.modeLabel}）`,
          `月工资基数：¥${d.baseMonthly} | 小时工资：¥${d.hourly}/小时`,
          `平时加班（${d.weekdayH}h × 1.5）：¥${d.weekdayPay}`,
          `休息日加班（${d.weekendNote}）：¥${d.weekendPay}`,
          `法定节假日加班（${d.holidayH}h × 3）：¥${d.holidayPay}`,
          ...(d.compLeaveLine ? [d.compLeaveLine] : []),
          `加班费合计：¥${d.totalOt}`,
          `本月应发工资：¥${d.totalGross}`,
          '注：按现行参考口径测算，实际以单位制度与劳动部门规定为准。',
        ].join('\n'),
      errors: {
        invalid_monthly_salary: '月工资必须是大于 0 的有效数字。',
        monthly_salary_out_of_range: '月工资超出支持上限。',
        invalid_hourly_wage: '小时工资必须是大于 0 的有效数字。',
        hourly_wage_out_of_range: '小时工资超出支持上限。',
        invalid_weekday_hours: '平时加班小时数必须是不小于 0 的有效数字。',
        weekday_hours_out_of_range: '平时加班小时数不能超过单月上限 744 小时。',
        invalid_weekend_hours: '休息日加班小时数必须是不小于 0 的有效数字。',
        weekend_hours_out_of_range: '休息日加班小时数不能超过单月上限 744 小时。',
        invalid_holiday_hours: '法定节假日加班小时数必须是不小于 0 的有效数字。',
        holiday_hours_out_of_range: '法定节假日加班小时数不能超过单月上限 744 小时。',
      } as Record<OvertimePayErrorCode, string>,
    }
  }, [language])

  const outcome = useMemo(
    () =>
      calculateOvertimePay({
        wageMode,
        monthlySalary,
        hourlyWage,
        weekdayHours,
        weekendHours,
        holidayHours,
        compLeaveWeekend,
      }),
    [wageMode, monthlySalary, hourlyWage, weekdayHours, weekendHours, holidayHours, compLeaveWeekend]
  )

  const handleClear = () => {
    setMonthlySalary('')
    setHourlyWage('')
    setWeekdayHours('0')
    setWeekendHours('0')
    setHolidayHours('0')
    setCompLeaveWeekend(false)
  }

  const activeWageInput = wageMode === 'monthly' ? monthlySalary : hourlyWage
  const hasWageInput = activeWageInput.trim() !== ''
  const errorList = 'errors' in outcome ? outcome.errors : []
  const hasHourErrors = errorList.some(
    err =>
      err !== 'invalid_monthly_salary' &&
      err !== 'monthly_salary_out_of_range' &&
      err !== 'invalid_hourly_wage' &&
      err !== 'hourly_wage_out_of_range'
  )

  const copyText = useMemo(() => {
    if (!outcome.ok) return ''
    const d = outcome.data
    const modeLabel = d.wageMode === 'monthly' ? ui.modeMonthly : ui.modeHourly
    const weekendNote = d.compLeaveWeekend
      ? ui.ruleWeekendCompLeave(formatTrim(d.weekendHours))
      : `${formatTrim(d.weekendHours)}h × ${WEEKEND_MULTIPLIER}`
    const compLeaveLine = d.compLeaveWeekend
      ? `${ui.rowCompLeave}：${ui.compLeaveHoursValue(formatTrim(d.compLeaveHours))}`
      : ''
    return ui.copySummary({
      modeLabel,
      baseMonthly: formatMoney(d.baseMonthlySalary),
      hourly: formatMoney(d.hourlyWage),
      weekdayH: formatTrim(d.weekdayHours),
      weekdayPay: formatMoney(d.weekdayPay),
      weekendNote,
      weekendPay: formatMoney(d.weekendPay),
      holidayH: formatTrim(d.holidayHours),
      holidayPay: formatMoney(d.holidayPay),
      compLeaveLine,
      totalOt: formatMoney(d.totalOvertimePay),
      totalGross: formatMoney(d.totalGrossPay),
    })
  }, [outcome, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Main Input Card */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-5">
          {/* Header & Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
              <Wallet className="w-4 h-4 text-orange-500" />
              {ui.inputTitle}
            </span>
            <div className="flex items-center gap-2">
              {outcome.ok && <CopyButton text={copyText} label={ui.copyResult} />}
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {ui.clear}
              </button>
            </div>
          </div>

          {/* Wage Mode Toggle + Input */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {wageMode === 'monthly' ? ui.monthlySalaryLabel : ui.hourlyWageLabel}
              </label>
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden text-xs">
                <button
                  type="button"
                  onClick={() => setWageMode('monthly')}
                  className={`px-3 py-1 font-medium transition-colors ${
                    wageMode === 'monthly'
                      ? 'bg-orange-500 text-white'
                      : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  {ui.modeMonthly}
                </button>
                <button
                  type="button"
                  onClick={() => setWageMode('hourly')}
                  className={`px-3 py-1 font-medium transition-colors ${
                    wageMode === 'hourly'
                      ? 'bg-orange-500 text-white'
                      : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  {ui.modeHourly}
                </button>
              </div>
            </div>

            {wageMode === 'monthly' ? (
              <div className="space-y-2.5">
                <input
                  type="number"
                  inputMode="decimal"
                  step="any"
                  min="0"
                  value={monthlySalary}
                  onChange={e => setMonthlySalary(e.target.value)}
                  placeholder={ui.monthlySalaryPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {ui.quickPresets}:
                  </span>
                  {QUICK_MONTHLY_SALARIES.map(amount => {
                    const active = Number(monthlySalary) === amount && monthlySalary.trim() !== ''
                    return (
                      <button
                        key={amount}
                        type="button"
                        onClick={() => setMonthlySalary(String(amount))}
                        className={`px-3 py-1 rounded-lg border text-xs font-mono font-medium transition-colors ${
                          active
                            ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400'
                            : 'border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-orange-300 dark:hover:border-orange-700'
                        }`}
                      >
                        ¥{amount.toLocaleString('en-US')}
                      </button>
                    )
                  })}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">{ui.monthlyFormulaHint}</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                <input
                  type="number"
                  inputMode="decimal"
                  step="any"
                  min="0"
                  value={hourlyWage}
                  onChange={e => setHourlyWage(e.target.value)}
                  placeholder={ui.hourlyWagePlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {ui.quickPresets}:
                  </span>
                  {QUICK_HOURLY_WAGES.map(amount => {
                    const active = Number(hourlyWage) === amount && hourlyWage.trim() !== ''
                    return (
                      <button
                        key={amount}
                        type="button"
                        onClick={() => setHourlyWage(String(amount))}
                        className={`px-3 py-1 rounded-lg border text-xs font-mono font-medium transition-colors ${
                          active
                            ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400'
                            : 'border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-orange-300 dark:hover:border-orange-700'
                        }`}
                      >
                        ¥{amount}/h
                      </button>
                    )
                  })}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">{ui.hourlyFormulaHint}</p>
              </div>
            )}
          </div>

          {/* Three Overtime Hour Inputs */}
          <div className="pt-3 border-t border-gray-100 dark:border-gray-800 space-y-3">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-orange-500" />
              {ui.hoursSectionTitle}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                    {ui.weekdayLabel}
                  </label>
                  <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 text-[11px] font-mono font-semibold">
                    {ui.weekdayBadge}
                  </span>
                </div>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.5"
                  min="0"
                  max="744"
                  value={weekdayHours}
                  onChange={e => setWeekdayHours(e.target.value)}
                  placeholder="0"
                  className="w-full px-3.5 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
                />
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{ui.weekdayHint}</p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                    {ui.weekendLabel}
                  </label>
                  <span className="px-1.5 py-0.5 rounded bg-orange-100 dark:bg-orange-950/50 text-orange-700 dark:text-orange-300 text-[11px] font-mono font-semibold">
                    {ui.weekendBadge}
                  </span>
                </div>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.5"
                  min="0"
                  max="744"
                  value={weekendHours}
                  onChange={e => setWeekendHours(e.target.value)}
                  placeholder="0"
                  className="w-full px-3.5 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
                />
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{ui.weekendHint}</p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                    {ui.holidayLabel}
                  </label>
                  <span className="px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-[11px] font-mono font-semibold">
                    {ui.holidayBadge}
                  </span>
                </div>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.5"
                  min="0"
                  max="744"
                  value={holidayHours}
                  onChange={e => setHolidayHours(e.target.value)}
                  placeholder="0"
                  className="w-full px-3.5 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
                />
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{ui.holidayHint}</p>
              </div>
            </div>
          </div>

          {/* Compensatory Leave Toggle for Rest Days */}
          <div className="pt-3 border-t border-gray-100 dark:border-gray-800">
            <label className="flex items-start gap-3 p-3.5 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 cursor-pointer hover:border-orange-300 dark:hover:border-orange-700 transition-colors">
              <input
                type="checkbox"
                checked={compLeaveWeekend}
                onChange={e => setCompLeaveWeekend(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-gray-300 text-orange-500 focus:ring-orange-500"
              />
              <div className="flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-gray-800 dark:text-gray-200 flex items-center gap-1.5">
                    <CalendarCheck className="w-4 h-4 text-sky-500" />
                    {ui.compLeaveTitle}
                  </span>
                  {compLeaveWeekend && (
                    <span className="px-2 py-0.5 rounded-full bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 text-[11px] font-medium">
                      {ui.compLeaveOnBadge}
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                  {ui.compLeaveDesc}
                </p>
              </div>
            </label>
          </div>

          {/* Validation Errors */}
          {'errors' in outcome && (hasWageInput || hasHourErrors) && (
            <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3.5 text-sm text-red-700 dark:text-red-300 space-y-1">
              {outcome.errors.map(err => (
                <div key={err} className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <span>{ui.errors[err]}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Results Section */}
        {outcome.ok ? (
          <div className="space-y-5">
            {/* Summary KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 p-4">
                <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  {ui.kpiTotalGrossTitle}
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-emerald-700 dark:text-emerald-300">
                  ¥{formatMoney(outcome.data.totalGrossPay)}
                </div>
                <div className="mt-1 text-xs text-emerald-600/90 dark:text-emerald-400/80 font-mono">
                  {ui.kpiTotalGrossNote(
                    formatMoney(outcome.data.baseMonthlySalary),
                    formatMoney(outcome.data.totalOvertimePay)
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-orange-200 dark:border-orange-900/60 bg-orange-50/70 dark:bg-orange-950/30 p-4">
                <div className="text-xs font-medium text-orange-700 dark:text-orange-400">
                  {ui.kpiTotalOtTitle}
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-orange-700 dark:text-orange-300">
                  ¥{formatMoney(outcome.data.totalOvertimePay)}
                </div>
                <div className="mt-1 text-xs text-orange-600/90 dark:text-orange-400/80 font-mono">
                  {ui.kpiTotalOtNote(
                    formatTrim(outcome.data.overtimeRatioPercent),
                    formatTrim(outcome.data.equivalentPaidHours)
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.kpiHourlyTitle}
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  ¥{formatMoney(outcome.data.hourlyWage)}
                  <span className="text-sm font-normal text-gray-500 dark:text-gray-400">/h</span>
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 font-mono">
                  {outcome.data.wageMode === 'monthly'
                    ? ui.kpiHourlyNoteMonthly(formatMoney(outcome.data.baseMonthlySalary))
                    : ui.kpiHourlyNoteHourly(formatMoney(outcome.data.baseMonthlySalary))}
                </div>
              </div>

              {outcome.data.compLeaveWeekend ? (
                <div className="rounded-xl border border-sky-200 dark:border-sky-900/60 bg-sky-50/70 dark:bg-sky-950/30 p-4">
                  <div className="text-xs font-medium text-sky-700 dark:text-sky-400">
                    {ui.kpiCompLeaveTitle}
                  </div>
                  <div className="mt-1.5 text-2xl font-bold font-mono text-sky-700 dark:text-sky-300">
                    {ui.compLeaveHoursValue(formatTrim(outcome.data.compLeaveHours))}
                  </div>
                  <div className="mt-1 text-xs text-sky-600/90 dark:text-sky-400/80 font-mono">
                    {ui.kpiCompLeaveNote(formatMoney(outcome.data.weekendOffsetPay))}
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                  <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {ui.kpiTotalHoursTitle}
                  </div>
                  <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                    {ui.compLeaveHoursValue(formatTrim(outcome.data.totalOvertimeHours))}
                  </div>
                  <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 font-mono">
                    {ui.kpiTotalHoursNote(formatTrim(outcome.data.paidOvertimeHours))}
                  </div>
                </div>
              )}
            </div>

            {/* Composition Bar Card */}
            {outcome.data.totalGrossPay > 0 && (
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                    {ui.compBarTitle}
                  </span>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-gray-600 dark:text-gray-300">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                      {ui.legendBase}:{' '}
                      <strong className="font-mono">¥{formatMoney(outcome.data.baseMonthlySalary)}</strong>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                      {ui.legendWeekday}:{' '}
                      <strong className="font-mono">¥{formatMoney(outcome.data.weekdayPay)}</strong>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
                      {ui.legendWeekend}:{' '}
                      <strong className="font-mono">¥{formatMoney(outcome.data.weekendPay)}</strong>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                      {ui.legendHoliday}:{' '}
                      <strong className="font-mono">¥{formatMoney(outcome.data.holidayPay)}</strong>
                    </span>
                  </div>
                </div>
                <div className="w-full h-3 rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800 flex">
                  <div
                    className="bg-emerald-500 transition-all duration-300"
                    style={{
                      width: `${(outcome.data.baseMonthlySalary / outcome.data.totalGrossPay) * 100}%`,
                    }}
                  />
                  {outcome.data.weekdayPay > 0 && (
                    <div
                      className="bg-amber-500 transition-all duration-300"
                      style={{
                        width: `${(outcome.data.weekdayPay / outcome.data.totalGrossPay) * 100}%`,
                      }}
                    />
                  )}
                  {outcome.data.weekendPay > 0 && (
                    <div
                      className="bg-orange-500 transition-all duration-300"
                      style={{
                        width: `${(outcome.data.weekendPay / outcome.data.totalGrossPay) * 100}%`,
                      }}
                    />
                  )}
                  {outcome.data.holidayPay > 0 && (
                    <div
                      className="bg-rose-500 transition-all duration-300"
                      style={{
                        width: `${(outcome.data.holidayPay / outcome.data.totalGrossPay) * 100}%`,
                      }}
                    />
                  )}
                </div>
              </div>
            )}

            {/* Breakdown Table */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-2">
                  <Scale className="w-4 h-4 text-orange-500" />
                  {ui.tableTitle}
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-800/60 text-xs text-gray-500 dark:text-gray-400">
                    <tr>
                      <th className="text-left font-medium px-5 py-2.5">{ui.colItem}</th>
                      <th className="text-left font-medium px-4 py-2.5">{ui.colRule}</th>
                      <th className="text-right font-medium px-5 py-2.5">{ui.colAmount}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    <tr>
                      <td className="px-5 py-2.5 text-gray-800 dark:text-gray-200">
                        {ui.rowWeekday}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-gray-500 dark:text-gray-400 font-mono">
                        {ui.ruleFormula(
                          formatTrim(outcome.data.weekdayHours),
                          formatMoney(outcome.data.hourlyWage),
                          String(WEEKDAY_MULTIPLIER)
                        )}
                      </td>
                      <td className="px-5 py-2.5 text-right font-mono text-gray-900 dark:text-gray-100">
                        ¥{formatMoney(outcome.data.weekdayPay)}
                      </td>
                    </tr>

                    <tr>
                      <td className="px-5 py-2.5 text-gray-800 dark:text-gray-200">
                        <div className="flex items-center gap-2">
                          <span>{ui.rowWeekend}</span>
                          {outcome.data.compLeaveWeekend && (
                            <span className="px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 text-[11px] font-medium">
                              {ui.compLeaveBadge}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-gray-500 dark:text-gray-400 font-mono">
                        {outcome.data.compLeaveWeekend
                          ? ui.ruleWeekendCompLeave(formatTrim(outcome.data.weekendHours))
                          : ui.ruleFormula(
                              formatTrim(outcome.data.weekendHours),
                              formatMoney(outcome.data.hourlyWage),
                              String(WEEKEND_MULTIPLIER)
                            )}
                      </td>
                      <td className="px-5 py-2.5 text-right font-mono text-gray-900 dark:text-gray-100">
                        ¥{formatMoney(outcome.data.weekendPay)}
                      </td>
                    </tr>

                    <tr>
                      <td className="px-5 py-2.5 text-gray-800 dark:text-gray-200">
                        {ui.rowHoliday}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-gray-500 dark:text-gray-400 font-mono">
                        {ui.ruleFormula(
                          formatTrim(outcome.data.holidayHours),
                          formatMoney(outcome.data.hourlyWage),
                          String(HOLIDAY_MULTIPLIER)
                        )}
                      </td>
                      <td className="px-5 py-2.5 text-right font-mono text-gray-900 dark:text-gray-100">
                        ¥{formatMoney(outcome.data.holidayPay)}
                      </td>
                    </tr>

                    <tr className="bg-orange-50/50 dark:bg-orange-950/20 font-medium">
                      <td className="px-5 py-2.5 text-orange-700 dark:text-orange-300">
                        {ui.rowOtSubtotal}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-orange-600/80 dark:text-orange-400/80 font-mono">
                        {ui.ruleSubtotal(
                          formatTrim(outcome.data.paidOvertimeHours),
                          formatTrim(outcome.data.equivalentPaidHours)
                        )}
                      </td>
                      <td className="px-5 py-2.5 text-right font-mono font-semibold text-orange-700 dark:text-orange-300">
                        ¥{formatMoney(outcome.data.totalOvertimePay)}
                      </td>
                    </tr>

                    {outcome.data.compLeaveWeekend && (
                      <tr className="bg-sky-50/50 dark:bg-sky-950/20">
                        <td className="px-5 py-2.5 text-sky-700 dark:text-sky-300 font-medium">
                          {ui.rowCompLeave}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-sky-600/80 dark:text-sky-400/80">
                          {ui.ruleCompLeave()}
                        </td>
                        <td className="px-5 py-2.5 text-right font-mono font-semibold text-sky-700 dark:text-sky-300">
                          {ui.compLeaveHoursValue(formatTrim(outcome.data.compLeaveHours))}
                        </td>
                      </tr>
                    )}

                    <tr>
                      <td className="px-5 py-2.5 text-gray-800 dark:text-gray-200">
                        {outcome.data.wageMode === 'monthly'
                          ? ui.rowBaseMonthly
                          : ui.rowBaseHourlyDerived}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-gray-500 dark:text-gray-400 font-mono">
                        {outcome.data.wageMode === 'monthly'
                          ? `21.75 × 8 = ${MONTHLY_WORKING_HOURS} h`
                          : `¥${formatMoney(outcome.data.hourlyWage)} × ${MONTHLY_WORKING_HOURS} h`}
                      </td>
                      <td className="px-5 py-2.5 text-right font-mono text-gray-900 dark:text-gray-100">
                        ¥{formatMoney(outcome.data.baseMonthlySalary)}
                      </td>
                    </tr>

                    <tr className="bg-emerald-50/70 dark:bg-emerald-950/30 font-semibold">
                      <td className="px-5 py-3 text-emerald-700 dark:text-emerald-300">
                        {ui.rowTotalGross}
                      </td>
                      <td className="px-4 py-3 text-xs text-emerald-600/90 dark:text-emerald-400/90 font-mono">
                        ¥{formatMoney(outcome.data.baseMonthlySalary)} + ¥
                        {formatMoney(outcome.data.totalOvertimePay)}
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-base text-emerald-700 dark:text-emerald-300">
                        ¥{formatMoney(outcome.data.totalGrossPay)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          !hasWageInput &&
          !hasHourErrors && (
            <div className="rounded-xl border border-dashed border-gray-300 dark:border-gray-700 p-8 text-center text-sm text-gray-500 dark:text-gray-400">
              {ui.emptyHint}
            </div>
          )
        )}

        {/* Labor Law Multiplier Reference Table */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-gray-100 dark:border-gray-800">
            <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
              {ui.refTitle}
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm">
              <thead className="bg-gray-50 dark:bg-gray-800/60 text-xs text-gray-500 dark:text-gray-400">
                <tr>
                  <th className="text-left font-medium px-5 py-2">{ui.colCategory}</th>
                  <th className="text-left font-medium px-4 py-2">{ui.colMultiplier}</th>
                  <th className="text-left font-medium px-4 py-2">{ui.colCompAllowed}</th>
                  <th className="text-left font-medium px-5 py-2">{ui.colNotes}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {ui.refRows.map(row => (
                  <tr key={row.type} className="text-gray-700 dark:text-gray-300">
                    <td className="px-5 py-2 font-medium">{row.type}</td>
                    <td className="px-4 py-2 font-mono text-orange-600 dark:text-orange-400">
                      {row.mult}
                    </td>
                    <td className="px-4 py-2">{row.comp}</td>
                    <td className="px-5 py-2 text-gray-500 dark:text-gray-400">{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Disclaimer */}
        <p className="text-xs text-gray-500 dark:text-gray-400 flex items-start gap-1.5 px-1">
          <Info className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
          <span>{ui.disclaimer}</span>
        </p>
      </div>
    </ToolPage>
  )
}
