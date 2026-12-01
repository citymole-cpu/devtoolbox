import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  calculateHousingFundLoan,
  DEFAULT_HOUSING_FUND_RATE,
  HOUSING_FUND_MAX_YEARS,
  HOUSING_FUND_MIN_YEARS,
  type HousingFundLoanErrorCode,
  type RepaymentMethod,
  type ScheduleRow,
} from '../../lib/housingFundLoanCalculator'
import {
  AlertCircle,
  ArrowLeftRight,
  Info,
  Landmark,
  Sparkles,
  Trash2,
  TrendingDown,
} from 'lucide-react'

type AmountUnit = 'wan' | 'yuan'

interface LoanPreset {
  id: string
  amountWan: string
  years: string
  rate: string
  label: Record<Language, string>
}

interface RatePreset {
  id: string
  rate: string
  label: Record<Language, string>
}

const LOAN_PRESETS: LoanPreset[] = [
  {
    id: '50w-20y-2.85',
    amountWan: '50',
    years: '20',
    rate: '2.85',
    label: {
      'zh-CN': '50万 / 20年 / 2.85%',
      'en-US': '500K / 20 yrs / 2.85%',
      'ja-JP': '50万 / 20年 / 2.85%',
    },
  },
  {
    id: '80w-25y-2.85',
    amountWan: '80',
    years: '25',
    rate: '2.85',
    label: {
      'zh-CN': '80万 / 25年 / 2.85%',
      'en-US': '800K / 25 yrs / 2.85%',
      'ja-JP': '80万 / 25年 / 2.85%',
    },
  },
  {
    id: '100w-30y-2.85',
    amountWan: '100',
    years: '30',
    rate: '2.85',
    label: {
      'zh-CN': '100万 / 30年 / 2.85%',
      'en-US': '1M / 30 yrs / 2.85%',
      'ja-JP': '100万 / 30年 / 2.85%',
    },
  },
  {
    id: '30w-10y-2.85',
    amountWan: '30',
    years: '10',
    rate: '2.85',
    label: {
      'zh-CN': '30万 / 10年 / 2.85%',
      'en-US': '300K / 10 yrs / 2.85%',
      'ja-JP': '30万 / 10年 / 2.85%',
    },
  },
]

const RATE_PRESETS: RatePreset[] = [
  {
    id: 'first-over-5',
    rate: '2.85',
    label: {
      'zh-CN': '首套 >5年 (2.85%)',
      'en-US': '1st Home >5y (2.85%)',
      'ja-JP': '1軒目 >5年 (2.85%)',
    },
  },
  {
    id: 'first-1-5',
    rate: '2.35',
    label: {
      'zh-CN': '首套 1–5年 (2.35%)',
      'en-US': '1st Home 1–5y (2.35%)',
      'ja-JP': '1軒目 1–5年 (2.35%)',
    },
  },
  {
    id: 'second-over-5',
    rate: '3.325',
    label: {
      'zh-CN': '二套 >5年 (3.325%)',
      'en-US': '2nd Home >5y (3.325%)',
      'ja-JP': '2軒目 >5年 (3.325%)',
    },
  },
  {
    id: 'second-1-5',
    rate: '2.775',
    label: {
      'zh-CN': '二套 1–5年 (2.775%)',
      'en-US': '2nd Home 1–5y (2.775%)',
      'ja-JP': '2軒目 1–5年 (2.775%)',
    },
  },
]

const QUICK_YEARS = [5, 10, 15, 20, 25, 30]

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function parsePositiveNumber(raw: string): number {
  const trimmed = raw.trim()
  if (!trimmed) return Number.NaN
  return Number(trimmed)
}

function getUiCopy(language: Language) {
  if (language === 'en-US') {
    return {
      presetsTitle: 'Quick Presets',
      loanAmount: 'Housing Fund Loan Amount',
      unitWan: '×10,000',
      unitYuan: 'Exact',
      unitWanShort: '×10k',
      currencyUnit: '',
      loanYears: 'Loan Term (Years, 1–30)',
      yearsPlaceholder: '1–30',
      yearShort: (y: number) => `${y}y`,
      annualRate: 'Annual Interest Rate (%)',
      ratePlaceholder: 'e.g. 2.85',
      ratePresetsLabel: 'Reference Rates',
      amountPlaceholderWan: 'e.g. 50 (= 500,000)',
      amountPlaceholderYuan: 'e.g. 500000',
      clear: 'Clear',
      copyResult: 'Copy Result',
      emptyHint: 'Enter loan amount, term (1–30 years), and annual interest rate to compare repayment methods.',
      equalPayment: 'Equal Principal & Interest',
      equalPaymentBadge: 'Fixed Monthly',
      equalPrincipal: 'Equal Principal',
      equalPrincipalBadge: 'Interest Saved',
      monthlyPayment: 'Monthly Payment',
      firstMonthPayment: 'First Month Payment',
      lastMonthPayment: 'Last Month Payment',
      monthlyDecrease: 'Monthly Decrease',
      totalPayment: 'Total Repayment',
      totalInterest: 'Total Interest',
      interestToPrincipal: 'Interest / Principal Ratio',
      totalMonthsLabel: (m: number) => `${m} months`,
      diffBannerTitle: 'Side-by-Side Difference Summary',
      interestSavedByEP: 'Interest Saved (Equal Principal)',
      firstMonthHigherBy: 'First Month Extra (Equal Principal)',
      lastMonthLowerBy: 'Last Month Lower (Equal Principal)',
      crossoverLabel: 'Crossover Point',
      crossoverText: (m: number) => `Month ${m} (${(m / 12).toFixed(1)}y)`,
      crossoverNone: 'Same in 1-yr/1-mo or N/A',
      comparisonTableTitle: 'Equal Principal & Interest vs. Equal Principal Comparison',
      colMetric: 'Metric',
      colEqualPayment: 'Equal Principal & Interest',
      colEqualPrincipal: 'Equal Principal',
      colDifference: 'Difference',
      metricFirstMonth: 'First Month Payment',
      metricLastMonth: 'Last Month Payment',
      metricMonthlyDecrease: 'Monthly Decrease',
      metricPrincipal: 'Loan Principal',
      metricTotalInterest: 'Total Interest',
      metricInterestRatio: 'Interest / Principal Ratio',
      metricTotalPayment: 'Total Repayment',
      curveTitle: 'Remaining Principal Curve & Explanation',
      curveYAxis: 'Remaining %',
      curveXAxisYear: (y: number) => `Y${y}`,
      curveMidpointNote: (
        midYear: number,
        totalYears: number,
        epPct: number,
        eprPct: number
      ) =>
        `By Year ${midYear} of ${totalYears}: Equal Principal reduces remaining principal linearly to ${eprPct.toFixed(
          1
        )}%, while Equal Principal & Interest still has ${epPct.toFixed(
          1
        )}% remaining because early payments go mostly toward interest. Faster principal payoff is why Equal Principal pays less total interest.`,
      scheduleTitle: 'Amortization Schedule',
      scheduleFirstLast: 'First 12 & Last 12 Months',
      scheduleAll: 'All Months',
      showAllMonths: (total: number) => `Show all ${total} months`,
      showSummaryMonths: 'Show first 12 & last 12 months',
      colPeriod: 'Month',
      colPayment: 'Payment',
      colPrincipal: 'Principal',
      colInterest: 'Interest',
      colRemaining: 'Remaining Principal',
      omittedRows: (count: number) => `... ${count} middle months omitted ...`,
      disclaimerTitle: 'Reference Notice',
      disclaimerBody:
        'Default rate (2.85%) reflects the reference rate for first-home housing fund loans over 5 years. Actual interest rates, loan caps, and eligibility vary by city; please follow the latest rules of your local Housing Provident Fund Management Center.',
      errors: {
        invalid_amount: 'Loan amount must be a valid number greater than 0.',
        amount_out_of_range: 'Loan amount exceeds the maximum supported limit.',
        invalid_years: 'Loan term must be a positive integer.',
        years_out_of_range: `Loan term must be between ${HOUSING_FUND_MIN_YEARS} and ${HOUSING_FUND_MAX_YEARS} years.`,
        invalid_rate: 'Annual interest rate must be a valid number greater than 0.',
        rate_out_of_range: 'Annual interest rate must be ≤ 100%.',
      } as Record<HousingFundLoanErrorCode, string>,
      copySummary: (d: {
        principal: number
        years: number
        rate: number
        epMonthly: number
        epInterest: number
        epTotal: number
        epRatio: number
        eprFirst: number
        eprLast: number
        eprDec: number
        eprInterest: number
        eprTotal: number
        eprRatio: number
        interestDiff: number
      }) =>
        [
          `Housing Fund Loan Summary`,
          `Loan Principal: ${formatMoney(d.principal)}`,
          `Term: ${d.years} years (${d.years * 12} months) | Annual Rate: ${d.rate}%`,
          ``,
          `[Equal Principal & Interest]`,
          `Monthly Payment: ${formatMoney(d.epMonthly)}`,
          `Total Interest: ${formatMoney(d.epInterest)} (${d.epRatio.toFixed(2)}% of principal)`,
          `Total Repayment: ${formatMoney(d.epTotal)}`,
          ``,
          `[Equal Principal]`,
          `First Month: ${formatMoney(d.eprFirst)} | Last Month: ${formatMoney(d.eprLast)} | Monthly Decrease: ${formatMoney(d.eprDec)}`,
          `Total Interest: ${formatMoney(d.eprInterest)} (${d.eprRatio.toFixed(2)}% of principal)`,
          `Total Repayment: ${formatMoney(d.eprTotal)}`,
          ``,
          `Interest Difference (Saved by Equal Principal): ${formatMoney(d.interestDiff)}`,
        ].join('\n'),
    }
  }

  if (language === 'ja-JP') {
    return {
      presetsTitle: 'よく使う条件',
      loanAmount: '住宅積立金ローン総額',
      unitWan: '万元',
      unitYuan: '元',
      unitWanShort: '万',
      currencyUnit: '元',
      loanYears: '借入期間（1〜30年）',
      yearsPlaceholder: '1〜30',
      yearShort: (y: number) => `${y}年`,
      annualRate: '年利率 (%)',
      ratePlaceholder: '例: 2.85',
      ratePresetsLabel: '参考利率プリセット',
      amountPlaceholderWan: '例: 50（50万元）',
      amountPlaceholderYuan: '例: 500000',
      clear: 'クリア',
      copyResult: '結果をコピー',
      emptyHint: '借入総額・借入期間（1〜30年）・年利率を入力すると、元利均等と元金均等を並列比較できます。',
      equalPayment: '元利均等返済',
      equalPaymentBadge: '毎月定額',
      equalPrincipal: '元金均等返済',
      equalPrincipalBadge: '総利息が少ない',
      monthlyPayment: '毎月返済額',
      firstMonthPayment: '初回返済額',
      lastMonthPayment: '最終回返済額',
      monthlyDecrease: '毎月の減少額',
      totalPayment: '返済総額',
      totalInterest: '利息総額',
      interestToPrincipal: '元本に対する利息割合',
      totalMonthsLabel: (m: number) => `全 ${m} 回`,
      diffBannerTitle: '2つの返済方式の差額サマリー',
      interestSavedByEP: '元金均等で節約できる利息',
      firstMonthHigherBy: '初回返済額の差（元金均等が増）',
      lastMonthLowerBy: '最終回返済額の差（元金均等が減）',
      crossoverLabel: '返済額逆転月',
      crossoverText: (m: number) => `第 ${m} 回目（約 ${(m / 12).toFixed(1)} 年）`,
      crossoverNone: '該当なし',
      comparisonTableTitle: '元利均等 vs 元金均等 詳細比較表',
      colMetric: '項目',
      colEqualPayment: '元利均等返済',
      colEqualPrincipal: '元金均等返済',
      colDifference: '差額',
      metricFirstMonth: '初回（毎月）返済額',
      metricLastMonth: '最終回返済額',
      metricMonthlyDecrease: '毎月の減少額',
      metricPrincipal: '借入元本',
      metricTotalInterest: '利息総額',
      metricInterestRatio: '利息 / 元本比率',
      metricTotalPayment: '返済総額',
      curveTitle: '残存元本推移グラフと解説',
      curveYAxis: '残存元本率 %',
      curveXAxisYear: (y: number) => `${y}年`,
      curveMidpointNote: (
        midYear: number,
        totalYears: number,
        epPct: number,
        eprPct: number
      ) =>
        `${totalYears}年ローンの${midYear}年目時点：元金均等は元本が直線的に減少し残存率 ${eprPct.toFixed(
          1
        )}% となる一方、元利均等は初期返済の利息割合が高いため残存元本が ${epPct.toFixed(
          1
        )}% 残ります。元本の減りが早い分、元金均等の方が総利息が少なくなります。`,
      scheduleTitle: '月次返済予定表',
      scheduleFirstLast: '最初12回・最後12回を表示',
      scheduleAll: '全期間を表示',
      showAllMonths: (total: number) => `全 ${total} 回を表示`,
      showSummaryMonths: '最初12回・最後12回のみ表示',
      colPeriod: '回数',
      colPayment: '返済額',
      colPrincipal: '元金',
      colInterest: '利息',
      colRemaining: '残存元本',
      omittedRows: (count: number) => `... 中間 ${count} 回を省略 ...`,
      disclaimerTitle: 'ご注意事項',
      disclaimerBody:
        '初期値 2.85% は1軒目・5年超の住宅積立金ローン参考利率です。実際の適用利率や借入上限は各地域の住宅積立金管理センターの最新規定をご確認ください。',
      errors: {
        invalid_amount: '借入総額は 0 より大きい有効な数値を入力してください。',
        amount_out_of_range: '借入総額が上限を超えています。',
        invalid_years: '借入期間は正の整数で入力してください。',
        years_out_of_range: `借入期間は ${HOUSING_FUND_MIN_YEARS}〜${HOUSING_FUND_MAX_YEARS} 年の範囲で入力してください。`,
        invalid_rate: '年利率は 0 より大きい有効な数値を入力してください。',
        rate_out_of_range: '年利率は 100% 以下で入力してください。',
      } as Record<HousingFundLoanErrorCode, string>,
      copySummary: (d: {
        principal: number
        years: number
        rate: number
        epMonthly: number
        epInterest: number
        epTotal: number
        epRatio: number
        eprFirst: number
        eprLast: number
        eprDec: number
        eprInterest: number
        eprTotal: number
        eprRatio: number
        interestDiff: number
      }) =>
        [
          `住宅積立金ローン試算結果`,
          `借入元本: ${formatMoney(d.principal)} 元`,
          `期間: ${d.years} 年（${d.years * 12} 回）| 年利率: ${d.rate}%`,
          ``,
          `【元利均等返済】`,
          `毎月返済額: ${formatMoney(d.epMonthly)} 元`,
          `利息総額: ${formatMoney(d.epInterest)} 元（元本比 ${d.epRatio.toFixed(2)}%）`,
          `返済総額: ${formatMoney(d.epTotal)} 元`,
          ``,
          `【元金均等返済】`,
          `初回: ${formatMoney(d.eprFirst)} 元 | 最終回: ${formatMoney(d.eprLast)} 元 | 毎月減少: ${formatMoney(d.eprDec)} 元`,
          `利息総額: ${formatMoney(d.eprInterest)} 元（元本比 ${d.eprRatio.toFixed(2)}%）`,
          `返済総額: ${formatMoney(d.eprTotal)} 元`,
          ``,
          `総利息の差額（元金均等の節約額）: ${formatMoney(d.interestDiff)} 元`,
        ].join('\n'),
    }
  }

  return {
    presetsTitle: '常用方案预设',
    loanAmount: '公积金贷款总额',
    unitWan: '万元',
    unitYuan: '元',
    unitWanShort: '万',
    currencyUnit: '元',
    loanYears: '贷款年限（1–30 年）',
    yearsPlaceholder: '1–30',
    yearShort: (y: number) => `${y}年`,
    annualRate: '贷款年利率 (%)',
    ratePlaceholder: '例如 2.85',
    ratePresetsLabel: '现行参考利率',
    amountPlaceholderWan: '例如 50（表示 50 万元）',
    amountPlaceholderYuan: '例如 500000',
    clear: '清空',
    copyResult: '复制结果',
    emptyHint: '请输入公积金贷款总额、贷款年限（1–30 年）与年利率，实时对比等额本息与等额本金。',
    equalPayment: '等额本息',
    equalPaymentBadge: '每月固定月供',
    equalPrincipal: '等额本金',
    equalPrincipalBadge: '总利息更省',
    monthlyPayment: '每月还款额',
    firstMonthPayment: '首月还款额',
    lastMonthPayment: '末月还款额',
    monthlyDecrease: '逐月递减额',
    totalPayment: '还款总额',
    totalInterest: '利息总额',
    interestToPrincipal: '利息占本金比例',
    totalMonthsLabel: (m: number) => `共 ${m} 期`,
    diffBannerTitle: '两种还款方式差额对比',
    interestSavedByEP: '等额本金节省总利息',
    firstMonthHigherBy: '首月月供差额（本金多还）',
    lastMonthLowerBy: '末月月供差额（本金少还）',
    crossoverLabel: '月供反超期数',
    crossoverText: (m: number) => `第 ${m} 期起（约 ${(m / 12).toFixed(1)} 年）`,
    crossoverNone: '无反超期数',
    comparisonTableTitle: '等额本息 vs 等额本金并排对比表',
    colMetric: '对比项目',
    colEqualPayment: '等额本息',
    colEqualPrincipal: '等额本金',
    colDifference: '差额对比',
    metricFirstMonth: '首月 / 每月还款额',
    metricLastMonth: '末月还款额',
    metricMonthlyDecrease: '逐月递减额',
    metricPrincipal: '贷款本金',
    metricTotalInterest: '利息总额',
    metricInterestRatio: '利息占本金比例',
    metricTotalPayment: '还款总额',
    curveTitle: '剩余本金变化曲线与说明',
    curveYAxis: '剩余本金占比',
    curveXAxisYear: (y: number) => `第${y}年`,
    curveMidpointNote: (
      midYear: number,
      totalYears: number,
      epPct: number,
      eprPct: number
    ) =>
      `以第 ${midYear} 年（总期数 ${totalYears} 年中段）为例：等额本金每月归还固定本金，剩余本金呈直线下降至 ${eprPct.toFixed(
        1
      )}%；等额本息前期月供中利息占比较高、归还本金较慢，此时仍剩 ${epPct.toFixed(
        1
      )}% 本金未还（前期慢、后期快），因此等额本息累计支付的总利息更高。`,
    scheduleTitle: '月度还款明细表',
    scheduleFirstLast: '前 12 期与后 12 期',
    scheduleAll: '全部期数',
    showAllMonths: (total: number) => `展开全部 ${total} 期`,
    showSummaryMonths: '收起为首尾各 12 期',
    colPeriod: '期数',
    colPayment: '月供金额',
    colPrincipal: '偿还本金',
    colInterest: '偿还利息',
    colRemaining: '剩余本金',
    omittedRows: (count: number) => `... 中间省略 ${count} 期 ...`,
    disclaimerTitle: '利率参考说明',
    disclaimerBody:
      '默认利率 2.85% 为现行首套个人住房公积金贷款 5 年以上参考利率。各地公积金贷款额度上限、首二套认定及最新利率请以当地住房公积金管理中心最新规定为准。',
    errors: {
      invalid_amount: '贷款总额必须为大于 0 的有效数字。',
      amount_out_of_range: '贷款总额超过计算上限。',
      invalid_years: '贷款年限必须为正整数。',
      years_out_of_range: `贷款年限须在 ${HOUSING_FUND_MIN_YEARS}–${HOUSING_FUND_MAX_YEARS} 年之间。`,
      invalid_rate: '贷款利率必须为大于 0 的有效数字。',
      rate_out_of_range: '贷款利率不能超过 100%。',
    } as Record<HousingFundLoanErrorCode, string>,
    copySummary: (d: {
      principal: number
      years: number
      rate: number
      epMonthly: number
      epInterest: number
      epTotal: number
      epRatio: number
      eprFirst: number
      eprLast: number
      eprDec: number
      eprInterest: number
      eprTotal: number
      eprRatio: number
      interestDiff: number
    }) =>
      [
        `公积金贷款试算结果`,
        `贷款本金: ${formatMoney(d.principal)} 元`,
        `贷款期限: ${d.years} 年（${d.years * 12} 期）| 年利率: ${d.rate}%`,
        ``,
        `【等额本息】`,
        `每月还款: ${formatMoney(d.epMonthly)} 元`,
        `利息总额: ${formatMoney(d.epInterest)} 元（占本金 ${d.epRatio.toFixed(2)}%）`,
        `还款总额: ${formatMoney(d.epTotal)} 元`,
        ``,
        `【等额本金】`,
        `首月还款: ${formatMoney(d.eprFirst)} 元 | 末月还款: ${formatMoney(d.eprLast)} 元 | 逐月递减: ${formatMoney(d.eprDec)} 元`,
        `利息总额: ${formatMoney(d.eprInterest)} 元（占本金 ${d.eprRatio.toFixed(2)}%）`,
        `还款总额: ${formatMoney(d.eprTotal)} 元`,
        ``,
        `总利息差额（等额本金节省）: ${formatMoney(d.interestDiff)} 元`,
      ].join('\n'),
  }
}

export default function HousingFundLoanCalculator() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<AmountUnit>('wan')
  const [amountInput, setAmountInput] = useState<string>('50')
  const [yearsInput, setYearsInput] = useState<string>('20')
  const [rateInput, setRateInput] = useState<string>(String(DEFAULT_HOUSING_FUND_RATE))
  const [scheduleMethod, setScheduleMethod] = useState<RepaymentMethod>('equal-payment')
  const [showAllSchedule, setShowAllSchedule] = useState<boolean>(false)

  const ui = useMemo(() => getUiCopy(language), [language])

  const principalYuan = useMemo(() => {
    const num = parsePositiveNumber(amountInput)
    if (!Number.isFinite(num)) return Number.NaN
    return unit === 'wan' ? num * 10_000 : num
  }, [amountInput, unit])

  const yearsNum = useMemo(() => parsePositiveNumber(yearsInput), [yearsInput])
  const rateNum = useMemo(() => parsePositiveNumber(rateInput), [rateInput])

  const calcResult = useMemo(
    () =>
      calculateHousingFundLoan({
        principalYuan,
        years: yearsNum,
        annualRatePercent: rateNum,
      }),
    [principalYuan, yearsNum, rateNum]
  )

  const handleUnitChange = (nextUnit: AmountUnit) => {
    if (nextUnit === unit) return
    const num = parsePositiveNumber(amountInput)
    if (Number.isFinite(num)) {
      const converted = nextUnit === 'yuan' ? num * 10_000 : num / 10_000
      setAmountInput(
        Number.isInteger(converted) ? String(converted) : String(Number(converted.toFixed(4)))
      )
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: LoanPreset) => {
    setAmountInput(
      unit === 'wan' ? preset.amountWan : String(Number(preset.amountWan) * 10_000)
    )
    setYearsInput(preset.years)
    setRateInput(preset.rate)
  }

  const handleClear = () => {
    setAmountInput('')
    setYearsInput('')
    setRateInput('')
    setShowAllSchedule(false)
  }

  const copyText = useMemo(() => {
    if (!calcResult.ok) return ''
    const { equalPayment, equalPrincipal, comparison } = calcResult.data
    return ui.copySummary({
      principal: calcResult.data.principalYuan,
      years: calcResult.data.years,
      rate: calcResult.data.annualRatePercent,
      epMonthly: equalPayment.firstMonthPayment,
      epInterest: equalPayment.totalInterest,
      epTotal: equalPayment.totalPayment,
      epRatio: equalPayment.interestToPrincipalRatio,
      eprFirst: equalPrincipal.firstMonthPayment,
      eprLast: equalPrincipal.lastMonthPayment,
      eprDec: equalPrincipal.monthlyDecrease,
      eprInterest: equalPrincipal.totalInterest,
      eprTotal: equalPrincipal.totalPayment,
      eprRatio: equalPrincipal.interestToPrincipalRatio,
      interestDiff: comparison.totalInterestDiff,
    })
  }, [calcResult, ui])

  const activeScheduleData = calcResult.ok
    ? scheduleMethod === 'equal-payment'
      ? calcResult.data.equalPayment
      : calcResult.data.equalPrincipal
    : null

  const hasAnyInput = Boolean(amountInput.trim() || yearsInput.trim() || rateInput.trim())

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Input Card */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-6 space-y-5">
          {/* Quick Presets & Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400">
                <Sparkles className="w-3.5 h-3.5 text-orange-500" />
                {ui.presetsTitle}:
              </span>
              {LOAN_PRESETS.map(preset => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="px-2.5 py-1 rounded-md text-xs font-medium bg-gray-100 hover:bg-orange-50 text-gray-700 hover:text-orange-700 dark:bg-gray-800 dark:hover:bg-orange-950/50 dark:text-gray-300 dark:hover:text-orange-300 border border-transparent hover:border-orange-200 dark:hover:border-orange-800 transition-colors"
                >
                  {preset.label[language]}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              {calcResult.ok && <CopyButton text={copyText} label={ui.copyResult} />}
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {ui.clear}
              </button>
            </div>
          </div>

          {/* Form Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Loan Amount */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  {ui.loanAmount}
                </label>
                <div className="inline-flex rounded-md border border-gray-200 dark:border-gray-700 overflow-hidden text-xs">
                  <button
                    type="button"
                    onClick={() => handleUnitChange('wan')}
                    className={`px-2 py-0.5 font-medium transition-colors ${
                      unit === 'wan'
                        ? 'bg-orange-500 text-white'
                        : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                  >
                    {ui.unitWan}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUnitChange('yuan')}
                    className={`px-2 py-0.5 font-medium transition-colors ${
                      unit === 'yuan'
                        ? 'bg-orange-500 text-white'
                        : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                  >
                    {ui.unitYuan}
                  </button>
                </div>
              </div>
              <input
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                value={amountInput}
                onChange={e => setAmountInput(e.target.value)}
                placeholder={
                  unit === 'wan' ? ui.amountPlaceholderWan : ui.amountPlaceholderYuan
                }
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
              />
            </div>

            {/* Loan Years */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.loanYears}
              </label>
              <input
                type="number"
                inputMode="numeric"
                step="1"
                min={HOUSING_FUND_MIN_YEARS}
                max={HOUSING_FUND_MAX_YEARS}
                value={yearsInput}
                onChange={e => setYearsInput(e.target.value)}
                placeholder={ui.yearsPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {QUICK_YEARS.map(y => (
                  <button
                    key={y}
                    type="button"
                    onClick={() => setYearsInput(String(y))}
                    className={`px-2 py-0.5 rounded text-xs font-mono transition-colors ${
                      yearsInput === String(y)
                        ? 'bg-orange-500 text-white'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-orange-50 dark:hover:bg-orange-950/40'
                    }`}
                  >
                    {ui.yearShort(y)}
                  </button>
                ))}
              </div>
            </div>

            {/* Annual Rate */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.annualRate}
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="0.005"
                min="0"
                max="100"
                value={rateInput}
                onChange={e => setRateInput(e.target.value)}
                placeholder={ui.ratePlaceholder}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {RATE_PRESETS.map(rp => (
                  <button
                    key={rp.id}
                    type="button"
                    onClick={() => setRateInput(rp.rate)}
                    className={`px-2 py-0.5 rounded text-xs transition-colors ${
                      rateInput === rp.rate
                        ? 'bg-orange-500 text-white'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-orange-50 dark:hover:bg-orange-950/40'
                    }`}
                  >
                    {rp.label[language]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Validation Errors */}
          {'errors' in calcResult && hasAnyInput && (
            <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3.5 text-sm text-red-700 dark:text-red-300 space-y-1">
              {calcResult.errors.map(err => (
                <div key={err} className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{ui.errors[err]}</span>
                </div>
              ))}
            </div>
          )}

          {!calcResult.ok && !hasAnyInput && (
            <div className="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-2">
              <Landmark className="w-4 h-4" />
              <span>{ui.emptyHint}</span>
            </div>
          )}
        </div>

        {/* Results */}
        {calcResult.ok && (
          <>
            {/* Side-by-side Cards: Equal Payment vs Equal Principal */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Equal Principal & Interest */}
              <div className="bg-gradient-to-br from-orange-50 to-amber-50/70 dark:from-orange-950/40 dark:to-gray-900 border border-orange-200/80 dark:border-orange-900/60 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                    {ui.equalPayment}
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-700 dark:bg-orange-900/60 dark:text-orange-300">
                    {ui.equalPaymentBadge}
                  </span>
                </div>

                <div>
                  <div className="text-xs text-gray-600 dark:text-gray-400">
                    {ui.monthlyPayment}
                  </div>
                  <div className="mt-1 text-2xl sm:text-3xl font-bold font-mono text-gray-900 dark:text-gray-50">
                    {formatMoney(calcResult.data.equalPayment.firstMonthPayment)}
                    {ui.currencyUnit && (
                      <span className="text-sm font-normal text-gray-500 dark:text-gray-400 ml-1">
                        {ui.currencyUnit}
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                    {ui.totalMonthsLabel(calcResult.data.totalMonths)}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 pt-3 border-t border-orange-200/60 dark:border-orange-900/40 text-xs">
                  <div>
                    <div className="text-gray-500 dark:text-gray-400">{ui.totalPayment}</div>
                    <div className="mt-1 font-mono font-semibold text-gray-900 dark:text-gray-100">
                      {formatMoney(calcResult.data.equalPayment.totalPayment)}
                    </div>
                  </div>
                  <div>
                    <div className="text-gray-500 dark:text-gray-400">{ui.totalInterest}</div>
                    <div className="mt-1 font-mono font-semibold text-amber-700 dark:text-amber-400">
                      {formatMoney(calcResult.data.equalPayment.totalInterest)}
                    </div>
                  </div>
                  <div>
                    <div className="text-gray-500 dark:text-gray-400">
                      {ui.interestToPrincipal}
                    </div>
                    <div className="mt-1 font-mono font-semibold text-gray-900 dark:text-gray-100">
                      {calcResult.data.equalPayment.interestToPrincipalRatio.toFixed(2)}%
                    </div>
                  </div>
                </div>
              </div>

              {/* Equal Principal */}
              <div className="bg-gradient-to-br from-emerald-50 to-teal-50/70 dark:from-emerald-950/35 dark:to-gray-900 border border-emerald-200/80 dark:border-emerald-900/60 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                    {ui.equalPrincipal}
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300">
                    {ui.equalPrincipalBadge}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <div className="text-xs text-gray-600 dark:text-gray-400">
                      {ui.firstMonthPayment}
                    </div>
                    <div className="mt-1 text-xl sm:text-2xl font-bold font-mono text-gray-900 dark:text-gray-50">
                      {formatMoney(calcResult.data.equalPrincipal.firstMonthPayment)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-600 dark:text-gray-400">
                      {ui.lastMonthPayment}
                    </div>
                    <div className="mt-1 text-xl sm:text-2xl font-bold font-mono text-gray-900 dark:text-gray-50">
                      {formatMoney(calcResult.data.equalPrincipal.lastMonthPayment)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-600 dark:text-gray-400">
                      {ui.monthlyDecrease}
                    </div>
                    <div className="mt-1 text-xl sm:text-2xl font-bold font-mono text-emerald-700 dark:text-emerald-400">
                      -{formatMoney(calcResult.data.equalPrincipal.monthlyDecrease)}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 pt-3 border-t border-emerald-200/60 dark:border-emerald-900/40 text-xs">
                  <div>
                    <div className="text-gray-500 dark:text-gray-400">{ui.totalPayment}</div>
                    <div className="mt-1 font-mono font-semibold text-gray-900 dark:text-gray-100">
                      {formatMoney(calcResult.data.equalPrincipal.totalPayment)}
                    </div>
                  </div>
                  <div>
                    <div className="text-gray-500 dark:text-gray-400">{ui.totalInterest}</div>
                    <div className="mt-1 font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                      {formatMoney(calcResult.data.equalPrincipal.totalInterest)}
                    </div>
                  </div>
                  <div>
                    <div className="text-gray-500 dark:text-gray-400">
                      {ui.interestToPrincipal}
                    </div>
                    <div className="mt-1 font-mono font-semibold text-gray-900 dark:text-gray-100">
                      {calcResult.data.equalPrincipal.interestToPrincipalRatio.toFixed(2)}%
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Difference Highlight Cards */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-gray-200">
                <ArrowLeftRight className="w-4 h-4 text-orange-500" />
                {ui.diffBannerTitle}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/50 p-3">
                  <div className="text-xs text-emerald-700 dark:text-emerald-300">
                    {ui.interestSavedByEP}
                  </div>
                  <div className="mt-1 text-lg font-bold font-mono text-emerald-700 dark:text-emerald-300">
                    {formatMoney(calcResult.data.comparison.totalInterestDiff)}
                    {ui.currencyUnit && (
                      <span className="text-xs font-normal ml-1">{ui.currencyUnit}</span>
                    )}
                  </div>
                </div>
                <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-800 p-3">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {ui.firstMonthHigherBy}
                  </div>
                  <div className="mt-1 text-lg font-bold font-mono text-gray-900 dark:text-gray-100">
                    +{formatMoney(calcResult.data.comparison.firstMonthDiff)}
                  </div>
                </div>
                <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-800 p-3">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {ui.lastMonthLowerBy}
                  </div>
                  <div className="mt-1 text-lg font-bold font-mono text-gray-900 dark:text-gray-100">
                    -{formatMoney(calcResult.data.comparison.lastMonthDiff)}
                  </div>
                </div>
                <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-800 p-3">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {ui.crossoverLabel}
                  </div>
                  <div className="mt-1 text-base font-bold font-mono text-gray-900 dark:text-gray-100">
                    {calcResult.data.comparison.crossoverMonth
                      ? ui.crossoverText(calcResult.data.comparison.crossoverMonth)
                      : ui.crossoverNone}
                  </div>
                </div>
              </div>
            </div>

            {/* Detailed Side-by-Side Comparison Table */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden">
              <div className="px-4 sm:px-5 py-3.5 border-b border-gray-200 dark:border-gray-800">
                <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  {ui.comparisonTableTitle}
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-gray-50 dark:bg-gray-800/70 text-xs text-gray-500 dark:text-gray-400">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">{ui.colMetric}</th>
                      <th className="px-4 py-2.5 font-medium text-right">
                        {ui.colEqualPayment}
                      </th>
                      <th className="px-4 py-2.5 font-medium text-right">
                        {ui.colEqualPrincipal}
                      </th>
                      <th className="px-4 py-2.5 font-medium text-right">{ui.colDifference}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800 font-mono text-xs sm:text-sm">
                    <tr>
                      <td className="px-4 py-2.5 font-sans text-gray-700 dark:text-gray-300">
                        {ui.metricFirstMonth}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {formatMoney(calcResult.data.equalPayment.firstMonthPayment)}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {formatMoney(calcResult.data.equalPrincipal.firstMonthPayment)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-amber-600 dark:text-amber-400">
                        +{formatMoney(calcResult.data.comparison.firstMonthDiff)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-sans text-gray-700 dark:text-gray-300">
                        {ui.metricLastMonth}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {formatMoney(calcResult.data.equalPayment.lastMonthPayment)}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {formatMoney(calcResult.data.equalPrincipal.lastMonthPayment)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-emerald-600 dark:text-emerald-400">
                        -{formatMoney(calcResult.data.comparison.lastMonthDiff)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-sans text-gray-700 dark:text-gray-300">
                        {ui.metricMonthlyDecrease}
                      </td>
                      <td className="px-4 py-2.5 text-right">0.00</td>
                      <td className="px-4 py-2.5 text-right">
                        -{formatMoney(calcResult.data.equalPrincipal.monthlyDecrease)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-gray-500">
                        {formatMoney(calcResult.data.equalPrincipal.monthlyDecrease)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-sans text-gray-700 dark:text-gray-300">
                        {ui.metricPrincipal}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {formatMoney(calcResult.data.principalYuan)}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {formatMoney(calcResult.data.principalYuan)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-gray-500">0.00</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-sans text-gray-700 dark:text-gray-300">
                        {ui.metricTotalInterest}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {formatMoney(calcResult.data.equalPayment.totalInterest)}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {formatMoney(calcResult.data.equalPrincipal.totalInterest)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-emerald-600 dark:text-emerald-400 font-semibold">
                        -{formatMoney(calcResult.data.comparison.totalInterestDiff)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-sans text-gray-700 dark:text-gray-300">
                        {ui.metricInterestRatio}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {calcResult.data.equalPayment.interestToPrincipalRatio.toFixed(2)}%
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {calcResult.data.equalPrincipal.interestToPrincipalRatio.toFixed(2)}%
                      </td>
                      <td className="px-4 py-2.5 text-right text-emerald-600 dark:text-emerald-400">
                        -{calcResult.data.comparison.interestRatioDiff.toFixed(2)}%
                      </td>
                    </tr>
                    <tr className="bg-gray-50/60 dark:bg-gray-800/30 font-semibold">
                      <td className="px-4 py-2.5 font-sans text-gray-900 dark:text-gray-100">
                        {ui.metricTotalPayment}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {formatMoney(calcResult.data.equalPayment.totalPayment)}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {formatMoney(calcResult.data.equalPrincipal.totalPayment)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-emerald-600 dark:text-emerald-400">
                        -{formatMoney(calcResult.data.comparison.totalPaymentDiff)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Remaining Principal Curve & Explanation */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-gray-200">
                  <TrendingDown className="w-4 h-4 text-orange-500" />
                  {ui.curveTitle}
                </div>
                <div className="flex items-center gap-4 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-orange-600 dark:text-orange-400">
                    <span className="w-3 h-0.5 bg-orange-500 inline-block" />
                    {ui.equalPayment}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                    <span className="w-3 h-0.5 bg-emerald-500 inline-block" />
                    {ui.equalPrincipal}
                  </span>
                </div>
              </div>

              <RemainingPrincipalSvgChart
                curve={calcResult.data.yearlyCurve}
                yAxisLabel={ui.curveYAxis}
                yearLabel={ui.curveXAxisYear}
              />

              <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 leading-relaxed bg-gray-50 dark:bg-gray-800/50 rounded-lg p-3">
                {ui.curveMidpointNote(
                  calcResult.data.comparison.midpointYear,
                  calcResult.data.years,
                  calcResult.data.comparison.midpointEqualPaymentRemainingPercent,
                  calcResult.data.comparison.midpointEqualPrincipalRemainingPercent
                )}
              </p>
            </div>

            {/* Amortization Schedule */}
            {activeScheduleData && (
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden">
                <div className="px-4 sm:px-5 py-3.5 border-b border-gray-200 dark:border-gray-800 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                      {ui.scheduleTitle}
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {showAllSchedule ? ui.scheduleAll : ui.scheduleFirstLast}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden text-xs">
                      <button
                        type="button"
                        onClick={() => setScheduleMethod('equal-payment')}
                        className={`px-3 py-1.5 font-medium transition-colors ${
                          scheduleMethod === 'equal-payment'
                            ? 'bg-orange-500 text-white'
                            : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                        }`}
                      >
                        {ui.equalPayment}
                      </button>
                      <button
                        type="button"
                        onClick={() => setScheduleMethod('equal-principal')}
                        className={`px-3 py-1.5 font-medium transition-colors ${
                          scheduleMethod === 'equal-principal'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                        }`}
                      >
                        {ui.equalPrincipal}
                      </button>
                    </div>

                    {activeScheduleData.omittedCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowAllSchedule(prev => !prev)}
                        className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                      >
                        {showAllSchedule
                          ? ui.showSummaryMonths
                          : ui.showAllMonths(activeScheduleData.totalMonths)}
                      </button>
                    )}
                  </div>
                </div>

                <div className="overflow-x-auto max-h-[420px]">
                  <table className="w-full text-xs sm:text-sm text-left">
                    <thead className="sticky top-0 bg-gray-50 dark:bg-gray-800 text-xs text-gray-500 dark:text-gray-400">
                      <tr>
                        <th className="px-4 py-2.5 font-medium">{ui.colPeriod}</th>
                        <th className="px-4 py-2.5 font-medium text-right">{ui.colPayment}</th>
                        <th className="px-4 py-2.5 font-medium text-right">{ui.colPrincipal}</th>
                        <th className="px-4 py-2.5 font-medium text-right">{ui.colInterest}</th>
                        <th className="px-4 py-2.5 font-medium text-right">{ui.colRemaining}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800 font-mono">
                      {showAllSchedule ? (
                        activeScheduleData.schedule.map(row => (
                          <ScheduleTableRow key={row.month} row={row} />
                        ))
                      ) : (
                        <>
                          {activeScheduleData.first12.map(row => (
                            <ScheduleTableRow key={row.month} row={row} />
                          ))}
                          {activeScheduleData.omittedCount > 0 && (
                            <tr>
                              <td
                                colSpan={5}
                                className="px-4 py-2 text-center text-xs font-sans text-gray-400 dark:text-gray-500 bg-gray-50/60 dark:bg-gray-800/30"
                              >
                                {ui.omittedRows(activeScheduleData.omittedCount)}
                              </td>
                            </tr>
                          )}
                          {activeScheduleData.last12.map(row => (
                            <ScheduleTableRow key={row.month} row={row} />
                          ))}
                        </>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}

        {/* Policy Disclaimer */}
        <div className="rounded-xl border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/60 dark:bg-amber-950/20 p-4 text-xs sm:text-sm text-amber-800 dark:text-amber-200 flex items-start gap-2.5">
          <Info className="w-4 h-4 mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <span className="font-semibold">{ui.disclaimerTitle}: </span>
            <span>{ui.disclaimerBody}</span>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}

function ScheduleTableRow({ row }: { row: ScheduleRow }) {
  return (
    <tr className="hover:bg-gray-50/70 dark:hover:bg-gray-800/40">
      <td className="px-4 py-2 text-gray-600 dark:text-gray-400">{row.month}</td>
      <td className="px-4 py-2 text-right text-gray-900 dark:text-gray-100">
        {formatMoney(row.payment)}
      </td>
      <td className="px-4 py-2 text-right text-emerald-700 dark:text-emerald-400">
        {formatMoney(row.principal)}
      </td>
      <td className="px-4 py-2 text-right text-amber-700 dark:text-amber-400">
        {formatMoney(row.interest)}
      </td>
      <td className="px-4 py-2 text-right text-gray-700 dark:text-gray-300">
        {formatMoney(row.remainingPrincipal)}
      </td>
    </tr>
  )
}

function RemainingPrincipalSvgChart({
  curve,
  yAxisLabel,
  yearLabel,
}: {
  curve: {
    year: number
    equalPaymentRemainingPercent: number
    equalPrincipalRemainingPercent: number
  }[]
  yAxisLabel: string
  yearLabel: (y: number) => string
}) {
  const width = 640
  const height = 220
  const padLeft = 48
  const padRight = 18
  const padTop = 18
  const padBottom = 30
  const innerW = width - padLeft - padRight
  const innerH = height - padTop - padBottom
  const maxYear = Math.max(1, curve[curve.length - 1]?.year ?? 1)

  const toX = (year: number) => padLeft + (year / maxYear) * innerW
  const toY = (pct: number) => padTop + ((100 - pct) / 100) * innerH

  const epPoints = curve
    .map(p => `${toX(p.year).toFixed(1)},${toY(p.equalPaymentRemainingPercent).toFixed(1)}`)
    .join(' ')
  const eprPoints = curve
    .map(p => `${toX(p.year).toFixed(1)},${toY(p.equalPrincipalRemainingPercent).toFixed(1)}`)
    .join(' ')

  const midYear = Math.ceil(maxYear / 2)
  const xTicks =
    maxYear <= 2 ? [0, maxYear] : [0, midYear, maxYear]

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[320px] h-auto select-none"
        role="img"
        aria-label={yAxisLabel}
      >
        {[0, 25, 50, 75, 100].map(pct => {
          const y = toY(pct)
          return (
            <g key={pct}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="currentColor"
                className="text-gray-200 dark:text-gray-800"
                strokeDasharray={pct === 0 || pct === 100 ? undefined : '3 3'}
              />
              <text
                x={padLeft - 6}
                y={y + 4}
                textAnchor="end"
                className="fill-gray-400 dark:fill-gray-500 text-[10px] font-mono"
              >
                {pct}%
              </text>
            </g>
          )
        })}

        {xTicks.map(yr => (
          <text
            key={yr}
            x={toX(yr)}
            y={height - 8}
            textAnchor="middle"
            className="fill-gray-400 dark:fill-gray-500 text-[10px] font-mono"
          >
            {yearLabel(yr)}
          </text>
        ))}

        <polyline
          fill="none"
          stroke="#f97316"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={epPoints}
        />
        <polyline
          fill="none"
          stroke="#10b981"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={eprPoints}
        />
      </svg>
    </div>
  )
}
