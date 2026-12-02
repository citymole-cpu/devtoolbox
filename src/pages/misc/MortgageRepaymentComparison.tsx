import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  calculateMortgageComparison,
  COMPARISON_MAX_AMOUNT_WAN,
  COMPARISON_MAX_RATE_PERCENT,
  COMPARISON_MAX_YEARS,
  COMPARISON_MIN_AMOUNT_WAN,
  COMPARISON_MIN_RATE_PERCENT,
  COMPARISON_MIN_YEARS,
  DEFAULT_COMMERCIAL_RATE,
  type MonthlyPaymentSamplePoint,
  type MortgageComparisonErrorCode,
} from '../../lib/mortgageRepaymentComparison'
import {
  AlertCircle,
  ArrowLeftRight,
  BarChart3,
  CheckCircle2,
  Info,
  LineChart,
  RotateCcw,
  Scale,
  Sparkles,
  Trash2,
} from 'lucide-react'

type ChartMode = 'line' | 'bar'

interface ScenarioPreset {
  id: string
  amountWan: string
  years: string
  rate: string
  label: Record<Language, string>
}

interface RatePreset {
  id: string
  category: 'commercial' | 'fund'
  rate: string
  label: Record<Language, string>
}

const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'comm-100w-30y',
    amountWan: '100',
    years: '30',
    rate: '3.3',
    label: {
      'zh-CN': '100万 / 30年 / 商贷 3.3%',
      'en-US': '1M / 30y / Comm. 3.3%',
      'ja-JP': '100万 / 30年 / 民間 3.3%',
    },
  },
  {
    id: 'fund-100w-30y',
    amountWan: '100',
    years: '30',
    rate: '2.85',
    label: {
      'zh-CN': '100万 / 30年 / 公积金 2.85%',
      'en-US': '1M / 30y / Fund 2.85%',
      'ja-JP': '100万 / 30年 / 積立金 2.85%',
    },
  },
  {
    id: 'comm-200w-20y',
    amountWan: '200',
    years: '20',
    rate: '3.5',
    label: {
      'zh-CN': '200万 / 20年 / 商贷 3.5%',
      'en-US': '2M / 20y / Comm. 3.5%',
      'ja-JP': '200万 / 20年 / 民間 3.5%',
    },
  },
  {
    id: 'short-50w-1y',
    amountWan: '50',
    years: '1',
    rate: '3.1',
    label: {
      'zh-CN': '50万 / 1年 / 短期 3.1%',
      'en-US': '500K / 1y / Short 3.1%',
      'ja-JP': '50万 / 1年 / 短期 3.1%',
    },
  },
]

const RATE_PRESETS: RatePreset[] = [
  {
    id: 'commercial-first',
    category: 'commercial',
    rate: '3.3',
    label: {
      'zh-CN': '商贷参考 (3.30%)',
      'en-US': 'Commercial (3.30%)',
      'ja-JP': '民間住宅ローン (3.30%)',
    },
  },
  {
    id: 'commercial-second',
    category: 'commercial',
    rate: '3.85',
    label: {
      'zh-CN': '商贷上浮 (3.85%)',
      'en-US': 'Commercial High (3.85%)',
      'ja-JP': '民間高め (3.85%)',
    },
  },
  {
    id: 'fund-over-5',
    category: 'fund',
    rate: '2.85',
    label: {
      'zh-CN': '公积金 >5年 (2.85%)',
      'en-US': 'Housing Fund >5y (2.85%)',
      'ja-JP': '積立金 >5年 (2.85%)',
    },
  },
  {
    id: 'fund-1-5',
    category: 'fund',
    rate: '2.35',
    label: {
      'zh-CN': '公积金 1–5年 (2.35%)',
      'en-US': 'Housing Fund 1–5y (2.35%)',
      'ja-JP': '積立金 1–5年 (2.35%)',
    },
  },
]

const QUICK_AMOUNTS_WAN = [50, 100, 150, 200, 300]
const QUICK_YEARS = [1, 5, 10, 20, 30]

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function parseInputNumber(raw: string): number {
  const trimmed = raw.trim()
  if (!trimmed) return Number.NaN
  return Number(trimmed)
}

function getUiCopy(language: Language) {
  if (language === 'en-US') {
    return {
      presetsTitle: 'Quick Scenarios',
      resetDefault: 'Reset Default',
      clearAll: 'Clear',
      copyResult: 'Copy Comparison',
      loanAmount: 'Total Loan Amount (×10,000 Yuan)',
      loanAmountRange: '1 – 1,000 (×10k)',
      amountPlaceholder: 'Enter 1 – 1000',
      amountSuffix: '×10k',
      loanYears: 'Loan Term (Years)',
      loanYearsRange: '1 – 30 yrs',
      yearsPlaceholder: 'Enter integer 1 – 30',
      yearShort: (y: number) => `${y}y`,
      annualRate: 'Annual Interest Rate (%)',
      annualRateRange: '1% – 10%',
      ratePlaceholder: 'Enter 1 – 10',
      ratePresetsLabel: 'Commercial / Housing Fund Presets:',
      emptyHint: 'Enter loan amount, term, and annual rate to compare both repayment methods.',
      errors: {
        invalid_amount: 'Please enter a valid positive loan amount (in 10,000 yuan).',
        amount_out_of_range: `Loan amount must be between ${COMPARISON_MIN_AMOUNT_WAN} and ${COMPARISON_MAX_AMOUNT_WAN} (×10,000 yuan).`,
        invalid_years: 'Please enter a valid positive integer for loan term (years).',
        years_out_of_range: `Loan term must be an integer between ${COMPARISON_MIN_YEARS} and ${COMPARISON_MAX_YEARS} years.`,
        invalid_rate: 'Please enter a valid positive annual interest rate (%).',
        rate_out_of_range: `Annual interest rate must be between ${COMPARISON_MIN_RATE_PERCENT}% and ${COMPARISON_MAX_RATE_PERCENT}%.`,
      } satisfies Record<MortgageComparisonErrorCode, string>,

      equalPayment: 'Equal Principal & Interest',
      equalPaymentBadge: 'Fixed Monthly Payment',
      equalPrincipal: 'Equal Principal',
      equalPrincipalBadge: 'Lower Total Interest',
      monthlyPayment: 'Monthly Payment',
      firstMonthPayment: '1st Month',
      lastMonthPayment: 'Last Month',
      monthlyDecrease: 'Monthly Drop',
      totalMonthsLabel: (m: number) => `Total ${m} months`,
      totalPayment: 'Total Repayment',
      totalInterest: 'Total Interest',
      interestRatio: 'Interest / Principal',
      currencyUnit: 'CNY',

      diffSectionTitle: 'Key Differences & Recommendation',
      interestDiffLabel: 'Interest Saved (Equal Principal)',
      interestSavedPct: (pct: number) => `${pct.toFixed(1)}% less interest`,
      firstMonthDiffLabel: '1st Month Extra Pressure',
      lastMonthDiffLabel: 'Last Month Lower By',
      crossoverLabel: 'Payment Crossover Month',
      crossoverValue: (m: number) => `Month ${m} (~Yr ${(m / 12).toFixed(1)})`,
      crossoverNone: 'N/A',
      conclusionTitle: 'Conclusion & Advice',
      conclusionBody: (saved: string, firstExtra: string, crossover: number | null) =>
        `Equal Principal yields lower total interest (saves ${saved} CNY), but requires higher early cash flow (first month is ${firstExtra} CNY higher${
          crossover ? `, dropping below Equal Principal & Interest from month ${crossover}` : ''
        }). Choose Equal Principal if your early repayment capacity is strong or you plan not to prepay soon; choose Equal Principal & Interest for stable monthly budgeting and lighter initial pressure.`,

      tableTitle: 'Side-by-Side Comparison',
      colMetric: 'Metric',
      colEP: 'Equal Principal & Interest',
      colEPR: 'Equal Principal',
      colDiff: 'Difference (EPR vs EP)',
      metricPrincipal: 'Loan Principal',
      metricFirstMonth: '1st Month Payment',
      metricLastMonth: 'Last Month Payment',
      metricDecrease: 'Monthly Decrease',
      metricTotalInterest: 'Total Interest',
      metricInterestRatio: 'Interest / Principal',
      metricTotalPayment: 'Total Repayment',

      chartTitle: 'Monthly Payment Over Time',
      chartSubtitle: (isMonthly: boolean) =>
        isMonthly ? 'Monthly sampling (12 months)' : 'Yearly sampling (Month 1 & year-ends)',
      chartLine: 'Line Chart',
      chartBar: 'Bar Chart',
      chartYAxis: 'Monthly Payment (CNY)',
      sampleMonthLabel: (m: number) => `M${m}`,
      sampleYearLabel: (y: number) => `Yr ${y}`,
      samplesTableTitle: 'Sampled Payment Schedule',
      colSampleTime: 'Timepoint',
      colEpMonthly: 'Equal P&I Payment',
      colEprMonthly: 'Equal Principal Payment',
      colMonthlyDiff: 'Monthly Diff (EPR − EP)',
      firstMonthTag: 'Month 1',
      yearEndTag: (y: number, m: number) => `Year ${y} (M${m})`,
      monthOnlyTag: (m: number) => `Month ${m}`,

      disclaimerTitle: 'Estimation Notice',
      disclaimerBody:
        'Results are estimated using standard equal-installment formulas. Actual monthly payments, day-count conventions, and LPR/rate adjustments are subject to your bank loan contract.',
      copySummary: (p: {
        amountWan: number
        years: number
        rate: number
        epMonthly: number
        epInterest: number
        epTotal: number
        eprFirst: number
        eprLast: number
        eprDec: number
        eprInterest: number
        eprTotal: number
        interestDiff: number
      }) =>
        `Mortgage Repayment Comparison (${p.amountWan}0k CNY / ${p.years} yrs / ${p.rate}%)\n` +
        `- Equal Principal & Interest: Monthly ${formatMoney(p.epMonthly)}, Total Interest ${formatMoney(p.epInterest)}, Total Repayment ${formatMoney(p.epTotal)}\n` +
        `- Equal Principal: 1st Month ${formatMoney(p.eprFirst)}, Last Month ${formatMoney(p.eprLast)}, Monthly Drop ${formatMoney(p.eprDec)}, Total Interest ${formatMoney(p.eprInterest)}, Total Repayment ${formatMoney(p.eprTotal)}\n` +
        `- Interest Difference: Equal Principal saves ${formatMoney(p.interestDiff)} CNY`,
    }
  }

  if (language === 'ja-JP') {
    return {
      presetsTitle: 'プリセット条件',
      resetDefault: '初期値に戻す',
      clearAll: 'クリア',
      copyResult: '比較結果をコピー',
      loanAmount: '借入総額（万元）',
      loanAmountRange: '1 – 1,000 万元',
      amountPlaceholder: '1 – 1000 を入力',
      amountSuffix: '万元',
      loanYears: '返済期間（年）',
      loanYearsRange: '1 – 30 年',
      yearsPlaceholder: '1 – 30 の整数',
      yearShort: (y: number) => `${y}年`,
      annualRate: '年利率（%）',
      annualRateRange: '1% – 10%',
      ratePlaceholder: '1 – 10 を入力',
      ratePresetsLabel: '民間 / 公積金 利率プリセット:',
      emptyHint: '借入総額・返済期間・年利率を入力すると、2つの返済方式を並べて比較します。',
      errors: {
        invalid_amount: '有効な正の借入総額（万元）を入力してください。',
        amount_out_of_range: `借入総額は ${COMPARISON_MIN_AMOUNT_WAN}〜${COMPARISON_MAX_AMOUNT_WAN} 万元の範囲で入力してください。`,
        invalid_years: '返済期間は有効な正の整数（年）で入力してください。',
        years_out_of_range: `返済期間は ${COMPARISON_MIN_YEARS}〜${COMPARISON_MAX_YEARS} 年の整数で入力してください。`,
        invalid_rate: '有効な正の年利率（%）を入力してください。',
        rate_out_of_range: `年利率は ${COMPARISON_MIN_RATE_PERCENT}%〜${COMPARISON_MAX_RATE_PERCENT}% の範囲で入力してください。`,
      } satisfies Record<MortgageComparisonErrorCode, string>,

      equalPayment: '元利均等返済',
      equalPaymentBadge: '毎月定額で管理しやすい',
      equalPrincipal: '元金均等返済',
      equalPrincipalBadge: '総利息が少ない',
      monthlyPayment: '毎月返済額（定額）',
      firstMonthPayment: '初回返済額',
      lastMonthPayment: '最終回返済額',
      monthlyDecrease: '毎月の減少額',
      totalMonthsLabel: (m: number) => `全 ${m} 回`,
      totalPayment: '総返済額',
      totalInterest: '総利息額',
      interestRatio: '利息/元本比',
      currencyUnit: '元',

      diffSectionTitle: '差額サマリーと選び方アドバイス',
      interestDiffLabel: '総利息の差額（元金均等が節約）',
      interestSavedPct: (pct: number) => `利息を ${pct.toFixed(1)}% 削減`,
      firstMonthDiffLabel: '初月の負担増',
      lastMonthDiffLabel: '最終月の負担減',
      crossoverLabel: '返済額が逆転する回',
      crossoverValue: (m: number) => `第 ${m} 回（約 ${(m / 12).toFixed(1)} 年）`,
      crossoverNone: 'なし',
      conclusionTitle: '結論・アドバイス',
      conclusionBody: (saved: string, firstExtra: string, crossover: number | null) =>
        `総利息がより少ないのは「元金均等返済」（${saved} 元節約）ですが、初期の返済負担は大きくなります（初回は ${firstExtra} 元多くなります${
          crossover ? `。第 ${crossover} 回以降は元利均等を下回ります` : ''
        }）。初期の返済余力があり総利息を抑えたい場合は元金均等、毎月の家計を一定に保ちたい場合は元利均等がおすすめです。`,

      tableTitle: '主要指標の並列比較表',
      colMetric: '比較項目',
      colEP: '元利均等返済',
      colEPR: '元金均等返済',
      colDiff: '差額（元金均等 − 元利均等）',
      metricPrincipal: '借入元本',
      metricFirstMonth: '初回返済額',
      metricLastMonth: '最終回返済額',
      metricDecrease: '毎月の逓減額',
      metricTotalInterest: '総利息額',
      metricInterestRatio: '利息 / 元本 比率',
      metricTotalPayment: '総返済額',

      chartTitle: '毎月返済額の推移比較',
      chartSubtitle: (isMonthly: boolean) =>
        isMonthly ? '月次サンプリング（全12回）' : '年次サンプリング（初回＋各年末）',
      chartLine: '折れ線',
      chartBar: '棒グラフ',
      chartYAxis: '毎月返済額（元）',
      sampleMonthLabel: (m: number) => `${m}回`,
      sampleYearLabel: (y: number) => `${y}年`,
      samplesTableTitle: 'サンプリング返済額明細',
      colSampleTime: '時点',
      colEpMonthly: '元利均等 月額',
      colEprMonthly: '元金均等 月額',
      colMonthlyDiff: '月額差（元金 − 元利）',
      firstMonthTag: '第 1 回',
      yearEndTag: (y: number, m: number) => `${y} 年末（第 ${m} 回）`,
      monthOnlyTag: (m: number) => `第 ${m} 回`,

      disclaimerTitle: '試算に関するご注意',
      disclaimerBody:
        '本ツールの数値は標準的な均等返済計算式による概算です。実際の返済額・日割り計算・金利改定ルールは銀行とのローン契約書をご確認ください。',
      copySummary: (p: {
        amountWan: number
        years: number
        rate: number
        epMonthly: number
        epInterest: number
        epTotal: number
        eprFirst: number
        eprLast: number
        eprDec: number
        eprInterest: number
        eprTotal: number
        interestDiff: number
      }) =>
        `住宅ローン返済方式比較（${p.amountWan}万元 / ${p.years}年 / 年利 ${p.rate}%）\n` +
        `- 元利均等：毎月 ${formatMoney(p.epMonthly)}、総利息 ${formatMoney(p.epInterest)}、総返済額 ${formatMoney(p.epTotal)}\n` +
        `- 元金均等：初回 ${formatMoney(p.eprFirst)}、最終回 ${formatMoney(p.eprLast)}、毎月減額 ${formatMoney(p.eprDec)}、総利息 ${formatMoney(p.eprInterest)}、総返済額 ${formatMoney(p.eprTotal)}\n` +
        `- 総利息差額：元金均等の方が ${formatMoney(p.interestDiff)} 元少ない`,
    }
  }

  return {
    presetsTitle: '快捷场景预设',
    resetDefault: '恢复默认',
    clearAll: '清空',
    copyResult: '复制对比结果',
    loanAmount: '贷款总额（万元）',
    loanAmountRange: '1–1000 万元',
    amountPlaceholder: '输入 1–1000',
    amountSuffix: '万元',
    loanYears: '贷款年限（年）',
    loanYearsRange: '1–30 年',
    yearsPlaceholder: '输入 1–30 整数',
    yearShort: (y: number) => `${y}年`,
    annualRate: '年利率（%）',
    annualRateRange: '1%–10%',
    ratePlaceholder: '输入 1–10',
    ratePresetsLabel: '商贷 / 公积金快捷利率预设：',
    emptyHint: '请输入贷款总额、贷款年限与年利率，实时对比等额本息与等额本金。',
    errors: {
      invalid_amount: '请输入有效的正数贷款总额（单位：万元）。',
      amount_out_of_range: `贷款总额需在 ${COMPARISON_MIN_AMOUNT_WAN}–${COMPARISON_MAX_AMOUNT_WAN} 万元之间。`,
      invalid_years: '贷款年限须为正整数（单位：年）。',
      years_out_of_range: `贷款年限需在 ${COMPARISON_MIN_YEARS}–${COMPARISON_MAX_YEARS} 年之间（整数）。`,
      invalid_rate: '请输入有效的正数年利率（%）。',
      rate_out_of_range: `年利率需在 ${COMPARISON_MIN_RATE_PERCENT}%–${COMPARISON_MAX_RATE_PERCENT}% 之间。`,
    } satisfies Record<MortgageComparisonErrorCode, string>,

    equalPayment: '等额本息',
    equalPaymentBadge: '每月固定月供',
    equalPrincipal: '等额本金',
    equalPrincipalBadge: '总利息更低',
    monthlyPayment: '每月固定月供',
    firstMonthPayment: '首月月供',
    lastMonthPayment: '末月月供',
    monthlyDecrease: '每月递减',
    totalMonthsLabel: (m: number) => `共 ${m} 期`,
    totalPayment: '总还款额',
    totalInterest: '总利息',
    interestRatio: '利息占本金比',
    currencyUnit: '元',

    diffSectionTitle: '核心差额与结论建议',
    interestDiffLabel: '总利息差额（等额本金少付）',
    interestSavedPct: (pct: number) => `少付约 ${pct.toFixed(1)}% 利息`,
    firstMonthDiffLabel: '首月月供压力差',
    lastMonthDiffLabel: '末月月供少还',
    crossoverLabel: '月供反超节点',
    crossoverValue: (m: number) => `第 ${m} 期（约 ${(m / 12).toFixed(1)} 年）`,
    crossoverNone: '无',
    conclusionTitle: '结论与选择建议',
    conclusionBody: (saved: string, firstExtra: string, crossover: number | null) =>
      `总利息更低的是等额本金（可节省利息 ${saved} 元），但前期月供压力更大（首月多还 ${firstExtra} 元${
        crossover ? `，第 ${crossover} 期起月供开始低于等额本息` : ''
      }）。若前期现金流充裕、看重长期省息且短期内不打算提前还款，优先选等额本金；若收入稳定、希望前期月供更轻松或计划中期提前还款，选等额本息更稳妥。`,

    tableTitle: '两种还款方式并排对比明细',
    colMetric: '对比指标',
    colEP: '等额本息',
    colEPR: '等额本金',
    colDiff: '差额（等额本金 − 等额本息）',
    metricPrincipal: '贷款本金',
    metricFirstMonth: '首月月供',
    metricLastMonth: '末月月供',
    metricDecrease: '每月递减额',
    metricTotalInterest: '总利息',
    metricInterestRatio: '利息占本金比',
    metricTotalPayment: '总还款额',

    chartTitle: '月供随时间变化对比图',
    chartSubtitle: (isMonthly: boolean) =>
      isMonthly ? '按月采样（1 年期共 12 期）' : '按年采样（含第 1 期首月及各年末）',
    chartLine: '折线图',
    chartBar: '条形图',
    chartYAxis: '月供金额（元）',
    sampleMonthLabel: (m: number) => `${m}月`,
    sampleYearLabel: (y: number) => `${y}年`,
    samplesTableTitle: '采样节点月供对比表',
    colSampleTime: '还款时间节点',
    colEpMonthly: '等额本息月供',
    colEprMonthly: '等额本金月供',
    colMonthlyDiff: '当期差额（本金 − 本息）',
    firstMonthTag: '第 1 期（首月）',
    yearEndTag: (y: number, m: number) => `第 ${y} 年末（第 ${m} 期）`,
    monthOnlyTag: (m: number) => `第 ${m} 期`,

    disclaimerTitle: '公式估算说明',
    disclaimerBody:
      '本页结果为按标准等额本息与等额本金公式估算，未计入放款首期不足月天数、LPR 利率重定价周期及银行个性化规则，实际还款计划以银行贷款合同为准。',
    copySummary: (p: {
      amountWan: number
      years: number
      rate: number
      epMonthly: number
      epInterest: number
      epTotal: number
      eprFirst: number
      eprLast: number
      eprDec: number
      eprInterest: number
      eprTotal: number
      interestDiff: number
    }) =>
      `房贷还款方式对比（${p.amountWan}万元 / ${p.years}年 / 年利率 ${p.rate}%）\n` +
      `- 等额本息：月供 ${formatMoney(p.epMonthly)} 元，总利息 ${formatMoney(p.epInterest)} 元，总还款额 ${formatMoney(p.epTotal)} 元\n` +
      `- 等额本金：首月 ${formatMoney(p.eprFirst)} 元，末月 ${formatMoney(p.eprLast)} 元，每月递减 ${formatMoney(p.eprDec)} 元，总利息 ${formatMoney(p.eprInterest)} 元，总还款额 ${formatMoney(p.eprTotal)} 元\n` +
      `- 利息差额：等额本金少付 ${formatMoney(p.interestDiff)} 元`,
  }
}

export default function MortgageRepaymentComparison() {
  const { language } = useI18n()
  const ui = useMemo(() => getUiCopy(language), [language])

  const [amountWanInput, setAmountWanInput] = useState('100')
  const [yearsInput, setYearsInput] = useState('30')
  const [rateInput, setRateInput] = useState(String(DEFAULT_COMMERCIAL_RATE))
  const [chartMode, setChartMode] = useState<ChartMode>('line')

  const calcResult = useMemo(() => {
    const principalWan = parseInputNumber(amountWanInput)
    const years = parseInputNumber(yearsInput)
    const annualRatePercent = parseInputNumber(rateInput)
    return calculateMortgageComparison({
      principalWan,
      years,
      annualRatePercent,
    })
  }, [amountWanInput, yearsInput, rateInput])

  const hasAnyInput = Boolean(
    amountWanInput.trim() || yearsInput.trim() || rateInput.trim()
  )

  const applyScenario = (preset: ScenarioPreset) => {
    setAmountWanInput(preset.amountWan)
    setYearsInput(preset.years)
    setRateInput(preset.rate)
  }

  const handleReset = () => {
    setAmountWanInput('100')
    setYearsInput('30')
    setRateInput(String(DEFAULT_COMMERCIAL_RATE))
  }

  const handleClear = () => {
    setAmountWanInput('')
    setYearsInput('')
    setRateInput('')
  }

  const copyText = useMemo(() => {
    if (!calcResult.ok) return ''
    const { equalPayment, equalPrincipal, interestDifference } = calcResult.data
    return ui.copySummary({
      amountWan: calcResult.data.principalWan,
      years: calcResult.data.years,
      rate: calcResult.data.annualRatePercent,
      epMonthly: equalPayment.monthlyPaymentFirst,
      epInterest: equalPayment.totalInterest,
      epTotal: equalPayment.totalPayment,
      eprFirst: equalPrincipal.monthlyPaymentFirst,
      eprLast: equalPrincipal.monthlyPaymentLast,
      eprDec: equalPrincipal.monthlyDecrease,
      eprInterest: equalPrincipal.totalInterest,
      eprTotal: equalPrincipal.totalPayment,
      interestDiff: interestDifference,
    })
  }, [calcResult, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Input Card */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-6 space-y-5">
          {/* Quick Scenario Presets & Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400">
                <Sparkles className="w-3.5 h-3.5 text-orange-500" />
                {ui.presetsTitle}:
              </span>
              {SCENARIO_PRESETS.map(preset => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyScenario(preset)}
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
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 border border-gray-200 dark:border-gray-700 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {ui.resetDefault}
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 border border-gray-200 dark:border-gray-700 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {ui.clearAll}
              </button>
            </div>
          </div>

          {/* 3 Main Inputs */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Loan Amount (1-1000 万) */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="mrc-amount"
                  className="text-sm font-medium text-gray-700 dark:text-gray-300"
                >
                  {ui.loanAmount}
                </label>
                <span className="text-xs text-gray-400 dark:text-gray-500">
                  {ui.loanAmountRange}
                </span>
              </div>
              <div className="relative">
                <input
                  id="mrc-amount"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  min={COMPARISON_MIN_AMOUNT_WAN}
                  max={COMPARISON_MAX_AMOUNT_WAN}
                  value={amountWanInput}
                  onChange={e => setAmountWanInput(e.target.value)}
                  placeholder={ui.amountPlaceholder}
                  className="w-full px-3.5 py-2.5 pr-14 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 dark:text-gray-500 pointer-events-none">
                  {ui.amountSuffix}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {QUICK_AMOUNTS_WAN.map(amt => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setAmountWanInput(String(amt))}
                    className={`px-2 py-0.5 rounded text-xs font-mono transition-colors ${
                      amountWanInput === String(amt)
                        ? 'bg-orange-500 text-white'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-orange-50 dark:hover:bg-orange-950/40'
                    }`}
                  >
                    {amt}
                    {ui.amountSuffix}
                  </button>
                ))}
              </div>
            </div>

            {/* Loan Years (1-30) */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="mrc-years"
                  className="text-sm font-medium text-gray-700 dark:text-gray-300"
                >
                  {ui.loanYears}
                </label>
                <span className="text-xs text-gray-400 dark:text-gray-500">
                  {ui.loanYearsRange}
                </span>
              </div>
              <input
                id="mrc-years"
                type="number"
                inputMode="numeric"
                step="1"
                min={COMPARISON_MIN_YEARS}
                max={COMPARISON_MAX_YEARS}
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

            {/* Annual Rate (1-10%) */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="mrc-rate"
                  className="text-sm font-medium text-gray-700 dark:text-gray-300"
                >
                  {ui.annualRate}
                </label>
                <span className="text-xs text-gray-400 dark:text-gray-500">
                  {ui.annualRateRange}
                </span>
              </div>
              <div className="relative">
                <input
                  id="mrc-rate"
                  type="number"
                  inputMode="decimal"
                  step="0.05"
                  min={COMPARISON_MIN_RATE_PERCENT}
                  max={COMPARISON_MAX_RATE_PERCENT}
                  value={rateInput}
                  onChange={e => setRateInput(e.target.value)}
                  placeholder={ui.ratePlaceholder}
                  className="w-full px-3.5 py-2.5 pr-9 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 dark:text-gray-500 pointer-events-none">
                  %
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {RATE_PRESETS.map(rp => (
                  <button
                    key={rp.id}
                    type="button"
                    onClick={() => setRateInput(rp.rate)}
                    className={`px-2 py-0.5 rounded text-xs transition-colors ${
                      rateInput === rp.rate
                        ? 'bg-orange-500 text-white'
                        : rp.category === 'commercial'
                          ? 'bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950/60'
                          : 'bg-sky-50 dark:bg-sky-950/30 text-sky-800 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-950/60'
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
              <Scale className="w-4 h-4" />
              <span>{ui.emptyHint}</span>
            </div>
          )}
        </div>

        {/* Results */}
        {calcResult.ok && (
          <>
            {/* Side-by-Side Cards */}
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
                    {formatMoney(calcResult.data.equalPayment.monthlyPaymentFirst)}
                    <span className="text-sm font-normal text-gray-500 dark:text-gray-400 ml-1">
                      {ui.currencyUnit}
                    </span>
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
                    <div className="text-gray-500 dark:text-gray-400">{ui.interestRatio}</div>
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
                      {formatMoney(calcResult.data.equalPrincipal.monthlyPaymentFirst)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-600 dark:text-gray-400">
                      {ui.lastMonthPayment}
                    </div>
                    <div className="mt-1 text-xl sm:text-2xl font-bold font-mono text-gray-900 dark:text-gray-50">
                      {formatMoney(calcResult.data.equalPrincipal.monthlyPaymentLast)}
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
                    <div className="text-gray-500 dark:text-gray-400">{ui.interestRatio}</div>
                    <div className="mt-1 font-mono font-semibold text-gray-900 dark:text-gray-100">
                      {calcResult.data.equalPrincipal.interestToPrincipalRatio.toFixed(2)}%
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Key Differences & Conclusion */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-5 space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-gray-200">
                <ArrowLeftRight className="w-4 h-4 text-orange-500" />
                {ui.diffSectionTitle}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-lg bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/50 p-3">
                  <div className="text-xs text-emerald-700 dark:text-emerald-300">
                    {ui.interestDiffLabel}
                  </div>
                  <div className="mt-1 text-lg font-bold font-mono text-emerald-700 dark:text-emerald-300">
                    {formatMoney(calcResult.data.interestDifference)}
                    <span className="text-xs font-normal ml-1">{ui.currencyUnit}</span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-emerald-600 dark:text-emerald-400">
                    {ui.interestSavedPct(calcResult.data.interestSavingsPercent)}
                  </div>
                </div>

                <div className="rounded-lg bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/70 dark:border-amber-900/50 p-3">
                  <div className="text-xs text-amber-700 dark:text-amber-300">
                    {ui.firstMonthDiffLabel}
                  </div>
                  <div className="mt-1 text-lg font-bold font-mono text-amber-700 dark:text-amber-300">
                    +{formatMoney(calcResult.data.firstMonthPaymentDiff)}
                    <span className="text-xs font-normal ml-1">{ui.currencyUnit}</span>
                  </div>
                </div>

                <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-800 p-3">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {ui.lastMonthDiffLabel}
                  </div>
                  <div className="mt-1 text-lg font-bold font-mono text-gray-900 dark:text-gray-100">
                    -{formatMoney(calcResult.data.lastMonthPaymentDiff)}
                    <span className="text-xs font-normal ml-1">{ui.currencyUnit}</span>
                  </div>
                </div>

                <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-800 p-3">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {ui.crossoverLabel}
                  </div>
                  <div className="mt-1 text-base font-bold font-mono text-gray-900 dark:text-gray-100">
                    {calcResult.data.crossoverMonth
                      ? ui.crossoverValue(calcResult.data.crossoverMonth)
                      : ui.crossoverNone}
                  </div>
                </div>
              </div>

              <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 p-3.5 flex items-start gap-2.5 text-xs sm:text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <span className="font-semibold text-gray-900 dark:text-gray-100">
                    {ui.conclusionTitle}:{' '}
                  </span>
                  <span>
                    {ui.conclusionBody(
                      formatMoney(calcResult.data.interestDifference),
                      formatMoney(calcResult.data.firstMonthPaymentDiff),
                      calcResult.data.crossoverMonth
                    )}
                  </span>
                </div>
              </div>
            </div>

            {/* Detailed Side-by-Side Table */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden">
              <div className="px-4 sm:px-5 py-3.5 border-b border-gray-200 dark:border-gray-800">
                <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  {ui.tableTitle}
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-gray-50 dark:bg-gray-800/70 text-xs text-gray-500 dark:text-gray-400">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">{ui.colMetric}</th>
                      <th className="px-4 py-2.5 font-medium text-right">{ui.colEP}</th>
                      <th className="px-4 py-2.5 font-medium text-right">{ui.colEPR}</th>
                      <th className="px-4 py-2.5 font-medium text-right">{ui.colDiff}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800 font-mono text-xs sm:text-sm">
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
                        {ui.metricFirstMonth}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {formatMoney(calcResult.data.equalPayment.monthlyPaymentFirst)}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {formatMoney(calcResult.data.equalPrincipal.monthlyPaymentFirst)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-amber-600 dark:text-amber-400">
                        +{formatMoney(calcResult.data.firstMonthPaymentDiff)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-sans text-gray-700 dark:text-gray-300">
                        {ui.metricLastMonth}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {formatMoney(calcResult.data.equalPayment.monthlyPaymentLast)}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {formatMoney(calcResult.data.equalPrincipal.monthlyPaymentLast)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-emerald-600 dark:text-emerald-400">
                        -{formatMoney(calcResult.data.lastMonthPaymentDiff)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-sans text-gray-700 dark:text-gray-300">
                        {ui.metricDecrease}
                      </td>
                      <td className="px-4 py-2.5 text-right">0.00</td>
                      <td className="px-4 py-2.5 text-right">
                        -{formatMoney(calcResult.data.equalPrincipal.monthlyDecrease)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-gray-500">
                        -{formatMoney(calcResult.data.equalPrincipal.monthlyDecrease)}
                      </td>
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
                        -{formatMoney(calcResult.data.interestDifference)}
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
                        -
                        {(
                          calcResult.data.equalPayment.interestToPrincipalRatio -
                          calcResult.data.equalPrincipal.interestToPrincipalRatio
                        ).toFixed(2)}
                        %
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
                        -{formatMoney(calcResult.data.interestDifference)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Monthly Payment Trend Comparison Chart */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                    {ui.chartTitle}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {ui.chartSubtitle(calcResult.data.years === 1)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-4 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-orange-600 dark:text-orange-400">
                      <span className="w-3 h-2 rounded-sm bg-orange-500 inline-block" />
                      {ui.equalPayment}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                      <span className="w-3 h-2 rounded-sm bg-emerald-500 inline-block" />
                      {ui.equalPrincipal}
                    </span>
                  </div>

                  <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden text-xs">
                    <button
                      type="button"
                      onClick={() => setChartMode('line')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 font-medium transition-colors ${
                        chartMode === 'line'
                          ? 'bg-orange-500 text-white'
                          : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                      }`}
                    >
                      <LineChart className="w-3.5 h-3.5" />
                      {ui.chartLine}
                    </button>
                    <button
                      type="button"
                      onClick={() => setChartMode('bar')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 font-medium transition-colors ${
                        chartMode === 'bar'
                          ? 'bg-orange-500 text-white'
                          : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                      }`}
                    >
                      <BarChart3 className="w-3.5 h-3.5" />
                      {ui.chartBar}
                    </button>
                  </div>
                </div>
              </div>

              <MonthlyPaymentSvgChart
                samples={calcResult.data.paymentSamples}
                years={calcResult.data.years}
                mode={chartMode}
                yAxisLabel={ui.chartYAxis}
                monthLabel={ui.sampleMonthLabel}
                yearLabel={ui.sampleYearLabel}
              />
            </div>

            {/* Sampled Payment Schedule Table */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden">
              <div className="px-4 sm:px-5 py-3.5 border-b border-gray-200 dark:border-gray-800">
                <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  {ui.samplesTableTitle}
                </h3>
              </div>
              <div className="overflow-x-auto max-h-[380px]">
                <table className="w-full text-xs sm:text-sm text-left">
                  <thead className="sticky top-0 bg-gray-50 dark:bg-gray-800 text-xs text-gray-500 dark:text-gray-400">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">{ui.colSampleTime}</th>
                      <th className="px-4 py-2.5 font-medium text-right">{ui.colEpMonthly}</th>
                      <th className="px-4 py-2.5 font-medium text-right">{ui.colEprMonthly}</th>
                      <th className="px-4 py-2.5 font-medium text-right">{ui.colMonthlyDiff}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800 font-mono">
                    {calcResult.data.paymentSamples.map(sample => {
                      const diff = sample.equalPrincipalMonthly - sample.equalPaymentMonthly
                      const timeLabel =
                        calcResult.data.years === 1
                          ? ui.monthOnlyTag(sample.month)
                          : sample.isFirstMonth
                            ? ui.firstMonthTag
                            : ui.yearEndTag(sample.year, sample.month)
                      return (
                        <tr
                          key={sample.month}
                          className="hover:bg-gray-50/70 dark:hover:bg-gray-800/40"
                        >
                          <td className="px-4 py-2 font-sans text-gray-700 dark:text-gray-300">
                            {timeLabel}
                          </td>
                          <td className="px-4 py-2 text-right text-orange-600 dark:text-orange-400">
                            {formatMoney(sample.equalPaymentMonthly)}
                          </td>
                          <td className="px-4 py-2 text-right text-emerald-600 dark:text-emerald-400">
                            {formatMoney(sample.equalPrincipalMonthly)}
                          </td>
                          <td
                            className={`px-4 py-2 text-right ${
                              diff > 0
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {diff >= 0 ? '+' : ''}
                            {formatMoney(diff)}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* Estimation Disclaimer */}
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

function MonthlyPaymentSvgChart({
  samples,
  years,
  mode,
  yAxisLabel,
  monthLabel,
  yearLabel,
}: {
  samples: MonthlyPaymentSamplePoint[]
  years: number
  mode: ChartMode
  yAxisLabel: string
  monthLabel: (m: number) => string
  yearLabel: (y: number) => string
}) {
  const width = 680
  const height = 250
  const padLeft = 64
  const padRight = 20
  const padTop = 20
  const padBottom = 34
  const innerW = width - padLeft - padRight
  const innerH = height - padTop - padBottom

  const allValues = samples.flatMap(s => [
    s.equalPaymentMonthly,
    s.equalPrincipalMonthly,
  ])
  const rawMax = Math.max(...allValues, 1)
  const rawMin = Math.min(...allValues, 0)
  const yMin = Math.max(0, Math.floor((rawMin * 0.85) / 100) * 100)
  const yMax = Math.ceil((rawMax * 1.08) / 100) * 100
  const span = Math.max(1, yMax - yMin)

  const count = samples.length
  const toY = (val: number) => padTop + ((yMax - val) / span) * innerH
  const toX = (idx: number) =>
    count <= 1 ? padLeft + innerW / 2 : padLeft + (idx / (count - 1)) * innerW

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map(ratio =>
    Math.round(yMin + ratio * span)
  )

  const epPoints = samples
    .map((s, idx) => `${toX(idx).toFixed(1)},${toY(s.equalPaymentMonthly).toFixed(1)}`)
    .join(' ')
  const eprPoints = samples
    .map((s, idx) => `${toX(idx).toFixed(1)},${toY(s.equalPrincipalMonthly).toFixed(1)}`)
    .join(' ')

  const xTickIndices = useMemo(() => {
    if (count <= 6) return samples.map((_, idx) => idx)
    const step = Math.ceil((count - 1) / 5)
    const indices: number[] = []
    for (let i = 0; i < count; i += step) {
      indices.push(i)
    }
    if (indices[indices.length - 1] !== count - 1) {
      indices.push(count - 1)
    }
    return indices
  }, [count, samples])

  const formatTickLabel = (sample: MonthlyPaymentSamplePoint) => {
    if (years === 1) return monthLabel(sample.month)
    if (sample.isFirstMonth) return monthLabel(1)
    return yearLabel(sample.year)
  }

  const slotW = innerW / Math.max(1, count)
  const barW = Math.max(2.5, Math.min(14, slotW * 0.34))

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[340px] h-auto select-none"
        role="img"
        aria-label={yAxisLabel}
      >
        {/* Horizontal Grid Lines & Y Axis Labels */}
        {yTicks.map((val, i) => {
          const y = toY(val)
          return (
            <g key={i}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="currentColor"
                className="text-gray-200 dark:text-gray-800"
                strokeDasharray={i === 0 ? undefined : '3 3'}
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-gray-400 dark:fill-gray-500 text-[10px] font-mono"
              >
                {val.toLocaleString('en-US')}
              </text>
            </g>
          )
        })}

        {/* X Axis Labels */}
        {xTickIndices.map(idx => {
          const x =
            mode === 'bar'
              ? padLeft + (idx + 0.5) * slotW
              : toX(idx)
          return (
            <text
              key={idx}
              x={x}
              y={height - 10}
              textAnchor="middle"
              className="fill-gray-400 dark:fill-gray-500 text-[10px] font-mono"
            >
              {formatTickLabel(samples[idx])}
            </text>
          )
        })}

        {mode === 'line' ? (
          <>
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
            {samples.map((s, idx) => (
              <g key={s.month}>
                <circle
                  cx={toX(idx)}
                  cy={toY(s.equalPaymentMonthly)}
                  r={count > 20 ? 2.2 : 3.2}
                  fill="#f97316"
                />
                <circle
                  cx={toX(idx)}
                  cy={toY(s.equalPrincipalMonthly)}
                  r={count > 20 ? 2.2 : 3.2}
                  fill="#10b981"
                />
              </g>
            ))}
          </>
        ) : (
          samples.map((s, idx) => {
            const centerX = padLeft + (idx + 0.5) * slotW
            const baseY = padTop + innerH
            const epY = toY(s.equalPaymentMonthly)
            const eprY = toY(s.equalPrincipalMonthly)
            return (
              <g key={s.month}>
                <rect
                  x={centerX - barW - 1}
                  y={epY}
                  width={barW}
                  height={Math.max(1, baseY - epY)}
                  rx="1.5"
                  fill="#f97316"
                  fillOpacity="0.85"
                />
                <rect
                  x={centerX + 1}
                  y={eprY}
                  width={barW}
                  height={Math.max(1, baseY - eprY)}
                  rx="1.5"
                  fill="#10b981"
                  fillOpacity="0.85"
                />
              </g>
            )
          })
        )}
      </svg>
    </div>
  )
}
