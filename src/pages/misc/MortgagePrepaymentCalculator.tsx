import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  calculateMortgagePrepayment,
  getCurrentYearMonth,
  type MortgagePrepaymentErrorCode,
  type PrepaymentStrategy,
  type RepaymentMethod,
  type ScheduleRow,
} from '../../lib/mortgagePrepaymentCalculator'
import {
  AlertCircle,
  ArrowRight,
  Calculator,
  Calendar,
  Info,
  Sparkles,
  Trash2,
  TrendingDown,
} from 'lucide-react'

type AmountUnit = 'wan' | 'yuan'
type TermUnit = 'years' | 'months'

interface PrepaymentPreset {
  id: string
  amountWan: string
  rate: string
  years: string
  paidMonths: string
  prepayWan: string
  label: {
    'zh-CN': string
    'en-US': string
    'ja-JP': string
  }
}

const PRESETS: PrepaymentPreset[] = [
  {
    id: '100w-3.5-30y-36m-20w',
    amountWan: '100',
    rate: '3.5',
    years: '30',
    paidMonths: '36',
    prepayWan: '20',
    label: {
      'zh-CN': '100万 / 3.5% / 30年 / 已还36期 / 提前还20万',
      'en-US': '1M / 3.5% / 30y / Paid 36m / Prepay 200K',
      'ja-JP': '100万 / 3.5% / 30年 / 36回済 / 繰上20万',
    },
  },
  {
    id: '200w-3.8-30y-60m-30w',
    amountWan: '200',
    rate: '3.8',
    years: '30',
    paidMonths: '60',
    prepayWan: '30',
    label: {
      'zh-CN': '200万 / 3.8% / 30年 / 已还60期 / 提前还30万',
      'en-US': '2M / 3.8% / 30y / Paid 60m / Prepay 300K',
      'ja-JP': '200万 / 3.8% / 30年 / 60回済 / 繰上30万',
    },
  },
  {
    id: '150w-3.1-20y-24m-25w',
    amountWan: '150',
    rate: '3.1',
    years: '20',
    paidMonths: '24',
    prepayWan: '25',
    label: {
      'zh-CN': '150万 / 3.1% / 20年 / 已还24期 / 提前还25万',
      'en-US': '1.5M / 3.1% / 20y / Paid 24m / Prepay 250K',
      'ja-JP': '150万 / 3.1% / 20年 / 24回済 / 繰上25万',
    },
  },
  {
    id: '80w-4.2-25y-48m-15w',
    amountWan: '80',
    rate: '4.2',
    years: '25',
    paidMonths: '48',
    prepayWan: '15',
    label: {
      'zh-CN': '80万 / 4.2% / 25年 / 已还48期 / 提前还15万',
      'en-US': '800K / 4.2% / 25y / Paid 48m / Prepay 150K',
      'ja-JP': '80万 / 4.2% / 25年 / 48回済 / 繰上15万',
    },
  },
]

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export default function MortgagePrepaymentCalculator() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<AmountUnit>('wan')
  const [termUnit, setTermUnit] = useState<TermUnit>('years')
  const [amountInput, setAmountInput] = useState<string>('100')
  const [rateInput, setRateInput] = useState<string>('3.5')
  const [termInput, setTermInput] = useState<string>('30')
  const [paidMonthsInput, setPaidMonthsInput] = useState<string>('36')
  const [prepayInput, setPrepayInput] = useState<string>('20')
  const [prepayDateInput, setPrepayDateInput] = useState<string>(() => getCurrentYearMonth())
  const [method, setMethod] = useState<RepaymentMethod>('equal-payment')
  const [strategy, setStrategy] = useState<PrepaymentStrategy>('shorten-term')

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        presetsTitle: 'Quick Presets',
        clear: 'Clear',
        copyResult: 'Copy Result',
        repaymentMethod: 'Repayment Method',
        equalPayment: 'Equal Principal & Interest',
        equalPaymentHint: 'Fixed monthly payment throughout the term',
        equalPrincipal: 'Equal Principal',
        equalPrincipalHint: 'Fixed monthly principal, decreasing payment',
        prepayStrategy: 'Post-Prepayment Adjustment',
        shortenTerm: 'Shorten Term (Keep Payment)',
        shortenTermHint: 'Keep monthly payment level, pay off sooner, save more interest',
        reducePayment: 'Reduce Payment (Keep Term)',
        reducePaymentHint: 'Lower monthly burden, keep original payoff date',
        loanAmount: 'Total Loan Amount',
        unitWan: '×10k',
        unitYuan: 'Exact',
        unitWanShort: '×10k',
        currencyUnit: '',
        annualRate: 'Annual Rate (%)',
        loanTerm: 'Original Loan Term',
        termYears: 'Years',
        termMonths: 'Months',
        paidMonths: 'Months Already Paid',
        prepayAmount: 'Prepayment Amount',
        prepayMonthDate: 'Prepayment Month',
        amountPlaceholderWan: 'e.g. 100 (= 1,000,000)',
        amountPlaceholderYuan: 'e.g. 1000000',
        ratePlaceholder: 'e.g. 3.5',
        termYearsPlaceholder: '1–50 years',
        termMonthsPlaceholder: '1–600 months',
        paidMonthsPlaceholder: '0 to total months - 1',
        prepayPlaceholderWan: 'e.g. 20',
        prepayPlaceholderYuan: 'e.g. 200000',
        emptyHint: 'Enter valid loan parameters and prepayment amount to see savings.',
        interestSaved: 'Total Interest Saved',
        interestSavedSub: (orig: number, saved: number) =>
          orig > 0 ? `${((saved / orig) * 100).toFixed(1)}% of total interest` : '0%',
        termShortenedCard: 'Term Shortened',
        monthlyReducedCard: 'Monthly Payment Reduced',
        paidOffEarlyBadge: 'Paid off in full!',
        newMonthlyPayment: 'New Monthly Payment',
        newNextPayment: 'New Next Payment',
        newLastPayment: 'New Last Payment',
        monthlyDecrease: 'Monthly Decrease',
        maturityDate: 'Payoff / Maturity Date',
        origMaturityLabel: 'Original',
        newMaturityLabel: 'New',
        totalInterestCompare: 'Total Interest Comparison',
        origTotalInterest: 'Original Total Interest',
        newTotalInterest: 'New Total Interest',
        strategyCompareTitle: 'Strategy Comparison',
        strategyShortenLabel: 'Shorten Term saves',
        strategyReduceLabel: 'Reduce Payment saves',
        strategyDiffLabel: (diff: number) =>
          `Shortening term saves ${formatMoney(diff)} more`,
        comparisonTitle: 'Before vs. After Prepayment Comparison',
        colMetric: 'Item',
        colBefore: 'Before Prepayment',
        colAfter: 'After Prepayment',
        colDelta: 'Difference',
        rowRemainingPrincipal: 'Remaining Principal',
        rowTotalMonths: 'Total Term',
        rowRemainingMonths: 'Remaining Months',
        rowNextPayment: 'Next Monthly Payment',
        rowLastPayment: 'Final Month Payment',
        rowPaidInterest: 'Interest Paid So Far',
        rowRemainingInterest: 'Remaining Interest',
        rowTotalInterest: 'Total Interest',
        rowTotalOutlay: 'Total Payment (incl. Prepay)',
        rowMaturityDate: 'Maturity Date',
        monthsUnit: (m: number) => `${m} mos`,
        formatMonths: (m: number) => {
          const y = Math.floor(m / 12)
          const rem = m % 12
          if (y === 0) return `${rem} mo${rem === 1 ? '' : 's'}`
          if (rem === 0) return `${y} yr${y === 1 ? '' : 's'}`
          return `${y} yr${y === 1 ? '' : 's'} ${rem} mo${rem === 1 ? '' : 's'}`
        },
        formatYearMonth: (ym: string) => ym || '-',
        scheduleTitle: 'New Remaining Amortization Schedule (First 12 & Last 12)',
        scheduleTitleAll: 'New Remaining Amortization Schedule',
        colPeriod: 'Month',
        colPayment: 'Payment',
        colPrincipal: 'Principal',
        colInterest: 'Interest',
        colRemaining: 'Remaining Balance',
        omittedRow: (count: number) => `... ${count} middle months omitted ...`,
        disclaimer:
          'For reference only. Actual prepayment rules, minimum amounts, and recalculated payments depend on your lender.',
        errors: {
          invalid_amount: 'Loan amount must be a positive number greater than 0.',
          amount_out_of_range: 'Loan amount exceeds the maximum supported limit (1,000,000,000).',
          invalid_rate: 'Annual interest rate cannot be negative or empty.',
          rate_out_of_range: 'Annual interest rate cannot exceed 100%.',
          invalid_total_months: 'Loan term must be a positive integer.',
          total_months_out_of_range: 'Loan term must be between 1 and 600 months (1–50 years).',
          invalid_paid_months: 'Paid months must be a non-negative integer (≥ 0).',
          paid_months_exceeds_total: (total?: number) =>
            total !== undefined
              ? `Paid months must be less than total term (0–${total - 1} months).`
              : 'Paid months cannot reach or exceed total loan term.',
          invalid_prepay_amount: 'Prepayment amount must be a positive number greater than 0.',
          prepay_exceeds_remaining: (rem?: number) =>
            rem !== undefined
              ? `Prepayment amount exceeds remaining principal (${formatMoney(rem)}).`
              : 'Prepayment amount cannot exceed remaining principal.',
        },
      }
    }

    if (language === 'ja-JP') {
      return {
        presetsTitle: 'よく使うプリセット',
        clear: 'クリア',
        copyResult: '結果をコピー',
        repaymentMethod: '返済方式',
        equalPayment: '元利均等返済',
        equalPaymentHint: '毎月の返済額が一定',
        equalPrincipal: '元金均等返済',
        equalPrincipalHint: '毎月元金が均等で、返済額は漸減',
        prepayStrategy: '繰上返済後の調整方式',
        shortenTerm: '期間短縮型（毎月返済額維持）',
        shortenTermHint: '毎月返済額を変えず期間を短縮し、利息軽減効果が高い',
        reducePayment: '返済額軽減型（期間維持）',
        reducePaymentHint: '完済時期はそのままに毎月の返済負担を軽減',
        loanAmount: '借入総額',
        unitWan: '万単位',
        unitYuan: '円/元',
        unitWanShort: '万',
        currencyUnit: '元',
        annualRate: '年利率（%）',
        loanTerm: '当初返済期間',
        termYears: '年',
        termMonths: '回(月)',
        paidMonths: '返済済み回数（月）',
        prepayAmount: '繰上返済額',
        prepayMonthDate: '繰上返済予定年月',
        amountPlaceholderWan: '例: 100（100万）',
        amountPlaceholderYuan: '例: 1000000',
        ratePlaceholder: '例: 3.5',
        termYearsPlaceholder: '1〜50 年',
        termMonthsPlaceholder: '1〜600 回',
        paidMonthsPlaceholder: '0 〜 総回数 - 1',
        prepayPlaceholderWan: '例: 20',
        prepayPlaceholderYuan: '例: 200000',
        emptyHint: '有効な借入条件と繰上返済額を入力すると試算結果が表示されます。',
        interestSaved: '軽減される総利息',
        interestSavedSub: (orig: number, saved: number) =>
          orig > 0 ? `元の総利息の ${((saved / orig) * 100).toFixed(1)}% 削減` : '0%',
        termShortenedCard: '短縮される期間',
        monthlyReducedCard: '毎月の返済軽減額',
        paidOffEarlyBadge: '一括完済となります',
        newMonthlyPayment: '繰上後の毎月返済額',
        newNextPayment: '繰上後・次回返済額',
        newLastPayment: '最終回返済額',
        monthlyDecrease: '毎月の減少額',
        maturityDate: '完済予定時期',
        origMaturityLabel: '繰上前',
        newMaturityLabel: '繰上後',
        totalInterestCompare: '総利息の比較',
        origTotalInterest: '元の総利息',
        newTotalInterest: '繰上後の総利息',
        strategyCompareTitle: '調整方式の比較',
        strategyShortenLabel: '期間短縮型の軽減利息',
        strategyReduceLabel: '返済額軽減型の軽減利息',
        strategyDiffLabel: (diff: number) =>
          `期間短縮型の方が利息を ${formatMoney(diff)} 多く節約`,
        comparisonTitle: '繰上返済 前後の比較表',
        colMetric: '比較項目',
        colBefore: '繰上返済前（元プラン）',
        colAfter: '繰上返済後（新プラン）',
        colDelta: '変化・差額',
        rowRemainingPrincipal: '残元金',
        rowTotalMonths: '総返済回数',
        rowRemainingMonths: '残り回数',
        rowNextPayment: '次回毎月返済額',
        rowLastPayment: '最終回返済額',
        rowPaidInterest: '既払利息',
        rowRemainingInterest: '残り利息',
        rowTotalInterest: '累計総利息',
        rowTotalOutlay: '総返済額（繰上額含む）',
        rowMaturityDate: '完済予定年月',
        monthsUnit: (m: number) => `${m} 回`,
        formatMonths: (m: number) => {
          const y = Math.floor(m / 12)
          const rem = m % 12
          if (y === 0) return `${rem}ヶ月`
          if (rem === 0) return `${y}年`
          return `${y}年${rem}ヶ月`
        },
        formatYearMonth: (ym: string) => {
          const m = /^(\d{4})-(\d{2})$/.exec(ym)
          return m ? `${m[1]}年${m[2]}月` : '-'
        },
        scheduleTitle: '繰上後の返済明細（最初の12回・最後の12回）',
        scheduleTitleAll: '繰上後の返済明細（残り全期間）',
        colPeriod: '回数',
        colPayment: '返済額',
        colPrincipal: '元金',
        colInterest: '利息',
        colRemaining: '残元金',
        omittedRow: (count: number) => `… 中間 ${count} 回を省略 …`,
        disclaimer:
          '試算結果は参考値です。実際の繰上返済条件・手数料・再計算後の返済額は金融機関の規定に従います。',
        errors: {
          invalid_amount: '借入総額は 0 より大きい数値を入力してください。',
          amount_out_of_range: '借入総額が上限（10億）を超えています。',
          invalid_rate: '年利率は 0 以上の数値を入力してください。',
          rate_out_of_range: '年利率は 100% 以下で入力してください。',
          invalid_total_months: '返済期間は正の整数で入力してください。',
          total_months_out_of_range: '返済期間は 1〜600 回（1〜50年）の範囲で入力してください。',
          invalid_paid_months: '返済済み回数は 0 以上の整数で入力してください。',
          paid_months_exceeds_total: (total?: number) =>
            total !== undefined
              ? `返済済み回数は総返済回数未満（0〜${total - 1} 回）にしてください。`
              : '返済済み回数が総返済回数以上になっています。',
          invalid_prepay_amount: '繰上返済額は 0 より大きい数値を入力してください。',
          prepay_exceeds_remaining: (rem?: number) =>
            rem !== undefined
              ? `繰上返済額が現在の残元金（${formatMoney(rem)} 元）を超えています。`
              : '繰上返済額が残元金を超えています。',
        },
      }
    }

    return {
      presetsTitle: '常用场景一键填入',
      clear: '清空',
      copyResult: '复制结果',
      repaymentMethod: '原贷款还款方式',
      equalPayment: '等额本息',
      equalPaymentHint: '每月月供固定，前期利息占比较高',
      equalPrincipal: '等额本金',
      equalPrincipalHint: '每月偿还固定本金，月供逐月递减',
      prepayStrategy: '提前还款后处理方式',
      shortenTerm: '缩短期限（月供不变）',
      shortenTermHint: '保持月供基本不变、缩短还款年限，省息最多',
      reducePayment: '减少月供（期限不变）',
      reducePaymentHint: '总期限不变、大幅降低每月月供压力',
      loanAmount: '贷款总额',
      unitWan: '万元',
      unitYuan: '元',
      unitWanShort: '万元',
      currencyUnit: '元',
      annualRate: '年利率（%）',
      loanTerm: '贷款总期限',
      termYears: '年',
      termMonths: '期(月)',
      paidMonths: '已还期数（期）',
      prepayAmount: '提前还款金额',
      prepayMonthDate: '提前还款年月',
      amountPlaceholderWan: '例如 100（即 100 万元）',
      amountPlaceholderYuan: '例如 1000000',
      ratePlaceholder: '例如 3.5',
      termYearsPlaceholder: '1 - 50 年',
      termMonthsPlaceholder: '1 - 600 期',
      paidMonthsPlaceholder: '0 至 总期数 - 1',
      prepayPlaceholderWan: '例如 20（即 20 万元）',
      prepayPlaceholderYuan: '例如 200000',
      emptyHint: '请输入有效的贷款信息、已还期数与提前还款金额以查看对比结果。',
      interestSaved: '节省利息',
      interestSavedSub: (orig: number, saved: number) =>
        orig > 0 ? `占原总利息 ${((saved / orig) * 100).toFixed(1)}%` : '0%',
      termShortenedCard: '缩短期数',
      monthlyReducedCard: '每月减少月供',
      paidOffEarlyBadge: '已一次性全部结清',
      newMonthlyPayment: '新的月供',
      newNextPayment: '调整后首期月供',
      newLastPayment: '调整后末期月供',
      monthlyDecrease: '每月递减',
      maturityDate: '到期日期',
      origMaturityLabel: '原到期',
      newMaturityLabel: '新到期',
      totalInterestCompare: '总利息前后对比',
      origTotalInterest: '原总利息',
      newTotalInterest: '提前还款后总利息',
      strategyCompareTitle: '两种处理方式省息对比',
      strategyShortenLabel: '缩短期限可省',
      strategyReduceLabel: '减少月供可省',
      strategyDiffLabel: (diff: number) =>
        `缩短期限比减少月供多省息 ${formatMoney(diff)} 元`,
      comparisonTitle: '提前还款前后对比表',
      colMetric: '对比项目',
      colBefore: '提前还款前（原方案）',
      colAfter: '提前还款后（新方案）',
      colDelta: '变化 / 差额',
      rowRemainingPrincipal: '剩余本金',
      rowTotalMonths: '贷款总期数',
      rowRemainingMonths: '剩余还款期数',
      rowNextPayment: '下期月供',
      rowLastPayment: '末期月供',
      rowPaidInterest: '已还利息',
      rowRemainingInterest: '剩余利息',
      rowTotalInterest: '累计总利息',
      rowTotalOutlay: '累计总还款（含提前还）',
      rowMaturityDate: '预计到期日期',
      monthsUnit: (m: number) => `${m} 期`,
      formatMonths: (m: number) => {
        const y = Math.floor(m / 12)
        const rem = m % 12
        if (y === 0) return `${rem} 个月`
        if (rem === 0) return `${y} 年`
        return `${y} 年 ${rem} 个月`
      },
      formatYearMonth: (ym: string) => {
        const m = /^(\d{4})-(\d{2})$/.exec(ym)
        return m ? `${m[1]}年${m[2]}月` : '-'
      },
      scheduleTitle: '提前还款后剩余还款明细（前 12 期与后 12 期）',
      scheduleTitleAll: '提前还款后剩余还款明细（全部剩余期数）',
      colPeriod: '期数',
      colPayment: '当期月供',
      colPrincipal: '偿还本金',
      colInterest: '偿还利息',
      colRemaining: '剩余本金',
      omittedRow: (count: number) => `…… 中间省略 ${count} 期 ……`,
      disclaimer:
        '以上试算仅供参考，实际提前还款最低额度、违约金及重算月供以贷款银行实际合同与批复为准。',
      errors: {
        invalid_amount: '贷款总额必须为大于 0 的数字。',
        amount_out_of_range: '贷款总额超出支持上限（最大 10 亿元 / 100,000 万元）。',
        invalid_rate: '年利率不能为负数或空值。',
        rate_out_of_range: '年利率不能超过 100%。',
        invalid_total_months: '贷款总期限必须为大于 0 的整数。',
        total_months_out_of_range: '贷款总期限需在 1 至 50 年（1 至 600 期）之间。',
        invalid_paid_months: '已还期数必须为大于等于 0 的整数（不能为负数或小数）。',
        paid_months_exceeds_total: (total?: number) =>
          total !== undefined
            ? `已还期数不能达到或超过总期数，请输入 0 至 ${total - 1} 之间的整数。`
            : '已还期数不能达到或超过贷款总期数。',
        invalid_prepay_amount: '提前还款金额必须为大于 0 的数字。',
        prepay_exceeds_remaining: (rem?: number) =>
          rem !== undefined
            ? `提前还款金额不能大于当前剩余本金（${formatMoney(rem)} 元）。`
            : '提前还款金额不能大于当前剩余本金。',
      },
    }
  }, [language])

  const unitMultiplier = unit === 'wan' ? 10000 : 1

  const parsedPrincipalYuan = useMemo(() => {
    const trimmed = amountInput.trim()
    if (!trimmed) return Number.NaN
    const num = Number(trimmed)
    return Number.isFinite(num) ? num * unitMultiplier : Number.NaN
  }, [amountInput, unitMultiplier])

  const parsedRate = useMemo(() => {
    const trimmed = rateInput.trim()
    if (!trimmed) return Number.NaN
    return Number(trimmed)
  }, [rateInput])

  const parsedTotalMonths = useMemo(() => {
    const trimmed = termInput.trim()
    if (!trimmed) return Number.NaN
    const num = Number(trimmed)
    if (!Number.isFinite(num)) return Number.NaN
    return termUnit === 'years' ? num * 12 : num
  }, [termInput, termUnit])

  const parsedPaidMonths = useMemo(() => {
    const trimmed = paidMonthsInput.trim()
    if (!trimmed) return Number.NaN
    return Number(trimmed)
  }, [paidMonthsInput])

  const parsedPrepayYuan = useMemo(() => {
    const trimmed = prepayInput.trim()
    if (!trimmed) return Number.NaN
    const num = Number(trimmed)
    return Number.isFinite(num) ? num * unitMultiplier : Number.NaN
  }, [prepayInput, unitMultiplier])

  const calcResult = useMemo(
    () =>
      calculateMortgagePrepayment({
        principalYuan: parsedPrincipalYuan,
        annualRatePercent: parsedRate,
        totalMonths: parsedTotalMonths,
        paidMonths: parsedPaidMonths,
        prepayAmountYuan: parsedPrepayYuan,
        method,
        strategy,
        prepayYearMonth: prepayDateInput,
      }),
    [
      parsedPrincipalYuan,
      parsedRate,
      parsedTotalMonths,
      parsedPaidMonths,
      parsedPrepayYuan,
      method,
      strategy,
      prepayDateInput,
    ]
  )

  const handleUnitChange = (nextUnit: AmountUnit) => {
    if (nextUnit === unit) return
    const convertValue = (raw: string) => {
      const trimmed = raw.trim()
      if (!trimmed) return ''
      const num = Number(trimmed)
      if (!Number.isFinite(num)) return raw
      const converted = nextUnit === 'yuan' ? num * 10000 : num / 10000
      return String(Number(converted.toFixed(6)))
    }
    setAmountInput(prev => convertValue(prev))
    setPrepayInput(prev => convertValue(prev))
    setUnit(nextUnit)
  }

  const handleTermUnitChange = (nextTermUnit: TermUnit) => {
    if (nextTermUnit === termUnit) return
    const trimmed = termInput.trim()
    if (trimmed) {
      const num = Number(trimmed)
      if (Number.isFinite(num)) {
        const converted = nextTermUnit === 'months' ? num * 12 : num / 12
        setTermInput(String(Number(converted.toFixed(4))))
      }
    }
    setTermUnit(nextTermUnit)
  }

  const applyPreset = (preset: PrepaymentPreset) => {
    setAmountInput(
      unit === 'wan' ? preset.amountWan : String(Number(preset.amountWan) * 10000)
    )
    setRateInput(preset.rate)
    setTermInput(
      termUnit === 'years' ? preset.years : String(Number(preset.years) * 12)
    )
    setPaidMonthsInput(preset.paidMonths)
    setPrepayInput(
      unit === 'wan' ? preset.prepayWan : String(Number(preset.prepayWan) * 10000)
    )
  }

  const handleClear = () => {
    setAmountInput('')
    setRateInput('')
    setTermInput('')
    setPaidMonthsInput('')
    setPrepayInput('')
  }

  const copySummaryText = useMemo(() => {
    if (!calcResult.ok) return ''
    const d = calcResult.data
    const a = d.active
    const u = ui.currencyUnit ? ` ${ui.currencyUnit}` : ''
    const methodLabel = d.method === 'equal-payment' ? ui.equalPayment : ui.equalPrincipal
    const strategyLabel =
      d.strategy === 'shorten-term' ? ui.shortenTerm : ui.reducePayment

    const lines = [
      `${ui.repaymentMethod}: ${methodLabel}`,
      `${ui.prepayStrategy}: ${strategyLabel}`,
      `${ui.loanAmount}: ${formatMoney(d.principalYuan)}${u}`,
      `${ui.annualRate}: ${d.annualRatePercent}%`,
      `${ui.loanTerm}: ${ui.monthsUnit(d.totalMonths)}`,
      `${ui.paidMonths}: ${ui.monthsUnit(d.paidMonths)}`,
      `${ui.prepayAmount}: ${formatMoney(d.prepayAmountYuan)}${u}`,
      '---',
      `${ui.origTotalInterest}: ${formatMoney(d.originalTotalInterest)}${u}`,
      `${ui.newTotalInterest}: ${formatMoney(a.newTotalInterest)}${u}`,
      `${ui.interestSaved}: ${formatMoney(a.interestSaved)}${u}`,
      `${ui.termShortenedCard}: ${ui.formatMonths(a.monthsShortened)} (-${a.monthsShortened})`,
      `${ui.monthlyReducedCard}: ${formatMoney(a.monthlyPaymentReduced)}${u}`,
      `${ui.newMonthlyPayment}: ${formatMoney(a.newNextMonthPayment)}${u}`,
      `${ui.maturityDate}: ${ui.formatYearMonth(d.originalMaturityYearMonth)} -> ${ui.formatYearMonth(a.newMaturityYearMonth)}`,
      ui.disclaimer,
    ]
    return lines.join('\n')
  }, [calcResult, ui])

  const hasAnyInput = Boolean(
    amountInput.trim() ||
      rateInput.trim() ||
      termInput.trim() ||
      paidMonthsInput.trim() ||
      prepayInput.trim()
  )

  const renderScheduleRow = (row: ScheduleRow) => (
    <tr
      key={row.month}
      className="border-t border-gray-100 dark:border-gray-800 hover:bg-gray-50/80 dark:hover:bg-gray-800/40 transition-colors"
    >
      <td className="px-3 py-2 font-mono text-xs text-gray-600 dark:text-gray-400 whitespace-nowrap">
        #{row.month}
      </td>
      <td className="px-3 py-2 font-mono text-xs text-right font-medium text-gray-900 dark:text-gray-100 whitespace-nowrap">
        {formatMoney(row.payment)}
      </td>
      <td className="px-3 py-2 font-mono text-xs text-right text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
        {formatMoney(row.principal)}
      </td>
      <td className="px-3 py-2 font-mono text-xs text-right text-amber-700 dark:text-amber-400 whitespace-nowrap">
        {formatMoney(row.interest)}
      </td>
      <td className="px-3 py-2 font-mono text-xs text-right text-gray-700 dark:text-gray-300 whitespace-nowrap">
        {formatMoney(row.remainingPrincipal)}
      </td>
    </tr>
  )

  const scheduleRows = useMemo(() => {
    if (!calcResult.ok) return { first12: [], last12: [], omittedCount: 0 }
    const s = calcResult.data.active.remainingSchedule
    const first12 = s.slice(0, Math.min(12, s.length))
    const last12 = s.length > 24 ? s.slice(s.length - 12) : s.slice(first12.length)
    const omittedCount = Math.max(0, s.length - first12.length - last12.length)
    return { first12, last12, omittedCount }
  }, [calcResult])

  const errorMessage = (
    err: MortgagePrepaymentErrorCode,
    totalMonths?: number,
    remaining?: number
  ): string => {
    if (err === 'paid_months_exceeds_total') {
      return ui.errors.paid_months_exceeds_total(totalMonths)
    }
    if (err === 'prepay_exceeds_remaining') {
      return ui.errors.prepay_exceeds_remaining(remaining)
    }
    return ui.errors[err]
  }

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Quick Presets */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-800 dark:text-gray-200">
              <Sparkles className="w-4 h-4 text-orange-500" />
              {ui.presetsTitle}
            </span>
            <div className="flex items-center gap-2">
              {copySummaryText && (
                <CopyButton text={copySummaryText} label={ui.copyResult} />
              )}
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {ui.clear}
              </button>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map(preset => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 text-gray-700 dark:text-gray-200 hover:border-orange-400 hover:text-orange-600 dark:hover:border-orange-500 dark:hover:text-orange-400 transition-colors"
              >
                {preset.label[language]}
              </button>
            ))}
          </div>
        </div>

        {/* Input Card */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-6 space-y-5">
          {/* Repayment Method & Strategy Switches */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {ui.repaymentMethod}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setMethod('equal-payment')}
                  className={`text-left p-3 rounded-xl border transition-all ${
                    method === 'equal-payment'
                      ? 'border-orange-500 bg-orange-50/70 dark:bg-orange-950/30 ring-1 ring-orange-500/30'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
                >
                  <div className="font-semibold text-sm text-gray-900 dark:text-gray-100">
                    {ui.equalPayment}
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.equalPaymentHint}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setMethod('equal-principal')}
                  className={`text-left p-3 rounded-xl border transition-all ${
                    method === 'equal-principal'
                      ? 'border-orange-500 bg-orange-50/70 dark:bg-orange-950/30 ring-1 ring-orange-500/30'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
                >
                  <div className="font-semibold text-sm text-gray-900 dark:text-gray-100">
                    {ui.equalPrincipal}
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.equalPrincipalHint}
                  </div>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {ui.prepayStrategy}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setStrategy('shorten-term')}
                  className={`text-left p-3 rounded-xl border transition-all ${
                    strategy === 'shorten-term'
                      ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30 ring-1 ring-emerald-500/30'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
                >
                  <div className="font-semibold text-sm text-gray-900 dark:text-gray-100">
                    {ui.shortenTerm}
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.shortenTermHint}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setStrategy('reduce-payment')}
                  className={`text-left p-3 rounded-xl border transition-all ${
                    strategy === 'reduce-payment'
                      ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30 ring-1 ring-emerald-500/30'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
                >
                  <div className="font-semibold text-sm text-gray-900 dark:text-gray-100">
                    {ui.reducePayment}
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.reducePaymentHint}
                  </div>
                </button>
              </div>
            </div>
          </div>

          {/* Numeric Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Loan Amount */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  {ui.loanAmount}
                </label>
                <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden text-xs">
                  <button
                    type="button"
                    onClick={() => handleUnitChange('wan')}
                    className={`px-2 py-0.5 font-medium transition-colors ${
                      unit === 'wan'
                        ? 'bg-orange-500 text-white'
                        : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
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
                        : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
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

            {/* Annual Interest Rate */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.annualRate}
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                max="100"
                value={rateInput}
                onChange={e => setRateInput(e.target.value)}
                placeholder={ui.ratePlaceholder}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
              />
            </div>

            {/* Total Loan Term */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  {ui.loanTerm}
                </label>
                <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden text-xs">
                  <button
                    type="button"
                    onClick={() => handleTermUnitChange('years')}
                    className={`px-2 py-0.5 font-medium transition-colors ${
                      termUnit === 'years'
                        ? 'bg-orange-500 text-white'
                        : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                    }`}
                  >
                    {ui.termYears}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTermUnitChange('months')}
                    className={`px-2 py-0.5 font-medium transition-colors ${
                      termUnit === 'months'
                        ? 'bg-orange-500 text-white'
                        : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                    }`}
                  >
                    {ui.termMonths}
                  </button>
                </div>
              </div>
              <input
                type="number"
                inputMode="numeric"
                step="1"
                min="1"
                max={termUnit === 'years' ? '50' : '600'}
                value={termInput}
                onChange={e => setTermInput(e.target.value)}
                placeholder={
                  termUnit === 'years'
                    ? ui.termYearsPlaceholder
                    : ui.termMonthsPlaceholder
                }
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
              />
            </div>

            {/* Paid Months */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.paidMonths}
              </label>
              <input
                type="number"
                inputMode="numeric"
                step="1"
                min="0"
                value={paidMonthsInput}
                onChange={e => setPaidMonthsInput(e.target.value)}
                placeholder={ui.paidMonthsPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
              />
            </div>

            {/* Prepayment Amount */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.prepayAmount} ({unit === 'wan' ? ui.unitWan : ui.unitYuan})
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                value={prepayInput}
                onChange={e => setPrepayInput(e.target.value)}
                placeholder={
                  unit === 'wan' ? ui.prepayPlaceholderWan : ui.prepayPlaceholderYuan
                }
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
              />
            </div>

            {/* Prepayment Year-Month */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.prepayMonthDate}
              </label>
              <input
                type="month"
                value={prepayDateInput}
                onChange={e => setPrepayDateInput(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
              />
            </div>
          </div>

          {/* Validation Errors */}
          {'errors' in calcResult && hasAnyInput && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3.5 text-sm text-red-700 dark:text-red-300 space-y-1.5"
            >
              {calcResult.errors.map(err => (
                <div key={err} className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>
                    {errorMessage(
                      err,
                      calcResult.totalMonths,
                      calcResult.remainingPrincipalBeforePrepay
                    )}
                  </span>
                </div>
              ))}
            </div>
          )}

          {!calcResult.ok && !hasAnyInput && (
            <div className="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-2">
              <Calculator className="w-4 h-4" />
              <span>{ui.emptyHint}</span>
            </div>
          )}
        </div>

        {/* Results */}
        {calcResult.ok && (
          <>
            {/* Key Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Interest Saved */}
              <div className="bg-gradient-to-br from-emerald-50 to-teal-50/70 dark:from-emerald-950/40 dark:to-gray-900 border border-emerald-200/80 dark:border-emerald-900/60 rounded-xl p-5">
                <div className="text-xs font-medium text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                  <TrendingDown className="w-3.5 h-3.5" />
                  {ui.interestSaved}
                </div>
                <div className="mt-2 text-2xl font-bold font-mono text-emerald-700 dark:text-emerald-300 tracking-tight">
                  {formatMoney(calcResult.data.active.interestSaved)}
                  {ui.currencyUnit && (
                    <span className="text-xs font-normal text-emerald-600/80 dark:text-emerald-400/80 ml-1">
                      {ui.currencyUnit}
                    </span>
                  )}
                </div>
                <div className="mt-1.5 text-xs text-emerald-700/80 dark:text-emerald-400/80">
                  {ui.interestSavedSub(
                    calcResult.data.originalTotalInterest,
                    calcResult.data.active.interestSaved
                  )}
                </div>
              </div>

              {/* Shortened Term or Reduced Monthly Payment */}
              {strategy === 'shorten-term' ? (
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50/70 dark:from-blue-950/40 dark:to-gray-900 border border-blue-200/80 dark:border-blue-900/60 rounded-xl p-5">
                  <div className="text-xs font-medium text-blue-700 dark:text-blue-300">
                    {ui.termShortenedCard}
                  </div>
                  <div className="mt-2 text-2xl font-bold text-blue-700 dark:text-blue-300 tracking-tight">
                    {ui.formatMonths(calcResult.data.active.monthsShortened)}
                  </div>
                  <div className="mt-1.5 text-xs text-blue-600/80 dark:text-blue-400/80 font-mono">
                    {calcResult.data.active.paidOffEarly
                      ? ui.paidOffEarlyBadge
                      : `-${calcResult.data.active.monthsShortened} (${ui.monthsUnit(
                          calcResult.data.active.newTotalMonths
                        )})`}
                  </div>
                </div>
              ) : (
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50/70 dark:from-blue-950/40 dark:to-gray-900 border border-blue-200/80 dark:border-blue-900/60 rounded-xl p-5">
                  <div className="text-xs font-medium text-blue-700 dark:text-blue-300">
                    {ui.monthlyReducedCard}
                  </div>
                  <div className="mt-2 text-2xl font-bold font-mono text-blue-700 dark:text-blue-300 tracking-tight">
                    {formatMoney(calcResult.data.active.monthlyPaymentReduced)}
                    {ui.currencyUnit && (
                      <span className="text-xs font-normal text-blue-600/80 dark:text-blue-400/80 ml-1">
                        {ui.currencyUnit}
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 text-xs text-blue-600/80 dark:text-blue-400/80 font-mono">
                    {calcResult.data.active.paidOffEarly
                      ? ui.paidOffEarlyBadge
                      : calcResult.data.originalNextMonthPayment > 0
                        ? `-${(
                            (calcResult.data.active.monthlyPaymentReduced /
                              calcResult.data.originalNextMonthPayment) *
                            100
                          ).toFixed(1)}%`
                        : '0%'}
                  </div>
                </div>
              )}

              {/* New Monthly Payment */}
              <div className="bg-gradient-to-br from-orange-50 to-amber-50/70 dark:from-orange-950/40 dark:to-gray-900 border border-orange-200/80 dark:border-orange-900/60 rounded-xl p-5">
                <div className="text-xs font-medium text-orange-700 dark:text-orange-300">
                  {calcResult.data.method === 'equal-payment'
                    ? ui.newMonthlyPayment
                    : ui.newNextPayment}
                </div>
                <div className="mt-2 text-2xl font-bold font-mono text-gray-900 dark:text-gray-50 tracking-tight">
                  {formatMoney(calcResult.data.active.newNextMonthPayment)}
                  {ui.currencyUnit && (
                    <span className="text-xs font-normal text-gray-500 dark:text-gray-400 ml-1">
                      {ui.currencyUnit}
                    </span>
                  )}
                </div>
                <div className="mt-1.5 text-xs text-gray-500 dark:text-gray-400 font-mono">
                  {calcResult.data.method === 'equal-principal' &&
                  !calcResult.data.active.paidOffEarly
                    ? `${ui.newLastPayment}: ${formatMoney(
                        calcResult.data.active.newLastMonthPayment
                      )} / -${formatMoney(calcResult.data.active.newMonthlyDecrease)}`
                    : `${ui.rowRemainingMonths}: ${ui.monthsUnit(
                        calcResult.data.active.newRemainingMonths
                      )}`}
                </div>
              </div>

              {/* Maturity Date */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  {ui.maturityDate}
                </div>
                <div className="mt-2 text-xl font-bold font-mono text-gray-900 dark:text-gray-100 tracking-tight">
                  {ui.formatYearMonth(calcResult.data.active.newMaturityYearMonth)}
                </div>
                <div className="mt-1.5 text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1.5 font-mono">
                  <span>
                    {ui.origMaturityLabel}:{' '}
                    {ui.formatYearMonth(calcResult.data.originalMaturityYearMonth)}
                  </span>
                </div>
              </div>
            </div>

            {/* Total Interest Summary & Visual Bar + Strategy Comparison */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-gray-800 dark:text-gray-200">
                    {ui.totalInterestCompare}
                  </span>
                  <div className="flex flex-wrap items-center gap-4 font-mono">
                    <span className="text-gray-600 dark:text-gray-300">
                      {ui.origTotalInterest}:{' '}
                      <strong className="text-gray-900 dark:text-gray-100">
                        {formatMoney(calcResult.data.originalTotalInterest)}
                      </strong>
                    </span>
                    <span className="text-amber-700 dark:text-amber-400">
                      {ui.newTotalInterest}:{' '}
                      <strong>
                        {formatMoney(calcResult.data.active.newTotalInterest)}
                      </strong>
                    </span>
                  </div>
                </div>

                {calcResult.data.originalTotalInterest > 0 ? (
                  <>
                    <div className="w-full h-3.5 rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800 flex">
                      <div
                        className="bg-amber-500 h-full transition-all"
                        style={{
                          width: `${
                            (calcResult.data.active.newTotalInterest /
                              calcResult.data.originalTotalInterest) *
                            100
                          }%`,
                        }}
                      />
                      <div
                        className="bg-emerald-500 h-full transition-all"
                        style={{
                          width: `${
                            (calcResult.data.active.interestSaved /
                              calcResult.data.originalTotalInterest) *
                            100
                          }%`,
                        }}
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between text-xs text-gray-500 dark:text-gray-400 font-mono">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                        {ui.newTotalInterest} (
                        {(
                          (calcResult.data.active.newTotalInterest /
                            calcResult.data.originalTotalInterest) *
                          100
                        ).toFixed(1)}
                        %)
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                        {ui.interestSaved} (
                        {(
                          (calcResult.data.active.interestSaved /
                            calcResult.data.originalTotalInterest) *
                          100
                        ).toFixed(1)}
                        %)
                      </span>
                    </div>
                  </>
                ) : null}
              </div>

              {/* Quick Strategy Comparison */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-5 flex flex-col justify-between space-y-2.5">
                <div className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                  {ui.strategyCompareTitle}
                </div>
                <div className="space-y-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setStrategy('shorten-term')}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg border transition-colors ${
                      strategy === 'shorten-term'
                        ? 'border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 font-medium'
                        : 'border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/50'
                    }`}
                  >
                    <span>{ui.strategyShortenLabel}</span>
                    <span className="font-mono">
                      {formatMoney(calcResult.data.shortenTerm.interestSaved)}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStrategy('reduce-payment')}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg border transition-colors ${
                      strategy === 'reduce-payment'
                        ? 'border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 font-medium'
                        : 'border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/50'
                    }`}
                  >
                    <span>{ui.strategyReduceLabel}</span>
                    <span className="font-mono">
                      {formatMoney(calcResult.data.reducePayment.interestSaved)}
                    </span>
                  </button>
                </div>
                {calcResult.data.shortenTerm.interestSaved >
                  calcResult.data.reducePayment.interestSaved + 0.01 && (
                  <div className="text-xs text-emerald-600 dark:text-emerald-400">
                    {ui.strategyDiffLabel(
                      calcResult.data.shortenTerm.interestSaved -
                        calcResult.data.reducePayment.interestSaved
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Before vs After Comparison Table */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden">
              <div className="px-4 sm:px-5 py-3.5 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  {ui.comparisonTitle}
                </h2>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {method === 'equal-payment' ? ui.equalPayment : ui.equalPrincipal} ·{' '}
                  {strategy === 'shorten-term' ? ui.shortenTerm : ui.reducePayment}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-gray-800/60 text-xs font-medium text-gray-500 dark:text-gray-400">
                      <th className="px-4 py-2.5 whitespace-nowrap">{ui.colMetric}</th>
                      <th className="px-4 py-2.5 text-right whitespace-nowrap">{ui.colBefore}</th>
                      <th className="px-4 py-2.5 text-right whitespace-nowrap">{ui.colAfter}</th>
                      <th className="px-4 py-2.5 text-right whitespace-nowrap">{ui.colDelta}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    <tr>
                      <td className="px-4 py-2.5 text-gray-600 dark:text-gray-400 whitespace-nowrap">
                        {ui.rowRemainingPrincipal}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-gray-900 dark:text-gray-100 whitespace-nowrap">
                        {formatMoney(calcResult.data.remainingPrincipalBeforePrepay)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-medium text-gray-900 dark:text-gray-100 whitespace-nowrap">
                        {formatMoney(calcResult.data.remainingPrincipalAfterPrepay)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                        -{formatMoney(calcResult.data.prepayAmountYuan)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 text-gray-600 dark:text-gray-400 whitespace-nowrap">
                        {ui.rowTotalMonths}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-gray-900 dark:text-gray-100 whitespace-nowrap">
                        {ui.monthsUnit(calcResult.data.totalMonths)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-medium text-gray-900 dark:text-gray-100 whitespace-nowrap">
                        {ui.monthsUnit(calcResult.data.active.newTotalMonths)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-blue-700 dark:text-blue-400 whitespace-nowrap">
                        {calcResult.data.active.monthsShortened > 0
                          ? `-${ui.monthsUnit(calcResult.data.active.monthsShortened)}`
                          : '0'}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 text-gray-600 dark:text-gray-400 whitespace-nowrap">
                        {ui.rowRemainingMonths}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-gray-900 dark:text-gray-100 whitespace-nowrap">
                        {ui.monthsUnit(calcResult.data.originalRemainingMonths)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-medium text-gray-900 dark:text-gray-100 whitespace-nowrap">
                        {ui.monthsUnit(calcResult.data.active.newRemainingMonths)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-blue-700 dark:text-blue-400 whitespace-nowrap">
                        {calcResult.data.active.monthsShortened > 0
                          ? `-${ui.monthsUnit(calcResult.data.active.monthsShortened)}`
                          : '0'}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 text-gray-600 dark:text-gray-400 whitespace-nowrap">
                        {ui.rowNextPayment}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-gray-900 dark:text-gray-100 whitespace-nowrap">
                        {formatMoney(calcResult.data.originalNextMonthPayment)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-medium text-gray-900 dark:text-gray-100 whitespace-nowrap">
                        {formatMoney(calcResult.data.active.newNextMonthPayment)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                        {calcResult.data.active.monthlyPaymentReduced > 0.005
                          ? `-${formatMoney(calcResult.data.active.monthlyPaymentReduced)}`
                          : '0.00'}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 text-gray-600 dark:text-gray-400 whitespace-nowrap">
                        {ui.rowLastPayment}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-gray-900 dark:text-gray-100 whitespace-nowrap">
                        {formatMoney(calcResult.data.originalLastMonthPayment)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-medium text-gray-900 dark:text-gray-100 whitespace-nowrap">
                        {formatMoney(calcResult.data.active.newLastMonthPayment)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-gray-500 dark:text-gray-400 whitespace-nowrap">
                        {formatMoney(
                          calcResult.data.active.newLastMonthPayment -
                            calcResult.data.originalLastMonthPayment
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 text-gray-600 dark:text-gray-400 whitespace-nowrap">
                        {ui.rowPaidInterest}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-gray-900 dark:text-gray-100 whitespace-nowrap">
                        {formatMoney(calcResult.data.paidInterestSoFar)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-gray-900 dark:text-gray-100 whitespace-nowrap">
                        {formatMoney(calcResult.data.paidInterestSoFar)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-gray-400 whitespace-nowrap">
                        0.00
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 text-gray-600 dark:text-gray-400 whitespace-nowrap">
                        {ui.rowRemainingInterest}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-gray-900 dark:text-gray-100 whitespace-nowrap">
                        {formatMoney(calcResult.data.originalRemainingInterest)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap">
                        {formatMoney(calcResult.data.active.newRemainingInterest)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                        -{formatMoney(calcResult.data.active.interestSaved)}
                      </td>
                    </tr>
                    <tr className="bg-emerald-50/40 dark:bg-emerald-950/20">
                      <td className="px-4 py-2.5 font-medium text-gray-800 dark:text-gray-200 whitespace-nowrap">
                        {ui.rowTotalInterest}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-gray-900 dark:text-gray-100 whitespace-nowrap">
                        {formatMoney(calcResult.data.originalTotalInterest)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-semibold text-amber-700 dark:text-amber-400 whitespace-nowrap">
                        {formatMoney(calcResult.data.active.newTotalInterest)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                        -{formatMoney(calcResult.data.active.interestSaved)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 text-gray-600 dark:text-gray-400 whitespace-nowrap">
                        {ui.rowTotalOutlay}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-gray-900 dark:text-gray-100 whitespace-nowrap">
                        {formatMoney(calcResult.data.originalTotalPayment)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-medium text-gray-900 dark:text-gray-100 whitespace-nowrap">
                        {formatMoney(calcResult.data.active.newTotalPaymentWithPrepay)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                        -{formatMoney(calcResult.data.active.interestSaved)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 text-gray-600 dark:text-gray-400 whitespace-nowrap">
                        {ui.rowMaturityDate}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-gray-900 dark:text-gray-100 whitespace-nowrap">
                        {ui.formatYearMonth(calcResult.data.originalMaturityYearMonth)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-medium text-gray-900 dark:text-gray-100 whitespace-nowrap">
                        {ui.formatYearMonth(calcResult.data.active.newMaturityYearMonth)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-blue-700 dark:text-blue-400 whitespace-nowrap">
                        {calcResult.data.active.monthsShortened > 0 ? (
                          <span className="inline-flex items-center gap-1">
                            <ArrowRight className="w-3 h-3" />
                            {ui.formatMonths(calcResult.data.active.monthsShortened)}
                          </span>
                        ) : (
                          '-'
                        )}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Remaining Schedule Preview */}
            {calcResult.data.active.remainingSchedule.length > 0 && (
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden">
                <div className="px-4 sm:px-5 py-3.5 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                    {scheduleRows.omittedCount > 0
                      ? ui.scheduleTitle
                      : ui.scheduleTitleAll}
                  </h2>
                  <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                    {ui.monthsUnit(calcResult.data.active.newRemainingMonths)}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-gray-50 dark:bg-gray-800/60 text-xs font-medium text-gray-500 dark:text-gray-400">
                        <th className="px-3 py-2.5 whitespace-nowrap">{ui.colPeriod}</th>
                        <th className="px-3 py-2.5 text-right whitespace-nowrap">
                          {ui.colPayment}
                        </th>
                        <th className="px-3 py-2.5 text-right whitespace-nowrap">
                          {ui.colPrincipal}
                        </th>
                        <th className="px-3 py-2.5 text-right whitespace-nowrap">
                          {ui.colInterest}
                        </th>
                        <th className="px-3 py-2.5 text-right whitespace-nowrap">
                          {ui.colRemaining}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {scheduleRows.first12.map(renderScheduleRow)}
                      {scheduleRows.omittedCount > 0 && (
                        <tr className="border-t border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/30">
                          <td
                            colSpan={5}
                            className="px-3 py-2.5 text-center text-xs text-gray-500 dark:text-gray-400 italic"
                          >
                            {ui.omittedRow(scheduleRows.omittedCount)}
                          </td>
                        </tr>
                      )}
                      {scheduleRows.last12.map(renderScheduleRow)}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}

        {/* Disclaimer */}
        <div className="flex items-start gap-2 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/80 dark:bg-gray-900/60 px-4 py-3 text-xs text-gray-500 dark:text-gray-400">
          <Info className="w-4 h-4 mt-0.5 shrink-0 text-gray-400" />
          <span>{ui.disclaimer}</span>
        </div>
      </div>
    </ToolPage>
  )
}
