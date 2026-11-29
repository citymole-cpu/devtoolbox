import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  calculateCreditCardInstallment,
  INSTALLMENT_FEE_RATE_PRESETS,
  INSTALLMENT_PERIOD_PRESETS,
  type CreditCardErrorCode,
  type InstallmentPeriodRow,
} from '../../lib/creditCardInstallment'
import {
  AlertCircle,
  CreditCard,
  Info,
  Scale,
  Sparkles,
  Trash2,
  TrendingUp,
} from 'lucide-react'

interface InstallmentPreset {
  id: string
  amount: string
  periods: string
  feeRate: string
  label: {
    'zh-CN': string
    'en-US': string
    'ja-JP': string
  }
}

const QUICK_PRESETS: InstallmentPreset[] = [
  {
    id: '10k-12-075',
    amount: '10000',
    periods: '12',
    feeRate: '0.75',
    label: {
      'zh-CN': '10,000 元 / 12 期 / 0.75%',
      'en-US': '10,000 / 12 mos / 0.75%',
      'ja-JP': '10,000 / 12回 / 0.75%',
    },
  },
  {
    id: '20k-24-065',
    amount: '20000',
    periods: '24',
    feeRate: '0.65',
    label: {
      'zh-CN': '20,000 元 / 24 期 / 0.65%',
      'en-US': '20,000 / 24 mos / 0.65%',
      'ja-JP': '20,000 / 24回 / 0.65%',
    },
  },
  {
    id: '5k-6-060',
    amount: '5000',
    periods: '6',
    feeRate: '0.6',
    label: {
      'zh-CN': '5,000 元 / 6 期 / 0.6%',
      'en-US': '5,000 / 6 mos / 0.6%',
      'ja-JP': '5,000 / 6回 / 0.6%',
    },
  },
  {
    id: '12k-3-070',
    amount: '12000',
    periods: '3',
    feeRate: '0.7',
    label: {
      'zh-CN': '12,000 元 / 3 期 / 0.7%',
      'en-US': '12,000 / 3 mos / 0.7%',
      'ja-JP': '12,000 / 3回 / 0.7%',
    },
  },
]

const QUICK_AMOUNTS = [3000, 5000, 10000, 20000, 50000]

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export default function CreditCardInstallment() {
  const { language } = useI18n()

  const [amountInput, setAmountInput] = useState<string>('10000')
  const [periodsInput, setPeriodsInput] = useState<string>('12')
  const [feeRateInput, setFeeRateInput] = useState<string>('0.75')
  const [showAllSchedule, setShowAllSchedule] = useState<boolean>(false)

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        presetsTitle: 'Quick Presets',
        copyResult: 'Copy Result',
        clear: 'Clear',
        amountLabel: 'Installment Amount',
        amountPlaceholder: 'e.g. 10000',
        periodsLabel: 'Installment Periods (Months)',
        periodsPlaceholder: 'Custom periods (1–120)',
        periodUnit: (n: number) => `${n} mos`,
        feeRateLabel: 'Fee Rate per Period (%)',
        feeRatePlaceholder: '0 – 5 (e.g. 0.75)',
        feeRateHint: 'Common bank installment fee rates: 0.6% – 0.75% per period',
        emptyHint:
          'Enter installment amount, number of periods, and per-period fee rate to calculate.',
        monthlyPayment: 'Monthly Payment',
        monthlyBreakdown: (p: string, f: string) => `Principal ${p} + Fee ${f}`,
        totalFee: 'Total Fee',
        monthlyFeeLabel: (f: string) => `${f} / period`,
        totalRepayment: 'Total Repayment',
        principalLabel: 'Principal',
        estimatedApr: 'Estimated Annual Rate (IRR)',
        estimatedTag: 'Estimated (IRR × 12)',
        earAndNominal: (ear: string, nominal: string) =>
          `Effective EAR ${ear}% · Nominal ${nominal}%`,
        comparisonTitle: 'Lump-Sum Payoff vs. Installment Comparison',
        lumpSumLabel: 'Lump-Sum Payoff',
        installmentLabel: 'Installment Total',
        costDifferenceLabel: 'Extra Cost (Total Fee)',
        costDiffPercentLabel: (pct: string) => `+${pct}% over principal`,
        longerTermTip:
          'Tip: Longer installment periods lower each monthly bill slightly, but total fees rise proportionally. Because principal is repaid every month while the fee is charged on the full initial amount, the true annualized cost (IRR) is nearly double the flat nominal rate.',
        termCompareTitle: 'Total Fee by Period Length (Same Amount & Fee Rate)',
        colPeriods: 'Periods',
        colMonthlyPayment: 'Monthly Payment',
        colMonthlyFee: 'Monthly Fee',
        colTotalFee: 'Total Fee',
        colTotalRepayment: 'Total Repayment',
        colEstApr: 'Est. APR (IRR)',
        currentTag: 'Current',
        scheduleTitle: 'Repayment Schedule',
        scheduleToggleAll: (n: number) => `Show all ${n} periods`,
        scheduleToggleLess: 'Show first 12 periods',
        colPeriod: 'Period',
        colPayment: 'Payment',
        colPrincipal: 'Principal',
        colFee: 'Fee',
        colRemaining: 'Remaining Principal',
        disclaimer:
          'For reference only. Estimated annual rate uses monthly IRR × 12 (and compounded EAR); actual bank billing rules, rounding, upfront fees, or early payoff penalties may differ.',
        currencyUnit: '',
        errors: {
          invalid_amount: 'Installment amount must be greater than 0.',
          amount_out_of_range:
            'Installment amount exceeds the maximum limit (100,000,000).',
          invalid_periods: 'Installment periods must be a positive integer.',
          periods_out_of_range:
            'Installment periods must be between 1 and 120 months.',
          invalid_fee_rate: 'Fee rate per period cannot be negative.',
          fee_rate_out_of_range: 'Fee rate per period cannot exceed 5%.',
        } as Record<CreditCardErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        presetsTitle: 'よく使うプリセット',
        copyResult: '結果をコピー',
        clear: 'クリア',
        amountLabel: '分割対象金額',
        amountPlaceholder: '例: 10000',
        periodsLabel: '分割回数（月数）',
        periodsPlaceholder: '任意入力 (1〜120)',
        periodUnit: (n: number) => `${n}回`,
        feeRateLabel: '1回あたり手数料率（%）',
        feeRatePlaceholder: '0〜5 (例: 0.75)',
        feeRateHint: '一般的な分割手数料率の目安：1回あたり 0.6%〜0.75%',
        emptyHint: '金額・分割回数・1回あたり手数料率を入力すると自動計算します。',
        monthlyPayment: '毎月の支払額',
        monthlyBreakdown: (p: string, f: string) => `元金 ${p} + 手数料 ${f}`,
        totalFee: '手数料合計',
        monthlyFeeLabel: (f: string) => `${f} / 回`,
        totalRepayment: '総支払額',
        principalLabel: '利用元金',
        estimatedApr: '実質年率（IRR 推定）',
        estimatedTag: '推定値 (IRR × 12)',
        earAndNominal: (ear: string, nominal: string) =>
          `複利年率 EAR ${ear}% ・ 表面年率 ${nominal}%`,
        comparisonTitle: '一括払い vs 分割払い 総コスト比較',
        lumpSumLabel: '一括払い総額',
        installmentLabel: '分割払い総額',
        costDifferenceLabel: '総コスト差額（手数料合計）',
        costDiffPercentLabel: (pct: string) => `元金比 +${pct}%`,
        longerTermTip:
          'ヒント：分割回数が長いほど総手数料は増加します。毎月元金を返済しているにもかかわらず手数料は当初元金全体にかかるため、IRR ベースの実質年率は表面上の年率（回数×率）より大幅に高くなります。',
        termCompareTitle: '回数別コスト比較（同額・同手数料率）',
        colPeriods: '回数',
        colMonthlyPayment: '毎月支払額',
        colMonthlyFee: '毎月手数料',
        colTotalFee: '手数料合計',
        colTotalRepayment: '総支払額',
        colEstApr: '実質年率 (推定)',
        currentTag: '選択中',
        scheduleTitle: '各回支払明細',
        scheduleToggleAll: (n: number) => `全 ${n} 回を表示`,
        scheduleToggleLess: '最初の 12 回のみ表示',
        colPeriod: '回数',
        colPayment: '支払額',
        colPrincipal: '元金',
        colFee: '手数料',
        colRemaining: '残元金',
        disclaimer:
          '参考値です。実質年率は月次 IRR × 12 の推定値（および複利 EAR）であり、実際の請求端数処理や一括手数料、繰上返済条件はカード会社の規定に従います。',
        currencyUnit: '',
        errors: {
          invalid_amount: '分割金額は 0 より大きい数値を入力してください。',
          amount_out_of_range: '分割金額が上限（100,000,000）を超えています。',
          invalid_periods: '分割回数は 1 以上の整数を入力してください。',
          periods_out_of_range: '分割回数は 1〜120 回の範囲で入力してください。',
          invalid_fee_rate: '手数料率に負の値は指定できません。',
          fee_rate_out_of_range: '1回あたり手数料率は 5% 以下で入力してください。',
        } as Record<CreditCardErrorCode, string>,
      }
    }

    return {
      presetsTitle: '快捷示例',
      copyResult: '一键复制结果',
      clear: '清空',
      amountLabel: '分期金额（元）',
      amountPlaceholder: '例如 10000',
      periodsLabel: '分期期数（月）',
      periodsPlaceholder: '自定义期数 (1–120)',
      periodUnit: (n: number) => `${n} 期`,
      feeRateLabel: '每期手续费率（%）',
      feeRatePlaceholder: '0 – 5（例如 0.75）',
      feeRateHint: '常见银行信用卡账单/消费分期每期费率约 0.6% – 0.75%（可手动修改）',
      emptyHint: '请输入分期金额、分期期数与每期手续费率以查看计算结果。',
      monthlyPayment: '每期还款额',
      monthlyBreakdown: (p: string, f: string) => `本金 ${p} + 手续费 ${f}`,
      totalFee: '总手续费',
      monthlyFeeLabel: (f: string) => `每期手续费 ${f}`,
      totalRepayment: '总还款额',
      principalLabel: '分期本金',
      estimatedApr: '实际年化利率（IRR 估算）',
      estimatedTag: '估算值（IRR × 12）',
      earAndNominal: (ear: string, nominal: string) =>
        `复利年化 EAR ${ear}% · 表面年费率 ${nominal}%`,
      comparisonTitle: '一次性还清 vs 分期总成本对比',
      lumpSumLabel: '一次性还清',
      installmentLabel: '分期总还款',
      costDifferenceLabel: '分期多花成本（总手续费）',
      costDiffPercentLabel: (pct: string) => `较本金多支出 +${pct}%`,
      longerTermTip:
        '提示：分期期数越长，总手续费越高。由于每月本金在逐步归还，但银行手续费仍按分期总本金全额计收，分期的实际年化利率（IRR 估算）通常远高于“每期费率 × 12”的表面年费率。',
      termCompareTitle: '不同期数总成本对比（同金额同每期费率）',
      colPeriods: '期数',
      colMonthlyPayment: '每期还款',
      colMonthlyFee: '每期手续费',
      colTotalFee: '总手续费',
      colTotalRepayment: '总还款额',
      colEstApr: '实际年化（估算）',
      currentTag: '当前',
      scheduleTitle: '每期还款明细',
      scheduleToggleAll: (n: number) => `展开全部 ${n} 期`,
      scheduleToggleLess: '仅看前 12 期',
      colPeriod: '期数',
      colPayment: '每期还款',
      colPrincipal: '归还本金',
      colFee: '手续费',
      colRemaining: '剩余本金',
      disclaimer:
        '计算结果仅供参考：实际年化利率为按月现金流 IRR × 12 的估算值（附复利年化 EAR 参考）。不同银行在首期一次性扣费、尾差舍入及提前结清手续费规则上可能存在差异。',
      currencyUnit: '元',
      errors: {
        invalid_amount: '分期金额必须大于 0（不能为 0 或负数）。',
        amount_out_of_range: '分期金额超出支持上限（100,000,000）。',
        invalid_periods: '分期期数必须为正整数。',
        periods_out_of_range: '分期期数需在 1 至 120 期之间。',
        invalid_fee_rate: '每期手续费率不能为负数。',
        fee_rate_out_of_range: '每期手续费率不能超过 5%。',
      } as Record<CreditCardErrorCode, string>,
    }
  }, [language])

  const parsedInput = useMemo(() => {
    const amount = amountInput.trim() === '' ? Number.NaN : Number(amountInput)
    const periods = periodsInput.trim() === '' ? Number.NaN : Number(periodsInput)
    const periodFeeRatePercent =
      feeRateInput.trim() === '' ? Number.NaN : Number(feeRateInput)
    return { amount, periods, periodFeeRatePercent }
  }, [amountInput, periodsInput, feeRateInput])

  const calcResult = useMemo(
    () => calculateCreditCardInstallment(parsedInput),
    [parsedInput]
  )

  const hasAnyInput = Boolean(
    amountInput.trim() || periodsInput.trim() || feeRateInput.trim()
  )

  const applyPreset = (preset: InstallmentPreset) => {
    setAmountInput(preset.amount)
    setPeriodsInput(preset.periods)
    setFeeRateInput(preset.feeRate)
    setShowAllSchedule(false)
  }

  const handleClear = () => {
    setAmountInput('')
    setPeriodsInput('')
    setFeeRateInput('')
    setShowAllSchedule(false)
  }

  const copySummaryText = useMemo(() => {
    if (!calcResult.ok) return ''
    const d = calcResult.data
    const u = ui.currencyUnit ? ` ${ui.currencyUnit}` : ''
    return [
      `${ui.amountLabel}: ${formatMoney(d.amount)}${u}`,
      `${ui.periodsLabel}: ${ui.periodUnit(d.periods)}`,
      `${ui.feeRateLabel}: ${d.periodFeeRatePercent}%`,
      `${ui.monthlyPayment}: ${formatMoney(d.monthlyPayment)}${u} (${ui.monthlyBreakdown(
        formatMoney(d.monthlyPrincipal),
        formatMoney(d.monthlyFee)
      )})`,
      `${ui.totalFee}: ${formatMoney(d.totalFee)}${u}`,
      `${ui.totalRepayment}: ${formatMoney(d.totalPayment)}${u}`,
      `${ui.lumpSumLabel}: ${formatMoney(d.lumpSumPayment)}${u} vs ${ui.installmentLabel}: ${formatMoney(d.totalPayment)}${u} (+${formatMoney(d.costDifference)}${u})`,
      `${ui.estimatedApr}: ${d.estimatedAprPercent.toFixed(2)}% (${ui.earAndNominal(
        d.estimatedEarPercent.toFixed(2),
        d.nominalAnnualFeeRatePercent.toFixed(2)
      )})`,
      ui.disclaimer,
    ].join('\n')
  }, [calcResult, ui])

  const visibleSchedule: InstallmentPeriodRow[] = useMemo(() => {
    if (!calcResult.ok) return []
    const rows = calcResult.data.schedule
    if (showAllSchedule || rows.length <= 24) return rows
    return rows.slice(0, 12)
  }, [calcResult, showAllSchedule])

  const principalRatio = calcResult.ok
    ? (calcResult.data.amount / calcResult.data.totalPayment) * 100
    : 0
  const feeRatio = calcResult.ok ? 100 - principalRatio : 0

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Quick Presets & Actions */}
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
            {QUICK_PRESETS.map(preset => (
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

        {/* Inputs Card */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Installment Amount */}
            <div>
              <label
                htmlFor="cc-amount"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
              >
                {ui.amountLabel}
              </label>
              <input
                id="cc-amount"
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                value={amountInput}
                onChange={e => setAmountInput(e.target.value)}
                placeholder={ui.amountPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {QUICK_AMOUNTS.map(amt => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setAmountInput(String(amt))}
                    className={`px-2 py-0.5 text-xs font-mono rounded border transition-colors ${
                      amountInput === String(amt)
                        ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400'
                        : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-orange-300'
                    }`}
                  >
                    {amt.toLocaleString('en-US')}
                  </button>
                ))}
              </div>
            </div>

            {/* Installment Periods */}
            <div>
              <label
                htmlFor="cc-periods"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
              >
                {ui.periodsLabel}
              </label>
              <input
                id="cc-periods"
                type="number"
                inputMode="numeric"
                step="1"
                min="1"
                max="120"
                value={periodsInput}
                onChange={e => {
                  setPeriodsInput(e.target.value)
                  setShowAllSchedule(false)
                }}
                placeholder={ui.periodsPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {INSTALLMENT_PERIOD_PRESETS.map(p => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setPeriodsInput(String(p))
                      setShowAllSchedule(false)
                    }}
                    className={`px-2 py-0.5 text-xs font-mono rounded border transition-colors ${
                      periodsInput === String(p)
                        ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400'
                        : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-orange-300'
                    }`}
                  >
                    {ui.periodUnit(p)}
                  </button>
                ))}
              </div>
            </div>

            {/* Fee Rate Per Period */}
            <div>
              <label
                htmlFor="cc-fee-rate"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
              >
                {ui.feeRateLabel}
              </label>
              <input
                id="cc-fee-rate"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                max="5"
                value={feeRateInput}
                onChange={e => setFeeRateInput(e.target.value)}
                placeholder={ui.feeRatePlaceholder}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {INSTALLMENT_FEE_RATE_PRESETS.map(rate => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => setFeeRateInput(String(rate))}
                    className={`px-2 py-0.5 text-xs font-mono rounded border transition-colors ${
                      feeRateInput === String(rate)
                        ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400'
                        : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-orange-300'
                    }`}
                  >
                    {rate}%
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
                {ui.feeRateHint}
              </p>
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
              <CreditCard className="w-4 h-4" />
              <span>{ui.emptyHint}</span>
            </div>
          )}
        </div>

        {/* Results */}
        {calcResult.ok && (
          <>
            {/* 4 Key Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Monthly Payment */}
              <div className="bg-gradient-to-br from-orange-50 to-amber-50/70 dark:from-orange-950/40 dark:to-gray-900 border border-orange-200/80 dark:border-orange-900/60 rounded-xl p-5">
                <div className="text-xs font-medium text-orange-700 dark:text-orange-300">
                  {ui.monthlyPayment}
                </div>
                <div className="mt-2 text-2xl font-bold font-mono text-gray-900 dark:text-gray-50 tracking-tight">
                  {formatMoney(calcResult.data.monthlyPayment)}
                  {ui.currencyUnit && (
                    <span className="text-sm font-normal text-gray-500 dark:text-gray-400 ml-1">
                      {ui.currencyUnit}
                    </span>
                  )}
                </div>
                <div className="mt-1.5 text-xs text-gray-600 dark:text-gray-400 font-mono">
                  {ui.monthlyBreakdown(
                    formatMoney(calcResult.data.monthlyPrincipal),
                    formatMoney(calcResult.data.monthlyFee)
                  )}
                </div>
              </div>

              {/* Total Fee & Per-Period Fee */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.totalFee}
                </div>
                <div className="mt-2 text-2xl font-bold font-mono text-amber-600 dark:text-amber-400 tracking-tight">
                  {formatMoney(calcResult.data.totalFee)}
                  {ui.currencyUnit && (
                    <span className="text-sm font-normal text-gray-500 dark:text-gray-400 ml-1">
                      {ui.currencyUnit}
                    </span>
                  )}
                </div>
                <div className="mt-1.5 text-xs text-gray-500 dark:text-gray-400 font-mono">
                  {ui.monthlyFeeLabel(formatMoney(calcResult.data.monthlyFee))}
                </div>
              </div>

              {/* Total Repayment */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.totalRepayment}
                </div>
                <div className="mt-2 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100 tracking-tight">
                  {formatMoney(calcResult.data.totalPayment)}
                  {ui.currencyUnit && (
                    <span className="text-sm font-normal text-gray-500 dark:text-gray-400 ml-1">
                      {ui.currencyUnit}
                    </span>
                  )}
                </div>
                <div className="mt-1.5 text-xs text-gray-500 dark:text-gray-400 font-mono">
                  {ui.principalLabel}: {formatMoney(calcResult.data.amount)}
                  {ui.currencyUnit ? ` ${ui.currencyUnit}` : ''}
                </div>
              </div>

              {/* Estimated IRR Annualized Rate */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {ui.estimatedApr}
                  </span>
                  <span className="text-[11px] px-1.5 py-0.5 rounded bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 font-medium">
                    {ui.estimatedTag}
                  </span>
                </div>
                <div className="mt-2 text-2xl font-bold font-mono text-red-600 dark:text-red-400 tracking-tight">
                  {calcResult.data.estimatedAprPercent.toFixed(2)}%
                </div>
                <div className="mt-1.5 text-xs text-gray-500 dark:text-gray-400 font-mono">
                  {ui.earAndNominal(
                    calcResult.data.estimatedEarPercent.toFixed(2),
                    calcResult.data.nominalAnnualFeeRatePercent.toFixed(2)
                  )}
                </div>
              </div>
            </div>

            {/* Lump-Sum vs Installment Comparison */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-5 space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-gray-200">
                <Scale className="w-4 h-4 text-orange-500" />
                <span>{ui.comparisonTitle}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-lg border border-emerald-200/80 dark:border-emerald-900/50 bg-emerald-50/60 dark:bg-emerald-950/20 p-3.5">
                  <div className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                    {ui.lumpSumLabel}
                  </div>
                  <div className="mt-1 text-lg font-bold font-mono text-gray-900 dark:text-gray-100">
                    {formatMoney(calcResult.data.lumpSumPayment)}
                    {ui.currencyUnit ? ` ${ui.currencyUnit}` : ''}
                  </div>
                </div>

                <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-800/40 p-3.5">
                  <div className="text-xs text-gray-600 dark:text-gray-400 font-medium">
                    {ui.installmentLabel} ({ui.periodUnit(calcResult.data.periods)})
                  </div>
                  <div className="mt-1 text-lg font-bold font-mono text-gray-900 dark:text-gray-100">
                    {formatMoney(calcResult.data.totalPayment)}
                    {ui.currencyUnit ? ` ${ui.currencyUnit}` : ''}
                  </div>
                </div>

                <div className="rounded-lg border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/70 dark:bg-amber-950/25 p-3.5">
                  <div className="text-xs text-amber-700 dark:text-amber-400 font-medium">
                    {ui.costDifferenceLabel}
                  </div>
                  <div className="mt-1 text-lg font-bold font-mono text-amber-700 dark:text-amber-300">
                    +{formatMoney(calcResult.data.costDifference)}
                    {ui.currencyUnit ? ` ${ui.currencyUnit}` : ''}
                  </div>
                  <div className="mt-0.5 text-xs font-mono text-amber-600/90 dark:text-amber-400/80">
                    {ui.costDiffPercentLabel(calcResult.data.costIncreasePercent.toFixed(2))}
                  </div>
                </div>
              </div>

              {/* Principal vs Fee Ratio Bar */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-1.5 font-mono">
                  <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    {ui.principalLabel}: {principalRatio.toFixed(1)}%
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                    {ui.totalFee}: {feeRatio.toFixed(1)}%
                  </span>
                </div>
                <div className="w-full h-3 rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800 flex">
                  <div
                    className="bg-emerald-500 h-full transition-all"
                    style={{ width: `${principalRatio}%` }}
                  />
                  <div
                    className="bg-amber-500 h-full transition-all"
                    style={{ width: `${feeRatio}%` }}
                  />
                </div>
              </div>

              {/* Longer Term Fee Tip */}
              <div className="flex items-start gap-2 rounded-lg bg-orange-50/70 dark:bg-orange-950/20 border border-orange-200/70 dark:border-orange-900/40 px-3.5 py-2.5 text-xs text-orange-900 dark:text-orange-200">
                <TrendingUp className="w-4 h-4 mt-0.5 shrink-0 text-orange-500" />
                <span>{ui.longerTermTip}</span>
              </div>
            </div>

            {/* Term Length Comparison Table */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden">
              <div className="px-4 sm:px-5 py-3.5 border-b border-gray-200 dark:border-gray-800">
                <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  {ui.termCompareTitle}
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-gray-800/60 text-xs font-medium text-gray-500 dark:text-gray-400">
                      <th className="px-3 py-2.5 whitespace-nowrap">{ui.colPeriods}</th>
                      <th className="px-3 py-2.5 text-right whitespace-nowrap">
                        {ui.colMonthlyPayment}
                      </th>
                      <th className="px-3 py-2.5 text-right whitespace-nowrap">
                        {ui.colMonthlyFee}
                      </th>
                      <th className="px-3 py-2.5 text-right whitespace-nowrap">
                        {ui.colTotalFee}
                      </th>
                      <th className="px-3 py-2.5 text-right whitespace-nowrap">
                        {ui.colTotalRepayment}
                      </th>
                      <th className="px-3 py-2.5 text-right whitespace-nowrap">
                        {ui.colEstApr}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {calcResult.data.periodComparisons.map(row => {
                      const isCurrent = row.periods === calcResult.data.periods
                      return (
                        <tr
                          key={row.periods}
                          className={`border-t border-gray-100 dark:border-gray-800 transition-colors ${
                            isCurrent
                              ? 'bg-orange-50/70 dark:bg-orange-950/30 font-semibold'
                              : 'hover:bg-gray-50/80 dark:hover:bg-gray-800/40'
                          }`}
                        >
                          <td className="px-3 py-2 font-mono text-xs text-gray-800 dark:text-gray-200 whitespace-nowrap">
                            <span>{ui.periodUnit(row.periods)}</span>
                            {isCurrent && (
                              <span className="ml-1.5 px-1.5 py-0.5 text-[10px] rounded bg-orange-500 text-white">
                                {ui.currentTag}
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2 font-mono text-xs text-right text-gray-900 dark:text-gray-100 whitespace-nowrap">
                            {formatMoney(row.monthlyPayment)}
                          </td>
                          <td className="px-3 py-2 font-mono text-xs text-right text-gray-600 dark:text-gray-400 whitespace-nowrap">
                            {formatMoney(row.monthlyFee)}
                          </td>
                          <td className="px-3 py-2 font-mono text-xs text-right text-amber-600 dark:text-amber-400 whitespace-nowrap">
                            {formatMoney(row.totalFee)}
                          </td>
                          <td className="px-3 py-2 font-mono text-xs text-right text-gray-900 dark:text-gray-100 whitespace-nowrap">
                            {formatMoney(row.totalPayment)}
                          </td>
                          <td className="px-3 py-2 font-mono text-xs text-right text-red-600 dark:text-red-400 whitespace-nowrap">
                            {row.estimatedAprPercent.toFixed(2)}%
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Schedule Table */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden">
              <div className="px-4 sm:px-5 py-3.5 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  {ui.scheduleTitle}
                </h2>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                    {ui.periodUnit(calcResult.data.periods)}
                  </span>
                  {calcResult.data.schedule.length > 24 && (
                    <button
                      type="button"
                      onClick={() => setShowAllSchedule(prev => !prev)}
                      className="text-xs font-medium text-orange-600 dark:text-orange-400 hover:underline"
                    >
                      {showAllSchedule
                        ? ui.scheduleToggleLess
                        : ui.scheduleToggleAll(calcResult.data.schedule.length)}
                    </button>
                  )}
                </div>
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
                        {ui.colFee}
                      </th>
                      <th className="px-3 py-2.5 text-right whitespace-nowrap">
                        {ui.colRemaining}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleSchedule.map(row => (
                      <tr
                        key={row.period}
                        className="border-t border-gray-100 dark:border-gray-800 hover:bg-gray-50/80 dark:hover:bg-gray-800/40 transition-colors"
                      >
                        <td className="px-3 py-2 font-mono text-xs text-gray-600 dark:text-gray-400 whitespace-nowrap">
                          #{row.period}
                        </td>
                        <td className="px-3 py-2 font-mono text-xs text-right font-medium text-gray-900 dark:text-gray-100 whitespace-nowrap">
                          {formatMoney(row.payment)}
                        </td>
                        <td className="px-3 py-2 font-mono text-xs text-right text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                          {formatMoney(row.principal)}
                        </td>
                        <td className="px-3 py-2 font-mono text-xs text-right text-amber-700 dark:text-amber-400 whitespace-nowrap">
                          {formatMoney(row.fee)}
                        </td>
                        <td className="px-3 py-2 font-mono text-xs text-right text-gray-700 dark:text-gray-300 whitespace-nowrap">
                          {formatMoney(row.remainingPrincipal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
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
