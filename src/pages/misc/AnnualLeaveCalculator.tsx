import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  ANNUAL_LEAVE_PRESETS,
  EXTRA_COMPENSATION_MULTIPLIER,
  MONTHLY_WORKING_DAYS,
  UNUSED_COMPENSATION_MULTIPLIER,
  calculateAnnualLeave,
  type AnnualLeaveErrorCode,
  type AnnualLeaveScenarioPreset,
  type LeaveTierKey,
  type WageInputMode,
} from '../../lib/annualLeaveCalculator'
import {
  AlertCircle,
  AlertTriangle,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  Info,
  Scale,
  Sparkles,
  Trash2,
  Wallet,
} from 'lucide-react'

const QUICK_TOTAL_YEARS = [0.5, 3, 10, 20]
const QUICK_MONTHS = [3, 6, 8, 12]
const QUICK_TAKEN_DAYS = [0, 2, 5, 8]
const QUICK_MONTHLY_SALARIES = [6000, 10000, 15000, 20000]
const QUICK_DAILY_WAGES = [0, 300, 500, 800]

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

export default function AnnualLeaveCalculator() {
  const { language } = useI18n()

  const defaultPreset = ANNUAL_LEAVE_PRESETS[1]
  const [activePresetId, setActivePresetId] = useState<AnnualLeaveScenarioPreset['id'] | null>(
    defaultPreset.id
  )
  const [totalWorkingYears, setTotalWorkingYears] = useState<string>(
    defaultPreset.input.totalWorkingYears
  )
  const [currentCompanyYears, setCurrentCompanyYears] = useState<string>(
    defaultPreset.input.currentCompanyYears
  )
  const [monthsEmployed, setMonthsEmployed] = useState<string>(defaultPreset.input.monthsEmployed)
  const [takenDays, setTakenDays] = useState<string>(defaultPreset.input.takenDays)
  const [wageMode, setWageMode] = useState<WageInputMode>(defaultPreset.input.wageMode)
  const [monthlySalary, setMonthlySalary] = useState<string>(defaultPreset.input.monthlySalary)
  const [dailyWage, setDailyWage] = useState<string>(defaultPreset.input.dailyWage)

  const applyPreset = (preset: AnnualLeaveScenarioPreset) => {
    setActivePresetId(preset.id)
    setTotalWorkingYears(preset.input.totalWorkingYears)
    setCurrentCompanyYears(preset.input.currentCompanyYears)
    setMonthsEmployed(preset.input.monthsEmployed)
    setTakenDays(preset.input.takenDays)
    setWageMode(preset.input.wageMode)
    setMonthlySalary(preset.input.monthlySalary)
    setDailyWage(preset.input.dailyWage)
  }

  const handleClear = () => {
    setActivePresetId(null)
    setTotalWorkingYears('')
    setCurrentCompanyYears('0')
    setMonthsEmployed('12')
    setTakenDays('0')
    setMonthlySalary('')
    setDailyWage('')
  }

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        presetsTitle: 'Quick Example Scenarios (One-Click Fill)',
        presetMeta: {
          'new-hire': {
            title: 'New Hire (Mid-Year Join)',
            desc: '3 yrs total · 0 yrs here · 6 mos · ¥10k/mo',
          },
          'veteran-10y': {
            title: '10-Year Veteran Employee',
            desc: '10 yrs total · 5 yrs here · 12 mos · 4 days taken',
          },
          'mid-year-resign': {
            title: 'Mid-Year Resignation Settlement',
            desc: '12 yrs total · 4 yrs here · 8 mos · 3 days taken',
          },
        } as Record<AnnualLeaveScenarioPreset['id'], { title: string; desc: string }>,
        inputTitle: 'Tenure, Employment & Wage Parameters',
        clear: 'Clear',
        copyResult: 'Copy Result',
        totalYearsLabel: 'Cumulative Working Years',
        totalYearsHint: 'Determines statutory tier (1–9y: 5d, 10–19y: 10d, 20y+: 15d).',
        currentYearsLabel: 'Current Employer Tenure (Years)',
        currentYearsHint: 'Used to clarify new-hire context; cumulative tenure sets the tier.',
        monthsLabel: 'Months Employed This Year (0–12)',
        monthsHint: 'Used for mid-year join or resignation proration.',
        fullYearChip: '12 (Full Year)',
        takenDaysLabel: 'Annual Leave Already Taken (Days)',
        takenDaysHint: 'Days already used in the current calendar year.',
        wageSectionTitle: 'Daily Wage & Unspent Leave Compensation Base',
        modeMonthly: 'Monthly Salary',
        modeDaily: 'Direct Daily Wage',
        monthlySalaryLabel: 'Monthly Gross Wage (CNY)',
        monthlySalaryPlaceholder: 'e.g. 15000',
        dailyWageLabel: 'Daily Wage (CNY/day)',
        dailyWagePlaceholder: 'e.g. 689.66',
        quickPresets: 'Quick Presets',
        monthlyFormulaHint: `Daily wage = Monthly wage ÷ ${MONTHLY_WORKING_DAYS} paid days/month.`,
        dailyFormulaHint: `Equivalent monthly wage = Daily wage × ${MONTHLY_WORKING_DAYS} paid days/month.`,
        emptyHint:
          'Enter cumulative working years, months employed, and wage to calculate annual leave entitlement and unspent leave compensation.',
        alertUnderOneYearTitle: 'Cumulative tenure under 1 year (0 statutory days)',
        alertUnderOneYearDesc:
          'Under the Paid Annual Leave Regulations, employees must have worked continuously for 12+ months to qualify for statutory paid annual leave.',
        alertNewToCompanyTitle: 'New to current employer with 1+ year cumulative experience',
        alertNewToCompanyDesc: (total: string, full: number, months: string, entitled: number) =>
          `Statutory tier is based on cumulative working years (${total} yrs → ${full} days/yr), not just current company tenure. Prorated for ${months} months employed this year → ${entitled} days.`,
        alertOverTakenTitle: (over: string) =>
          `Leave taken exceeds entitlement by ${over} day(s)`,
        alertOverTakenDesc: (taken: string, entitled: number) =>
          `You have taken ${taken} days while prorated entitlement is ${entitled} days. Remaining leave and unspent compensation are 0. Under Art. 12 of the Implementing Measures, employers generally do not claw back excess leave already taken.`,
        alertZeroWageTitle: 'Daily wage is ¥0.00',
        alertZeroWageDesc:
          'Leave days are calculated normally, while unspent annual leave compensation is ¥0.00. Enter an actual monthly or daily wage above to estimate 300% compensation.',
        kpiEntitledTitle: 'Entitled Annual Leave',
        kpiEntitledSub: (full: number, months: string, raw: string, discarded: string) =>
          months === '12'
            ? `Full year (${full} days statutory tier)`
            : `${full} × ${months}/12 = ${raw}d (floor${Number(discarded) > 0 ? `, -${discarded}d` : ''})`,
        kpiTakenTitle: 'Leave Already Taken',
        kpiTakenSubNormal: (pct: string) => `${pct}% of entitled leave used`,
        kpiTakenSubOver: (over: string) => `Exceeded entitlement by ${over}d`,
        kpiRemainingTitle: 'Remaining Unspent Leave',
        kpiRemainingSub: (days: string) =>
          Number(days) > 0 ? 'Eligible for 300% compensation' : 'No unspent statutory days left',
        kpiCompTitle: 'Unspent Leave Compensation (300%)',
        kpiCompSub: (extra200: string) =>
          `Incl. 100% regular pay + ¥${extra200} extra (200%)`,
        progressTitle: 'Annual Leave Usage Overview',
        legendTaken: 'Taken',
        legendRemaining: 'Remaining',
        legendOver: 'Over-taken',
        daysUnit: 'days',
        tableTitle: 'Proration & Compensation Breakdown',
        colItem: 'Item',
        colRule: 'Formula / Basis',
        colValue: 'Result',
        rowTier: 'Statutory Full-Year Entitlement',
        tierLabels: {
          under_1: '< 1 year cumulative tenure',
          tier_1_10: '1 to < 10 years cumulative tenure',
          tier_10_20: '10 to < 20 years cumulative tenure',
          tier_20_plus: '20+ years cumulative tenure',
        } as Record<LeaveTierKey, string>,
        rowProration: 'Current-Year Prorated Entitlement',
        ruleProrationFull: (full: number) => `Full year (12/12 months) → ${full} days`,
        ruleProrationPart: (full: number, months: string, raw: string, discarded: string) =>
          `${full} × ${months} ÷ 12 = ${raw}d (fraction < 1 day discarded: ${discarded}d)`,
        rowTaken: 'Annual Leave Taken This Year',
        ruleTakenNormal: 'Used within annual entitlement',
        ruleTakenOver: (over: string) => `Includes ${over} day(s) beyond prorated entitlement`,
        rowRemaining: 'Remaining Unspent Days',
        ruleRemaining: (entitled: number, taken: string) =>
          `max(0, ${entitled} − ${taken})`,
        rowDailyWage: 'Daily Wage Base',
        ruleDailyMonthly: (m: string) => `¥${m} ÷ ${MONTHLY_WORKING_DAYS} days/month`,
        ruleDailyDirect: 'Directly entered daily wage',
        rowComp300: 'Unspent Leave Compensation (300%)',
        ruleComp300: (rem: string, daily: string) =>
          `${rem} days × ¥${daily} × ${UNUSED_COMPENSATION_MULTIPLIER}00%`,
        rowExtra200: 'Additional Payout Above Normal Pay (200%)',
        ruleExtra200: (rem: string, daily: string) =>
          `${rem} days × ¥${daily} × ${EXTRA_COMPENSATION_MULTIPLIER}00% (if normal 100% wage already paid)`,
        refTitle: 'Regulations on Paid Annual Leave of Employees — Reference Rules',
        colTenure: 'Cumulative Working Years',
        colStatDays: 'Statutory Days',
        colNote: 'Rule Details',
        refRows: [
          {
            tenure: '< 1 year (not continuously 12 months)',
            days: '0 days',
            note: 'Paid annual leave applies after 12+ months of continuous work.',
          },
          {
            tenure: '1 year ≤ tenure < 10 years',
            days: '5 days / year',
            note: 'National statutory holidays and weekends do not count toward annual leave.',
          },
          {
            tenure: '10 years ≤ tenure < 20 years',
            days: '10 days / year',
            note: 'Counted across all previous and current employers (cumulative tenure).',
          },
          {
            tenure: 'tenure ≥ 20 years',
            days: '15 days / year',
            note: 'Prorated on join/resignation year: floor(days × months / 12); unspent days paid at 300% daily wage.',
          },
        ],
        disclaimer:
          'For reference only. Calculated according to China’s Regulations on Paid Annual Leave of Employees and Implementing Measures (proration drops fractions under 1 day; unspent compensation at 300% daily wage including 100% regular pay). Actual settlement depends on company policy, calendar-day vs. month proration practice, and local labor rules.',
        copySummary: (d: {
          totalYears: string
          currentYears: string
          months: string
          fullYearDays: number
          entitledDays: number
          takenDays: string
          remainingDays: string
          dailyWage: string
          comp300: string
          extra200: string
        }) =>
          [
            'Annual Leave Calculator Result',
            `Tenure: ${d.totalYears} yrs cumulative (${d.currentYears} yrs at current employer) | Employed: ${d.months} mos/yr`,
            `Full-Year Tier: ${d.fullYearDays} days | Prorated Entitled: ${d.entitledDays} days`,
            `Taken: ${d.takenDays} days | Remaining: ${d.remainingDays} days`,
            `Daily Wage: ¥${d.dailyWage} | Unspent Compensation (300%): ¥${d.comp300} (extra 200%: ¥${d.extra200})`,
            'Note: For reference only under China Paid Annual Leave Regulations.',
          ].join('\n'),
        errors: {
          invalid_total_years: 'Cumulative working years must be a valid number.',
          total_years_out_of_range: 'Cumulative working years must be between 0 and 80.',
          invalid_current_years: 'Current employer tenure must be a valid number.',
          current_years_out_of_range: 'Current employer tenure must be between 0 and 80.',
          current_years_exceed_total:
            'Current employer tenure cannot exceed cumulative working years.',
          invalid_months_employed: 'Months employed this year must be a valid number.',
          months_employed_out_of_range: 'Months employed this year must be between 0 and 12.',
          invalid_taken_days: 'Leave days already taken must be a valid number.',
          taken_days_out_of_range: 'Leave days already taken must be between 0 and 365.',
          empty_wage: 'Please enter a monthly salary or daily wage (enter 0 if testing zero wage).',
          invalid_wage: 'Wage must be a non-negative valid number.',
          wage_out_of_range: 'Wage exceeds the supported maximum.',
        } as Record<AnnualLeaveErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        presetsTitle: 'サンプルシナリオ（ワンクリック入力）',
        presetMeta: {
          'new-hire': {
            title: '中途入社・入社初年度',
            desc: '通算3年・現職0年・在籍6ヶ月・月給¥10,000',
          },
          'veteran-10y': {
            title: '勤続10年のベテラン社員',
            desc: '通算10年・現職5年・在籍12ヶ月・取得4日',
          },
          'mid-year-resign': {
            title: '年度途中の退職精算',
            desc: '通算12年・現職4年・在籍8ヶ月・取得3日',
          },
        } as Record<AnnualLeaveScenarioPreset['id'], { title: string; desc: string }>,
        inputTitle: '勤続年数・在籍月数・賃金パラメータ',
        clear: 'クリア',
        copyResult: '結果をコピー',
        totalYearsLabel: '通算勤務年数（累計工齢）',
        totalYearsHint: '法定付与日数を決定（1〜9年: 5日、10〜19年: 10日、20年以上: 15日）。',
        currentYearsLabel: '現職での勤続年数（本単位工齢）',
        currentYearsHint: '現職での在籍年数。法定ランク自体は通算勤務年数で決まります。',
        monthsLabel: '今年の在籍月数（0〜12 ヶ月）',
        monthsHint: '入社初年度や年度途中退職時の按分計算に使用します。',
        fullYearChip: '12ヶ月（通年）',
        takenDaysLabel: '今年すでに取得した有給日数',
        takenDaysHint: '本年度に取得済みの年次有給休暇日数。',
        wageSectionTitle: '日給および未消化補償の計算基準',
        modeMonthly: '月給から換算',
        modeDaily: '日給を直接入力',
        monthlySalaryLabel: '月給（元）',
        monthlySalaryPlaceholder: '例: 15000',
        dailyWageLabel: '日給（元/日）',
        dailyWagePlaceholder: '例: 689.66',
        quickPresets: 'クイック入力',
        monthlyFormulaHint: `日給 = 月給 ÷ ${MONTHLY_WORKING_DAYS} 日（月平均所定給与日数）`,
        dailyFormulaHint: `換算月給 = 日給 × ${MONTHLY_WORKING_DAYS} 日`,
        emptyHint:
          '通算勤務年数・在籍月数・賃金を入力すると、年次有給付与日数と未消化補償額をリアルタイム試算します。',
        alertUnderOneYearTitle: '通算勤務年数が 1 年未満のため、今年の法定年休は 0 日です',
        alertUnderOneYearDesc:
          '中国《職工帯薪年休假条例》により、連続勤務 12 ヶ月以上で法定年次有給休暇の対象となります。',
        alertNewToCompanyTitle: '通算 1 年以上・現職 1 年未満（今年入社按分）',
        alertNewToCompanyDesc: (total: string, full: number, months: string, entitled: number) =>
          `法定日数は現職のみではなく通算勤務年数（${total} 年 → 年間 ${full} 日）で判定され、今年の在籍 ${months} ヶ月分で按分すると ${entitled} 日になります。`,
        alertOverTakenTitle: (over: string) => `取得日数が付与日数を ${over} 日超過しています`,
        alertOverTakenDesc: (taken: string, entitled: number) =>
          `取得済み ${taken} 日に対し、按分付与日数は ${entitled} 日です。残日数と未消化補償は 0 となります。なお実施弁法第12条に基づき、超過取得分を遡って返還・控除しないのが原則です。`,
        alertZeroWageTitle: '日給が ¥0.00 です',
        alertZeroWageDesc:
          '有給日数は通常通り試算されますが、未消化補償額は ¥0.00 となります。300% 補償額を試算する場合は実際の月給または日給を入力してください。',
        kpiEntitledTitle: '今年の付与日数（応休）',
        kpiEntitledSub: (full: number, months: string, raw: string, discarded: string) =>
          months === '12'
            ? `通年基準（法定 ${full} 日ランク）`
            : `${full} × ${months}/12 = ${raw}日（端数切捨${Number(discarded) > 0 ? ` -${discarded}日` : ''}）`,
        kpiTakenTitle: '今年の取得済み日数',
        kpiTakenSubNormal: (pct: string) => `付与日数の ${pct}% を消化`,
        kpiTakenSubOver: (over: string) => `付与日数を ${over} 日超過`,
        kpiRemainingTitle: '残りの未消化日数',
        kpiRemainingSub: (days: string) =>
          Number(days) > 0 ? '未消化分は 300% 補償対象' : '未消化の法定日数はありません',
        kpiCompTitle: '未消化年休補償額（300%）',
        kpiCompSub: (extra200: string) =>
          `通常賃金 100% ＋ 追加補償 200%（¥${extra200}）を含む`,
        progressTitle: '年休消化状況',
        legendTaken: '取得済み',
        legendRemaining: '未消化',
        legendOver: '超過取得',
        daysUnit: '日',
        tableTitle: '按分・補償計算明細',
        colItem: '項目',
        colRule: '計算式・根拠',
        colValue: '結果',
        rowTier: '法定年間付与基準',
        tierLabels: {
          under_1: '通算 1 年未満',
          tier_1_10: '通算 1 年以上 10 年未満',
          tier_10_20: '通算 10 年以上 20 年未満',
          tier_20_plus: '通算 20 年以上',
        } as Record<LeaveTierKey, string>,
        rowProration: '今年の按分付与日数',
        ruleProrationFull: (full: number) => `通年在籍（12/12 ヶ月）→ ${full} 日`,
        ruleProrationPart: (full: number, months: string, raw: string, discarded: string) =>
          `${full} × ${months} ÷ 12 = ${raw} 日（1 日未満切捨: ${discarded} 日）`,
        rowTaken: '今年すでに取得した日数',
        ruleTakenNormal: '付与枠内での取得',
        ruleTakenOver: (over: string) => `按分付与を ${over} 日超過して取得`,
        rowRemaining: '残り未消化日数',
        ruleRemaining: (entitled: number, taken: string) => `max(0, ${entitled} − ${taken})`,
        rowDailyWage: '日給単価',
        ruleDailyMonthly: (m: string) => `¥${m} ÷ ${MONTHLY_WORKING_DAYS} 日/月`,
        ruleDailyDirect: '直接入力の日給',
        rowComp300: '未消化年休補償（300%）',
        ruleComp300: (rem: string, daily: string) =>
          `${rem} 日 × ¥${daily} × ${UNUSED_COMPENSATION_MULTIPLIER}00%`,
        rowExtra200: '通常給与とは別の追加支給分（200%）',
        ruleExtra200: (rem: string, daily: string) =>
          `${rem} 日 × ¥${daily} × ${EXTRA_COMPENSATION_MULTIPLIER}00%（通常 100% 支給済みの場合の差額）`,
        refTitle: '中国《職工帯薪年休假条例》法定日数・補償の参考基準',
        colTenure: '通算勤務年数',
        colStatDays: '法定年休',
        colNote: 'ルール説明',
        refRows: [
          {
            tenure: '1 年未満（連続勤務 12 ヶ月未満）',
            days: '0 日',
            note: '連続勤務満 12 ヶ月以上で年次有給休暇の対象となります。',
          },
          {
            tenure: '満 1 年以上 10 年未満',
            days: '5 日 / 年',
            note: '法定祝日・休日は年休日数に含まれません。',
          },
          {
            tenure: '満 10 年以上 20 年未満',
            days: '10 日 / 年',
            note: '前職を含む通算勤務年数で判定されます。',
          },
          {
            tenure: '満 20 年以上',
            days: '15 日 / 年',
            note: '入退社年は在籍割合で按分（1 日未満切捨）。未消化分は日給の 300% で精算。',
          },
        ],
        disclaimer:
          '注：本ツールは中国《職工帯薪年休假条例》および実施弁法の参考基準に基づく試算であり、参考用です。実際の付与・精算は勤務先規定および現地労働部門の運用をご確認ください。',
        copySummary: (d: {
          totalYears: string
          currentYears: string
          months: string
          fullYearDays: number
          entitledDays: number
          takenDays: string
          remainingDays: string
          dailyWage: string
          comp300: string
          extra200: string
        }) =>
          [
            '年次有給休暇 試算結果',
            `勤務年数: 通算 ${d.totalYears} 年（現職 ${d.currentYears} 年） | 今年在籍: ${d.months} ヶ月`,
            `年間基準: ${d.fullYearDays} 日 | 按分後付与: ${d.entitledDays} 日`,
            `取得済み: ${d.takenDays} 日 | 未消化: ${d.remainingDays} 日`,
            `日給: ¥${d.dailyWage} | 未消化補償 (300%): ¥${d.comp300}（追加200%分: ¥${d.extra200}）`,
            '※参考試算です。実務は就業規則および労働規定に準じます。',
          ].join('\n'),
        errors: {
          invalid_total_years: '通算勤務年数は有効な数値を入力してください。',
          total_years_out_of_range: '通算勤務年数は 0〜80 年の範囲で入力してください。',
          invalid_current_years: '現職勤続年数は有効な数値を入力してください。',
          current_years_out_of_range: '現職勤続年数は 0〜80 年の範囲で入力してください。',
          current_years_exceed_total: '現職勤続年数は通算勤務年数を超えることはできません。',
          invalid_months_employed: '在籍月数は有効な数値を入力してください。',
          months_employed_out_of_range: '在籍月数は 0〜12 ヶ月の範囲で入力してください。',
          invalid_taken_days: '取得済み日数は有効な数値を入力してください。',
          taken_days_out_of_range: '取得済み日数は 0〜365 日の範囲で入力してください。',
          empty_wage: '月給または日給を入力してください（0 円確認時は 0 を入力）。',
          invalid_wage: '賃金は 0 以上の有効な数値を入力してください。',
          wage_out_of_range: '賃金がサポート上限を超えています。',
        } as Record<AnnualLeaveErrorCode, string>,
      }
    }

    return {
      presetsTitle: '示例场景一键填入',
      presetMeta: {
        'new-hire': {
          title: '新人入职当年',
          desc: '累计 3 年 · 本单位 0 年 · 在职 6 个月 · 月薪 ¥10,000',
        },
        'veteran-10y': {
          title: '10 年工龄老员工',
          desc: '累计 10 年 · 本单位 5 年 · 在职 12 个月 · 已休 4 天',
        },
        'mid-year-resign': {
          title: '年中离职结算',
          desc: '累计 12 年 · 本单位 4 年 · 在职 8 个月 · 已休 3 天',
        },
      } as Record<AnnualLeaveScenarioPreset['id'], { title: string; desc: string }>,
      inputTitle: '工龄、在职月数与工资参数',
      clear: '清空',
      copyResult: '复制结果',
      totalYearsLabel: '累计工作年限（年）',
      totalYearsHint: '决定法定年假档位：满 1 年 5 天、满 10 年 10 天、满 20 年 15 天。',
      currentYearsLabel: '本单位工龄（年）',
      currentYearsHint: '用于区分社会工龄与本单位工龄；法定档位按累计工龄计算。',
      monthsLabel: '当年在职月数（0–12 个月）',
      monthsHint: '新入职或离职当年按比例折算（折算不足 1 天部分不计）。',
      fullYearChip: '12（全年）',
      takenDaysLabel: '当年已休年假天数（天）',
      takenDaysHint: '本年度内已休完的法定年假天数。',
      wageSectionTitle: '日工资与未休年假补偿基数',
      modeMonthly: '输入月工资',
      modeDaily: '输入日工资',
      monthlySalaryLabel: '月工资基数（元）',
      monthlySalaryPlaceholder: '例如：15000',
      dailyWageLabel: '日工资（元/天）',
      dailyWagePlaceholder: '例如：689.66',
      quickPresets: '常用预设',
      monthlyFormulaHint: `折算公式：日工资 = 月工资 ÷ ${MONTHLY_WORKING_DAYS} 天（月平均计薪天数）`,
      dailyFormulaHint: `折算月工资 = 日工资 × ${MONTHLY_WORKING_DAYS} 天`,
      emptyHint: '请输入累计工作年限、在职月数与工资基数，即可实时算清应休年假与未休补偿。',
      alertUnderOneYearTitle: '累计工作年限不足 1 年，当年法定年假为 0 天',
      alertUnderOneYearDesc:
        '根据《职工带薪年休假条例》，职工连续工作满 12 个月以上的，方可享受法定带薪年休假。',
      alertNewToCompanyTitle: '累计工龄满 1 年但本单位工龄不足 1 年（按新入职当年折算）',
      alertNewToCompanyDesc: (total: string, full: number, months: string, entitled: number) =>
        `年休假档位按累计工作年限（${total} 年 → 满年 ${full} 天）确定，而非仅看本单位工龄；再按本单位当年在职 ${months} 个月折算，应休 ${entitled} 天。`,
      alertOverTakenTitle: (over: string) => `已休年假超出当年应休 ${over} 天`,
      alertOverTakenDesc: (taken: string, entitled: number) =>
        `当前已休 ${taken} 天，超出当年折算应休 ${entitled} 天。剩余未休天数与未休补偿均按 0 计算；依据《企业职工带薪年休假实施办法》第十二条，用人单位多安排或职工已多休的年假一般不再扣回工资。`,
      alertZeroWageTitle: '日工资为 ¥0.00',
      alertZeroWageDesc:
        '应休与剩余年假天数已正常计算，未休年假补偿金额按 ¥0.00 显示；如需测算 300% 补偿金额，请填写实际月工资或日工资。',
      kpiEntitledTitle: '当年应休年假',
      kpiEntitledSub: (full: number, months: string, raw: string, discarded: string) =>
        months === '12'
          ? `全年在职（法定 ${full} 天档）`
          : `${full} × ${months}/12 = ${raw} 天（舍去零头${Number(discarded) > 0 ? ` ${discarded} 天` : ''}）`,
      kpiTakenTitle: '当年已休天数',
      kpiTakenSubNormal: (pct: string) => `已使用应休天数的 ${pct}%`,
      kpiTakenSubOver: (over: string) => `超出应休 ${over} 天`,
      kpiRemainingTitle: '剩余未休天数',
      kpiRemainingSub: (days: string) =>
        Number(days) > 0 ? '可按 300% 折算未休补偿' : '当前无剩余未休年假',
      kpiCompTitle: '未休年假补偿（300%）',
      kpiCompSub: (extra200: string) => `含正常工资 100% + 额外补偿 200%（¥${extra200}）`,
      progressTitle: '年假使用情况分布',
      legendTaken: '已休',
      legendRemaining: '剩余未休',
      legendOver: '超休',
      daysUnit: '天',
      tableTitle: '年假折算与未休补偿明细',
      colItem: '项目',
      colRule: '计算公式 / 法规口径',
      colValue: '结果',
      rowTier: '法定满年应休档位',
      tierLabels: {
        under_1: '累计工作不满 1 年',
        tier_1_10: '累计工作满 1 年不满 10 年',
        tier_10_20: '累计工作满 10 年不满 20 年',
        tier_20_plus: '累计工作满 20 年以上',
      } as Record<LeaveTierKey, string>,
      rowProration: '当年折算应休天数',
      ruleProrationFull: (full: number) => `全年在职（12/12 个月）→ ${full} 天`,
      ruleProrationPart: (full: number, months: string, raw: string, discarded: string) =>
        `${full} × ${months} ÷ 12 = ${raw} 天（不足 1 天舍去：${discarded} 天）`,
      rowTaken: '当年已休年假天数',
      ruleTakenNormal: '在应休额度内正常休假',
      ruleTakenOver: (over: string) => `已休天数超出折算应休 ${over} 天`,
      rowRemaining: '当年剩余未休天数',
      ruleRemaining: (entitled: number, taken: string) => `max(0, ${entitled} − ${taken})`,
      rowDailyWage: '日工资基数',
      ruleDailyMonthly: (m: string) => `¥${m} ÷ ${MONTHLY_WORKING_DAYS} 天/月`,
      ruleDailyDirect: '直接输入的日工资',
      rowComp300: '未休年假补偿金额（300% 口径）',
      ruleComp300: (rem: string, daily: string) =>
        `${rem} 天 × ¥${daily} × ${UNUSED_COMPENSATION_MULTIPLIER}00%`,
      rowExtra200: '另行额外支付部分（200% 口径）',
      ruleExtra200: (rem: string, daily: string) =>
        `${rem} 天 × ¥${daily} × ${EXTRA_COMPENSATION_MULTIPLIER}00%（若出勤期间正常 100% 工资已发）`,
      refTitle: '《职工带薪年休假条例》及《实施办法》法规依据速查',
      colTenure: '累计工作年限',
      colStatDays: '法定年假天数',
      colNote: '说明',
      refRows: [
        {
          tenure: '不满 1 年（连续工作未满 12 个月）',
          days: '0 天',
          note: '职工连续工作满 12 个月以上的，享受带薪年休假。',
        },
        {
          tenure: '满 1 年不满 10 年',
          days: '5 天 / 年',
          note: '国家法定休假日、休息日不计入年休假的假期。',
        },
        {
          tenure: '满 10 年不满 20 年',
          days: '10 天 / 年',
          note: '按累计工作时间（含不同用人单位工龄）合并计算。',
        },
        {
          tenure: '满 20 年及以上',
          days: '15 天 / 年',
          note: '入职/离职当年按在职比例折算（不足 1 整天不计）；未休部分按日工资 300% 支付报酬。',
        },
      ],
      disclaimer:
        '免责提示：本工具依据中国《职工带薪年休假条例》及《企业职工带薪年休假实施办法》参考口径测算（折算不足 1 天部分不计，未休按日工资 300% 计算，其中含正常工作期间 100% 工资），仅供参考；实际天数与结算金额以用人单位制度、精确日历天数折算及当地劳动仲裁/人社部门口径为准。',
      copySummary: (d: {
        totalYears: string
        currentYears: string
        months: string
        fullYearDays: number
        entitledDays: number
        takenDays: string
        remainingDays: string
        dailyWage: string
        comp300: string
        extra200: string
      }) =>
        [
          '年假计算器测算结果',
          `工龄：累计 ${d.totalYears} 年（本单位 ${d.currentYears} 年） | 当年在职：${d.months} 个月`,
          `法定满年：${d.fullYearDays} 天 | 当年折算应休：${d.entitledDays} 天`,
          `已休：${d.takenDays} 天 | 剩余未休：${d.remainingDays} 天`,
          `日工资：¥${d.dailyWage} | 未休补偿（300%）：¥${d.comp300}（额外 200% 部分：¥${d.extra200}）`,
          '注：依据《职工带薪年休假条例》参考口径测算，仅供参考。',
        ].join('\n'),
      errors: {
        invalid_total_years: '累计工作年限必须是有效数字。',
        total_years_out_of_range: '累计工作年限须在 0–80 年之间。',
        invalid_current_years: '本单位工龄必须是有效数字。',
        current_years_out_of_range: '本单位工龄须在 0–80 年之间。',
        current_years_exceed_total: '本单位工龄不能大于累计工作年限。',
        invalid_months_employed: '当年在职月数必须是有效数字。',
        months_employed_out_of_range: '当年在职月数须在 0–12 个月之间。',
        invalid_taken_days: '当年已休年假天数必须是有效数字。',
        taken_days_out_of_range: '当年已休年假天数须在 0–365 天之间。',
        empty_wage: '请输入月工资或日工资（如需测算零工资边界可输入 0）。',
        invalid_wage: '工资基数必须是不小于 0 的有效数字。',
        wage_out_of_range: '工资基数超出支持上限。',
      } as Record<AnnualLeaveErrorCode, string>,
    }
  }, [language])

  const outcome = useMemo(
    () =>
      calculateAnnualLeave({
        totalWorkingYears,
        currentCompanyYears,
        monthsEmployed,
        takenDays,
        wageMode,
        monthlySalary,
        dailyWage,
      }),
    [
      totalWorkingYears,
      currentCompanyYears,
      monthsEmployed,
      takenDays,
      wageMode,
      monthlySalary,
      dailyWage,
    ]
  )

  const copyText = useMemo(() => {
    if (!outcome.ok) return ''
    const d = outcome.data
    return ui.copySummary({
      totalYears: formatTrim(d.totalWorkingYears),
      currentYears: formatTrim(d.currentCompanyYears),
      months: formatTrim(d.monthsEmployed),
      fullYearDays: d.fullYearDays,
      entitledDays: d.entitledDays,
      takenDays: formatTrim(d.takenDays),
      remainingDays: formatTrim(d.remainingDays),
      dailyWage: formatMoney(d.dailyWage),
      comp300: formatMoney(d.compensationAmount),
      extra200: formatMoney(d.extraCompensation200),
    })
  }, [outcome, ui])

  const hasWageInput = (wageMode === 'monthly' ? monthlySalary : dailyWage).trim() !== ''
  const errorList = 'errors' in outcome ? outcome.errors : []
  const nonEmptyWageErrors = errorList.filter(e => e !== 'empty_wage')

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Scenario Presets */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            <Sparkles className="w-3.5 h-3.5 text-orange-500" />
            <span>{ui.presetsTitle}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {ANNUAL_LEAVE_PRESETS.map(preset => {
              const meta = ui.presetMeta[preset.id]
              const isActive = activePresetId === preset.id
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`text-left p-3 rounded-xl border transition-all ${
                    isActive
                      ? 'border-orange-500 bg-orange-50/70 dark:bg-orange-950/30 shadow-sm'
                      : 'border-gray-200 dark:border-gray-800 hover:border-orange-300 dark:hover:border-orange-700 bg-gray-50/50 dark:bg-gray-800/30'
                  }`}
                >
                  <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {meta.title}
                  </div>
                  <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 font-mono">
                    {meta.desc}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Main Input Card */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
              <Briefcase className="w-4 h-4 text-orange-500" />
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

          {/* Tenure & Months Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Total Working Years */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                {ui.totalYearsLabel}
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="0.5"
                min="0"
                max="80"
                value={totalWorkingYears}
                onChange={e => {
                  setActivePresetId(null)
                  setTotalWorkingYears(e.target.value)
                }}
                placeholder="10"
                className="w-full px-3.5 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
              />
              <div className="flex flex-wrap gap-1.5">
                {QUICK_TOTAL_YEARS.map(y => {
                  const active =
                    Number(totalWorkingYears) === y && totalWorkingYears.trim() !== ''
                  return (
                    <button
                      key={y}
                      type="button"
                      onClick={() => {
                        setActivePresetId(null)
                        setTotalWorkingYears(String(y))
                        if (Number(currentCompanyYears) > y) {
                          setCurrentCompanyYears(String(y))
                        }
                      }}
                      className={`px-2.5 py-1 rounded-md border text-xs font-mono transition-colors ${
                        active
                          ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-orange-300'
                      }`}
                    >
                      {y}y
                    </button>
                  )
                })}
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">{ui.totalYearsHint}</p>
            </div>

            {/* Current Company Years */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                {ui.currentYearsLabel}
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="0.5"
                min="0"
                max="80"
                value={currentCompanyYears}
                onChange={e => {
                  setActivePresetId(null)
                  setCurrentCompanyYears(e.target.value)
                }}
                placeholder="0"
                className="w-full px-3.5 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400">{ui.currentYearsHint}</p>
            </div>

            {/* Months Employed in Year */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                {ui.monthsLabel}
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="1"
                min="0"
                max="12"
                value={monthsEmployed}
                onChange={e => {
                  setActivePresetId(null)
                  setMonthsEmployed(e.target.value)
                }}
                placeholder="12"
                className="w-full px-3.5 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
              />
              <div className="flex flex-wrap gap-1.5">
                {QUICK_MONTHS.map(m => {
                  const active = Number(monthsEmployed) === m && monthsEmployed.trim() !== ''
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        setActivePresetId(null)
                        setMonthsEmployed(String(m))
                      }}
                      className={`px-2.5 py-1 rounded-md border text-xs font-mono transition-colors ${
                        active
                          ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-orange-300'
                      }`}
                    >
                      {m === 12 ? ui.fullYearChip : `${m}m`}
                    </button>
                  )
                })}
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">{ui.monthsHint}</p>
            </div>

            {/* Taken Days */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                {ui.takenDaysLabel}
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="0.5"
                min="0"
                max="365"
                value={takenDays}
                onChange={e => {
                  setActivePresetId(null)
                  setTakenDays(e.target.value)
                }}
                placeholder="0"
                className="w-full px-3.5 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
              />
              <div className="flex flex-wrap gap-1.5">
                {QUICK_TAKEN_DAYS.map(d => {
                  const active = Number(takenDays) === d && takenDays.trim() !== ''
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => {
                        setActivePresetId(null)
                        setTakenDays(String(d))
                      }}
                      className={`px-2.5 py-1 rounded-md border text-xs font-mono transition-colors ${
                        active
                          ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-orange-300'
                      }`}
                    >
                      {d} {ui.daysUnit}
                    </button>
                  )
                })}
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">{ui.takenDaysHint}</p>
            </div>
          </div>

          {/* Wage Input Section */}
          <div className="pt-4 border-t border-gray-100 dark:border-gray-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                <Wallet className="w-4 h-4 text-orange-500" />
                {ui.wageSectionTitle}
              </span>
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setActivePresetId(null)
                    setWageMode('monthly')
                  }}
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
                  onClick={() => {
                    setActivePresetId(null)
                    setWageMode('daily')
                  }}
                  className={`px-3 py-1 font-medium transition-colors ${
                    wageMode === 'daily'
                      ? 'bg-orange-500 text-white'
                      : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  {ui.modeDaily}
                </button>
              </div>
            </div>

            {wageMode === 'monthly' ? (
              <div className="space-y-2.5">
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                  {ui.monthlySalaryLabel}
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="any"
                  min="0"
                  value={monthlySalary}
                  onChange={e => {
                    setActivePresetId(null)
                    setMonthlySalary(e.target.value)
                  }}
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
                        onClick={() => {
                          setActivePresetId(null)
                          setMonthlySalary(String(amount))
                        }}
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
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                  {ui.dailyWageLabel}
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="any"
                  min="0"
                  value={dailyWage}
                  onChange={e => {
                    setActivePresetId(null)
                    setDailyWage(e.target.value)
                  }}
                  placeholder={ui.dailyWagePlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {ui.quickPresets}:
                  </span>
                  {QUICK_DAILY_WAGES.map(amount => {
                    const active = Number(dailyWage) === amount && dailyWage.trim() !== ''
                    return (
                      <button
                        key={amount}
                        type="button"
                        onClick={() => {
                          setActivePresetId(null)
                          setDailyWage(String(amount))
                        }}
                        className={`px-3 py-1 rounded-lg border text-xs font-mono font-medium transition-colors ${
                          active
                            ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400'
                            : 'border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-orange-300 dark:hover:border-orange-700'
                        }`}
                      >
                        ¥{amount}
                      </button>
                    )
                  })}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">{ui.dailyFormulaHint}</p>
              </div>
            )}
          </div>

          {/* Validation Errors */}
          {'errors' in outcome && (hasWageInput || nonEmptyWageErrors.length > 0) && (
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
            {/* Boundary Prompts */}
            {(outcome.data.isUnderOneYear ||
              outcome.data.isNewToCompanyWithPriorExp ||
              outcome.data.isOverTaken ||
              outcome.data.isZeroWage) && (
              <div className="space-y-2.5">
                {outcome.data.isUnderOneYear && (
                  <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/80 dark:bg-amber-950/30 p-4 flex items-start gap-3">
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
                    <div className="text-xs sm:text-sm text-amber-800 dark:text-amber-200 space-y-0.5">
                      <div className="font-semibold">{ui.alertUnderOneYearTitle}</div>
                      <p className="text-amber-700 dark:text-amber-300/90 leading-relaxed">
                        {ui.alertUnderOneYearDesc}
                      </p>
                    </div>
                  </div>
                )}

                {outcome.data.isNewToCompanyWithPriorExp && (
                  <div className="rounded-xl border border-sky-200 dark:border-sky-900/60 bg-sky-50/80 dark:bg-sky-950/30 p-4 flex items-start gap-3">
                    <CheckCircle2 className="w-4 h-4 text-sky-600 dark:text-sky-400 mt-0.5 flex-shrink-0" />
                    <div className="text-xs sm:text-sm text-sky-900 dark:text-sky-100 space-y-0.5">
                      <div className="font-semibold">{ui.alertNewToCompanyTitle}</div>
                      <p className="text-sky-800/90 dark:text-sky-300/90 leading-relaxed">
                        {ui.alertNewToCompanyDesc(
                          formatTrim(outcome.data.totalWorkingYears),
                          outcome.data.fullYearDays,
                          formatTrim(outcome.data.monthsEmployed),
                          outcome.data.entitledDays
                        )}
                      </p>
                    </div>
                  </div>
                )}

                {outcome.data.isOverTaken && (
                  <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/80 dark:bg-rose-950/30 p-4 flex items-start gap-3">
                    <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 mt-0.5 flex-shrink-0" />
                    <div className="text-xs sm:text-sm text-rose-900 dark:text-rose-100 space-y-0.5">
                      <div className="font-semibold">
                        {ui.alertOverTakenTitle(formatTrim(outcome.data.overTakenDays))}
                      </div>
                      <p className="text-rose-800/90 dark:text-rose-300/90 leading-relaxed">
                        {ui.alertOverTakenDesc(
                          formatTrim(outcome.data.takenDays),
                          outcome.data.entitledDays
                        )}
                      </p>
                    </div>
                  </div>
                )}

                {outcome.data.isZeroWage && (
                  <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/80 dark:bg-amber-950/30 p-4 flex items-start gap-3">
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
                    <div className="text-xs sm:text-sm text-amber-800 dark:text-amber-200 space-y-0.5">
                      <div className="font-semibold">{ui.alertZeroWageTitle}</div>
                      <p className="text-amber-700 dark:text-amber-300/90 leading-relaxed">
                        {ui.alertZeroWageDesc}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-xl border border-sky-200 dark:border-sky-900/60 bg-sky-50/70 dark:bg-sky-950/30 p-4">
                <div className="text-xs font-medium text-sky-700 dark:text-sky-400">
                  {ui.kpiEntitledTitle}
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-sky-700 dark:text-sky-300">
                  {outcome.data.entitledDays} {ui.daysUnit}
                </div>
                <div className="mt-1 text-xs text-sky-600/90 dark:text-sky-400/80 font-mono">
                  {ui.kpiEntitledSub(
                    outcome.data.fullYearDays,
                    formatTrim(outcome.data.monthsEmployed),
                    formatTrim(outcome.data.rawProratedDays),
                    formatTrim(outcome.data.discardedFractionDays)
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.kpiTakenTitle}
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  {formatTrim(outcome.data.takenDays)} {ui.daysUnit}
                </div>
                <div
                  className={`mt-1 text-xs font-mono ${
                    outcome.data.isOverTaken
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-gray-500 dark:text-gray-400'
                  }`}
                >
                  {outcome.data.isOverTaken
                    ? ui.kpiTakenSubOver(formatTrim(outcome.data.overTakenDays))
                    : ui.kpiTakenSubNormal(
                        outcome.data.entitledDays > 0
                          ? formatTrim((outcome.data.takenDays / outcome.data.entitledDays) * 100)
                          : '0'
                      )}
                </div>
              </div>

              <div className="rounded-xl border border-orange-200 dark:border-orange-900/60 bg-orange-50/70 dark:bg-orange-950/30 p-4">
                <div className="text-xs font-medium text-orange-700 dark:text-orange-400">
                  {ui.kpiRemainingTitle}
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-orange-700 dark:text-orange-300">
                  {formatTrim(outcome.data.remainingDays)} {ui.daysUnit}
                </div>
                <div className="mt-1 text-xs text-orange-600/90 dark:text-orange-400/80">
                  {ui.kpiRemainingSub(formatTrim(outcome.data.remainingDays))}
                </div>
              </div>

              <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 p-4">
                <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  {ui.kpiCompTitle}
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-emerald-700 dark:text-emerald-300">
                  ¥{formatMoney(outcome.data.compensationAmount)}
                </div>
                <div className="mt-1 text-xs text-emerald-600/90 dark:text-emerald-400/80 font-mono">
                  {ui.kpiCompSub(formatMoney(outcome.data.extraCompensation200))}
                </div>
              </div>
            </div>

            {/* Leave Usage Bar */}
            {outcome.data.entitledDays > 0 && (
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-1.5">
                    <CalendarDays className="w-4 h-4 text-orange-500" />
                    {ui.progressTitle}
                  </span>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-gray-600 dark:text-gray-300">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
                      {ui.legendTaken}:{' '}
                      <strong className="font-mono">
                        {formatTrim(Math.min(outcome.data.takenDays, outcome.data.entitledDays))}{' '}
                        {ui.daysUnit}
                      </strong>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
                      {ui.legendRemaining}:{' '}
                      <strong className="font-mono">
                        {formatTrim(outcome.data.remainingDays)} {ui.daysUnit}
                      </strong>
                    </span>
                    {outcome.data.isOverTaken && (
                      <span className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                        {ui.legendOver}:{' '}
                        <strong className="font-mono">
                          +{formatTrim(outcome.data.overTakenDays)} {ui.daysUnit}
                        </strong>
                      </span>
                    )}
                  </div>
                </div>
                <div className="w-full h-3 rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800 flex">
                  <div
                    className={`${
                      outcome.data.isOverTaken ? 'bg-rose-500' : 'bg-sky-500'
                    } transition-all duration-300`}
                    style={{
                      width: `${Math.min(
                        100,
                        (outcome.data.takenDays / outcome.data.entitledDays) * 100
                      )}%`,
                    }}
                  />
                  {outcome.data.remainingDays > 0 && (
                    <div
                      className="bg-orange-500 transition-all duration-300"
                      style={{
                        width: `${(outcome.data.remainingDays / outcome.data.entitledDays) * 100}%`,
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
                      <th className="text-right font-medium px-5 py-2.5">{ui.colValue}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    <tr>
                      <td className="px-5 py-2.5 text-gray-800 dark:text-gray-200">{ui.rowTier}</td>
                      <td className="px-4 py-2.5 text-xs text-gray-500 dark:text-gray-400">
                        {ui.tierLabels[outcome.data.tierKey]}（{formatTrim(outcome.data.totalWorkingYears)}）
                      </td>
                      <td className="px-5 py-2.5 text-right font-mono text-gray-900 dark:text-gray-100">
                        {outcome.data.fullYearDays} {ui.daysUnit}
                      </td>
                    </tr>

                    <tr>
                      <td className="px-5 py-2.5 text-gray-800 dark:text-gray-200">
                        {ui.rowProration}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-gray-500 dark:text-gray-400 font-mono">
                        {outcome.data.isProrated
                          ? ui.ruleProrationPart(
                              outcome.data.fullYearDays,
                              formatTrim(outcome.data.monthsEmployed),
                              formatTrim(outcome.data.rawProratedDays),
                              formatTrim(outcome.data.discardedFractionDays)
                            )
                          : ui.ruleProrationFull(outcome.data.fullYearDays)}
                      </td>
                      <td className="px-5 py-2.5 text-right font-mono font-semibold text-sky-600 dark:text-sky-400">
                        {outcome.data.entitledDays} {ui.daysUnit}
                      </td>
                    </tr>

                    <tr>
                      <td className="px-5 py-2.5 text-gray-800 dark:text-gray-200">{ui.rowTaken}</td>
                      <td className="px-4 py-2.5 text-xs text-gray-500 dark:text-gray-400">
                        {outcome.data.isOverTaken
                          ? ui.ruleTakenOver(formatTrim(outcome.data.overTakenDays))
                          : ui.ruleTakenNormal}
                      </td>
                      <td className="px-5 py-2.5 text-right font-mono text-gray-900 dark:text-gray-100">
                        {formatTrim(outcome.data.takenDays)} {ui.daysUnit}
                      </td>
                    </tr>

                    <tr>
                      <td className="px-5 py-2.5 text-gray-800 dark:text-gray-200">
                        {ui.rowRemaining}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-gray-500 dark:text-gray-400 font-mono">
                        {ui.ruleRemaining(
                          outcome.data.entitledDays,
                          formatTrim(outcome.data.takenDays)
                        )}
                      </td>
                      <td className="px-5 py-2.5 text-right font-mono font-semibold text-orange-600 dark:text-orange-400">
                        {formatTrim(outcome.data.remainingDays)} {ui.daysUnit}
                      </td>
                    </tr>

                    <tr>
                      <td className="px-5 py-2.5 text-gray-800 dark:text-gray-200">
                        {ui.rowDailyWage}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-gray-500 dark:text-gray-400 font-mono">
                        {outcome.data.wageMode === 'monthly'
                          ? ui.ruleDailyMonthly(formatMoney(outcome.data.monthlySalary))
                          : ui.ruleDailyDirect}
                      </td>
                      <td className="px-5 py-2.5 text-right font-mono text-gray-900 dark:text-gray-100">
                        ¥{formatMoney(outcome.data.dailyWage)}
                      </td>
                    </tr>

                    <tr className="bg-emerald-50/70 dark:bg-emerald-950/30 font-semibold">
                      <td className="px-5 py-3 text-emerald-700 dark:text-emerald-300">
                        {ui.rowComp300}
                      </td>
                      <td className="px-4 py-3 text-xs text-emerald-600/90 dark:text-emerald-400/90 font-mono">
                        {ui.ruleComp300(
                          formatTrim(outcome.data.remainingDays),
                          formatMoney(outcome.data.dailyWage)
                        )}
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-base text-emerald-700 dark:text-emerald-300">
                        ¥{formatMoney(outcome.data.compensationAmount)}
                      </td>
                    </tr>

                    <tr className="bg-gray-50/60 dark:bg-gray-800/30">
                      <td className="px-5 py-2.5 text-gray-700 dark:text-gray-300">
                        {ui.rowExtra200}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-gray-500 dark:text-gray-400 font-mono">
                        {ui.ruleExtra200(
                          formatTrim(outcome.data.remainingDays),
                          formatMoney(outcome.data.dailyWage)
                        )}
                      </td>
                      <td className="px-5 py-2.5 text-right font-mono text-gray-700 dark:text-gray-300">
                        ¥{formatMoney(outcome.data.extraCompensation200)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          !hasWageInput &&
          nonEmptyWageErrors.length === 0 && (
            <div className="rounded-xl border border-dashed border-gray-300 dark:border-gray-700 p-8 text-center text-sm text-gray-500 dark:text-gray-400">
              {ui.emptyHint}
            </div>
          )
        )}

        {/* Statutory Reference Table */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-gray-100 dark:border-gray-800">
            <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">{ui.refTitle}</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm">
              <thead className="bg-gray-50 dark:bg-gray-800/60 text-xs text-gray-500 dark:text-gray-400">
                <tr>
                  <th className="text-left font-medium px-5 py-2">{ui.colTenure}</th>
                  <th className="text-left font-medium px-4 py-2">{ui.colStatDays}</th>
                  <th className="text-left font-medium px-5 py-2">{ui.colNote}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {ui.refRows.map(row => (
                  <tr key={row.tenure} className="text-gray-700 dark:text-gray-300">
                    <td className="px-5 py-2 font-medium">{row.tenure}</td>
                    <td className="px-4 py-2 font-mono text-orange-600 dark:text-orange-400 whitespace-nowrap">
                      {row.days}
                    </td>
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
