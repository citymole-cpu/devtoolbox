import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  calculateDepositInterest,
  DEPOSIT_RATE_PRESETS,
  type DepositErrorCode,
  type DepositMode,
  type DepositRatePreset,
  type InterestType,
  type RatePresetId,
  type TermUnit,
} from '../../lib/depositInterestCalculator'
import {
  AlertCircle,
  Calculator,
  Info,
  Landmark,
  Scale,
  Sparkles,
  Trash2,
} from 'lucide-react'

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export default function DepositInterestCalculator() {
  const { language } = useI18n()

  const [mode, setMode] = useState<DepositMode>('lump-sum')
  const [interestType, setInterestType] = useState<InterestType>('simple')
  const [amountInput, setAmountInput] = useState<string>('100000')
  const [termInput, setTermInput] = useState<string>('1')
  const [termUnit, setTermUnit] = useState<TermUnit>('years')
  const [rateInput, setRateInput] = useState<string>('1.5')
  const [activePreset, setActivePreset] = useState<RatePresetId | null>('fixed-1y')

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        presetsTitle: 'Reference Rate Presets',
        presetLabels: {
          demand: 'Demand 0.35%',
          'fixed-3m': '3M Fixed 1.10%',
          'fixed-6m': '6M Fixed 1.30%',
          'fixed-1y': '1Y Fixed 1.50%',
          'fixed-2y': '2Y Fixed 2.10%',
          'fixed-3y': '3Y Fixed 2.75%',
          'fixed-5y': '5Y Fixed 2.75%',
        } as Record<RatePresetId, string>,
        modeLabel: 'Deposit Mode',
        modeLumpSum: 'Lump-Sum Deposit',
        modeLumpSumHint: 'One-time principal deposit',
        modeRegular: 'Regular Monthly Deposit',
        modeRegularHint: 'Fixed monthly installment deposit',
        interestTypeLabel: 'Interest Method',
        interestSimple: 'Simple Interest',
        interestCompound: 'Annual Compound',
        principalLabel: 'Deposit Principal',
        monthlyDepositLabel: 'Monthly Deposit Amount',
        amountPlaceholder: 'e.g. 100000',
        monthlyPlaceholder: 'e.g. 2000',
        termLabel: 'Deposit Term (3 Months – 5 Years)',
        termPlaceholderMonths: '3–60',
        termPlaceholderYears: '1–5 (or 0.25/0.5)',
        unitMonths: 'Months',
        unitYears: 'Years',
        rateLabel: 'Annual Interest Rate (%)',
        ratePlaceholder: 'e.g. 1.5',
        clear: 'Clear',
        copyResult: 'Copy Result',
        finalAmount: 'Maturity Principal & Interest',
        totalInterest: 'Total Interest',
        avgMonthlyInterest: 'Avg. Monthly Interest',
        totalPrincipal: 'Total Principal',
        principalRatio: 'Principal Share',
        interestRatio: 'Interest Share',
        effectiveYield: 'Annualized Return',
        termSummary: (m: number) => `${m} mo`,
        unitWanShort: '×10k',
        currencyUnit: '',
        ratioTitle: 'Principal vs. Interest Breakdown',
        compareTitle: 'Simple vs. Annual Compound Comparison',
        compareExtra: (diff: number) =>
          diff > 0
            ? `Annual compounding earns +${formatMoney(diff)} more`
            : 'Same interest within 1 year (no annual compounding rollover yet)',
        activeBadge: 'Selected',
        scheduleTitleLump: 'Periodic Interest Breakdown',
        scheduleTitleRegular: 'Monthly Deposit & Interest Schedule',
        colPeriod: 'Period',
        colDeposit: 'Deposit',
        colPrincipal: 'Cumulative Principal',
        colPeriodInterest: 'Period Interest',
        colCumInterest: 'Cumulative Interest',
        colBalance: 'Ending Balance',
        periodLabelLump: (monthsElapsed: number) =>
          monthsElapsed % 12 === 0
            ? `Year ${monthsElapsed / 12} (${monthsElapsed} mo)`
            : `Month ${monthsElapsed}`,
        periodLabelRegular: (m: number) => `Month ${m}`,
        disclaimer:
          'Preset rates are reference values only; actual deposit interest rates and calculation rules are subject to your bank’s official execution rates.',
        emptyHint:
          'Enter a valid deposit amount, term (3 months to 5 years), and annual interest rate to calculate.',
        errors: {
          invalid_amount: 'Deposit amount must be a valid non-negative number.',
          zero_amount: 'Deposit amount must be greater than 0.',
          amount_out_of_range: 'Deposit amount cannot exceed 1,000,000,000.',
          invalid_term:
            'Deposit term must correspond to a positive whole number of months (e.g. 3–60 months or 1–5 years).',
          term_out_of_range: 'Deposit term must be between 3 months and 5 years (3–60 months).',
          invalid_rate: 'Annual interest rate must be a number greater than or equal to 0%.',
          rate_out_of_range: 'Annual interest rate cannot exceed 100%.',
        } as Record<DepositErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        presetsTitle: '参考金利プリセット',
        presetLabels: {
          demand: '普通預金 0.35%',
          'fixed-3m': '定期 3ヶ月 1.10%',
          'fixed-6m': '定期 6ヶ月 1.30%',
          'fixed-1y': '定期 1年 1.50%',
          'fixed-2y': '定期 2年 2.10%',
          'fixed-3y': '定期 3年 2.75%',
          'fixed-5y': '定期 5年 2.75%',
        } as Record<RatePresetId, string>,
        modeLabel: '預入方式',
        modeLumpSum: '一括定期預金（整存整取）',
        modeLumpSumHint: 'まとまった元金を一括で預入',
        modeRegular: '毎月積立預金（零存整取）',
        modeRegularHint: '毎月定額を積み立てて満期一括受取',
        interestTypeLabel: '利子計算方式',
        interestSimple: '単利',
        interestCompound: '年複利',
        principalLabel: '預入元金',
        monthlyDepositLabel: '毎月の積立額',
        amountPlaceholder: '例: 100000',
        monthlyPlaceholder: '例: 2000',
        termLabel: '預入期間（3ヶ月〜5年）',
        termPlaceholderMonths: '3〜60',
        termPlaceholderYears: '1〜5（または 0.25/0.5）',
        unitMonths: 'ヶ月',
        unitYears: '年',
        rateLabel: '年利率（%）',
        ratePlaceholder: '例: 1.5',
        clear: 'クリア',
        copyResult: '結果をコピー',
        finalAmount: '満期元利合計',
        totalInterest: '総利息',
        avgMonthlyInterest: '月平均利息',
        totalPrincipal: '預入元金合計',
        principalRatio: '元金比率',
        interestRatio: '利息比率',
        effectiveYield: '年換算利回り',
        termSummary: (m: number) => `${m}ヶ月`,
        unitWanShort: '万',
        currencyUnit: '元',
        ratioTitle: '元金・利息の構成比',
        compareTitle: '単利 vs 年複利の比較',
        compareExtra: (diff: number) =>
          diff > 0
            ? `年複利のほうが +${formatMoney(diff)} 元多く受取`
            : '1年以内は複利組入前のため単利と同額',
        activeBadge: '選択中',
        scheduleTitleLump: '期間別利息明細',
        scheduleTitleRegular: '月別積立・利息明細',
        colPeriod: '期間',
        colDeposit: '預入額',
        colPrincipal: '累計元金',
        colPeriodInterest: '期間利息',
        colCumInterest: '累計利息',
        colBalance: '期末残高',
        periodLabelLump: (monthsElapsed: number) =>
          monthsElapsed % 12 === 0
            ? `${monthsElapsed / 12}年目（${monthsElapsed}ヶ月）`
            : `${monthsElapsed}ヶ月目`,
        periodLabelRegular: (m: number) => `${m}ヶ月目`,
        disclaimer:
          '表示の金利は参考値であり、実際の適用金利および計算基準は各銀行の公式条件に準じます。',
        emptyHint:
          '有効な預入金額・期間（3ヶ月〜5年）・年利率を入力すると計算結果が表示されます。',
        errors: {
          invalid_amount: '預入金額は 0 以上の有効な数値を入力してください。',
          zero_amount: '預入金額は 0 より大きい値を入力してください。',
          amount_out_of_range: '預入金額が上限（10億）を超えています。',
          invalid_term:
            '預入期間は正の整数ヶ月になる値（例: 3〜60 ヶ月、または 1〜5 年）を入力してください。',
          term_out_of_range: '預入期間は 3 ヶ月〜5 年（3〜60 ヶ月）の範囲で入力してください。',
          invalid_rate: '年利率は 0% 以上の数値を入力してください。',
          rate_out_of_range: '年利率は 100% 以下で入力してください。',
        } as Record<DepositErrorCode, string>,
      }
    }

    return {
      presetsTitle: '参考利率预设',
      presetLabels: {
        demand: '活期 0.35%',
        'fixed-3m': '定期 3 个月 1.10%',
        'fixed-6m': '定期 6 个月 1.30%',
        'fixed-1y': '定期 1 年 1.50%',
        'fixed-2y': '定期 2 年 2.10%',
        'fixed-3y': '定期 3 年 2.75%',
        'fixed-5y': '定期 5 年 2.75%',
      } as Record<RatePresetId, string>,
      modeLabel: '存款模式',
      modeLumpSum: '整存整取（一次性存款）',
      modeLumpSumHint: '一次性存入固定本金，到期还本付息',
      modeRegular: '零存整取（每月固定存入）',
      modeRegularHint: '每月固定存入等额本金，到期本息合计',
      interestTypeLabel: '计息方式',
      interestSimple: '单利',
      interestCompound: '复利（按年复利）',
      principalLabel: '存款本金（元）',
      monthlyDepositLabel: '每月存入金额（元）',
      amountPlaceholder: '例如 100000',
      monthlyPlaceholder: '例如 2000',
      termLabel: '存款期限（3 个月至 5 年）',
      termPlaceholderMonths: '3–60',
      termPlaceholderYears: '1–5（或 0.25/0.5）',
      unitMonths: '个月',
      unitYears: '年',
      rateLabel: '年利率（%）',
      ratePlaceholder: '例如 1.5',
      clear: '清空',
      copyResult: '复制结果',
      finalAmount: '到期本息合计',
      totalInterest: '利息总额',
      avgMonthlyInterest: '月均利息',
      totalPrincipal: '累计存入本金',
      principalRatio: '本金占比',
      interestRatio: '利息占比',
      effectiveYield: '折合年化收益',
      termSummary: (m: number) => `${m} 个月`,
      unitWanShort: '万',
      currencyUnit: '元',
      ratioTitle: '本金与利息构成',
      compareTitle: '单利 vs 按年复利对比',
      compareExtra: (diff: number) =>
        diff > 0
          ? `按年复利比单利多赚 +${formatMoney(diff)} 元`
          : '1 年及以内未满复利周期，单利与按年复利利息一致',
      activeBadge: '当前',
      scheduleTitleLump: '分期利息明细',
      scheduleTitleRegular: '逐月零存整取明细',
      colPeriod: '期次',
      colDeposit: '本期存入',
      colPrincipal: '累计本金',
      colPeriodInterest: '本期利息',
      colCumInterest: '累计利息',
      colBalance: '期末本息',
      periodLabelLump: (monthsElapsed: number) =>
        monthsElapsed % 12 === 0
          ? `第 ${monthsElapsed / 12} 年（${monthsElapsed} 个月）`
          : `第 ${monthsElapsed} 个月`,
      periodLabelRegular: (m: number) => `第 ${m} 个月`,
      disclaimer:
        '提示：以上预设利率及测算结果均为参考值，实际存款利率与计息规则请以银行实际执行利率为准。',
      emptyHint: '请输入有效的存款金额、期限（3 个月至 5 年）与年利率以查看计算结果。',
      errors: {
        invalid_amount: '存款金额须为大于或等于 0 的有效数字。',
        zero_amount: '存款金额不能为 0，请输入大于 0 的本金或月存金额。',
        amount_out_of_range: '存款金额不能超过 10 亿元。',
        invalid_term: '存款期限须换算为正整数个月（例如 3–60 个月或 1–5 年）。',
        term_out_of_range: '存款期限须在 3 个月至 5 年（3–60 个月）之间。',
        invalid_rate: '年利率须为大于或等于 0% 的数字。',
        rate_out_of_range: '年利率不能超过 100%。',
      } as Record<DepositErrorCode, string>,
    }
  }, [language])

  const parsedAmount = amountInput.trim() === '' ? NaN : Number(amountInput)
  const parsedTerm = termInput.trim() === '' ? NaN : Number(termInput)
  const parsedRate = rateInput.trim() === '' ? NaN : Number(rateInput)

  const hasAnyInput = Boolean(
    amountInput.trim() || termInput.trim() || rateInput.trim()
  )

  const calcResult = useMemo(() => {
    return calculateDepositInterest({
      mode,
      interestType,
      amount: parsedAmount,
      termValue: parsedTerm,
      termUnit,
      annualRatePercent: parsedRate,
    })
  }, [mode, interestType, parsedAmount, parsedTerm, termUnit, parsedRate])

  const applyPreset = (preset: DepositRatePreset) => {
    setRateInput(String(preset.ratePercent))
    if (preset.termValue !== null && preset.termUnit !== null) {
      setTermInput(String(preset.termValue))
      setTermUnit(preset.termUnit)
    }
    setActivePreset(preset.id)
  }

  const handleModeChange = (nextMode: DepositMode) => {
    setMode(nextMode)
    if (nextMode === 'regular' && amountInput === '100000') {
      setAmountInput('2000')
    } else if (nextMode === 'lump-sum' && amountInput === '2000') {
      setAmountInput('100000')
    }
  }

  const handleClear = () => {
    setAmountInput('')
    setTermInput('')
    setRateInput('')
    setActivePreset(null)
  }

  const copySummaryText = useMemo(() => {
    if (!calcResult.ok) return ''
    const d = calcResult.data
    const unit = ui.currencyUnit ? ` ${ui.currencyUnit}` : ''
    const modeName = d.mode === 'lump-sum' ? ui.modeLumpSum : ui.modeRegular
    const interestName =
      d.interestType === 'simple' ? ui.interestSimple : ui.interestCompound
    const amountLabel =
      d.mode === 'lump-sum' ? ui.principalLabel : ui.monthlyDepositLabel

    return [
      `${ui.modeLabel}: ${modeName}`,
      `${ui.interestTypeLabel}: ${interestName}`,
      `${amountLabel}: ${formatMoney(d.amount)}${unit}`,
      `${ui.termLabel}: ${ui.termSummary(d.totalMonths)}`,
      `${ui.rateLabel}: ${d.annualRatePercent}%`,
      `---`,
      `${ui.totalPrincipal}: ${formatMoney(d.totalPrincipal)}${unit} (${d.principalRatio.toFixed(2)}%)`,
      `${ui.totalInterest}: ${formatMoney(d.totalInterest)}${unit} (${d.interestRatio.toFixed(2)}%)`,
      `${ui.finalAmount}: ${formatMoney(d.finalAmount)}${unit}`,
      `${ui.avgMonthlyInterest}: ${formatMoney(d.avgMonthlyInterest)}${unit}`,
    ].join('\n')
  }, [calcResult, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Reference Rate Presets & Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-orange-500" />
              {ui.presetsTitle}
            </span>
            {DEPOSIT_RATE_PRESETS.map(preset => {
              const isSelected = activePreset === preset.id
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                    isSelected
                      ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300'
                      : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/80 text-gray-700 dark:text-gray-200 hover:border-orange-400 dark:hover:border-orange-500 hover:text-orange-600 dark:hover:text-orange-400'
                  }`}
                >
                  {ui.presetLabels[preset.id]}
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-2">
            {calcResult.ok && (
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

        {/* Input Card */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-5">
          {/* Mode & Interest Type Toggles */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {ui.modeLabel}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(
                  [
                    {
                      id: 'lump-sum' as DepositMode,
                      title: ui.modeLumpSum,
                      hint: ui.modeLumpSumHint,
                    },
                    {
                      id: 'regular' as DepositMode,
                      title: ui.modeRegular,
                      hint: ui.modeRegularHint,
                    },
                  ] as const
                ).map(item => {
                  const active = mode === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleModeChange(item.id)}
                      className={`text-left px-3.5 py-2.5 rounded-lg border transition-all ${
                        active
                          ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 shadow-sm'
                          : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-700 dark:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                      }`}
                    >
                      <div className="text-xs sm:text-sm font-semibold">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                        {item.hint}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {ui.interestTypeLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'simple' as InterestType, label: ui.interestSimple },
                    { id: 'compound' as InterestType, label: ui.interestCompound },
                  ] as const
                ).map(item => {
                  const active = interestType === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setInterestType(item.id)}
                      className={`px-3.5 py-3 text-xs sm:text-sm font-semibold rounded-lg border transition-all ${
                        active
                          ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 shadow-sm'
                          : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-600 dark:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                      }`}
                    >
                      {item.label}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Numeric Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Amount (Principal or Monthly Deposit) */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {mode === 'lump-sum' ? ui.principalLabel : ui.monthlyDepositLabel}
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                value={amountInput}
                onChange={e => setAmountInput(e.target.value)}
                placeholder={
                  mode === 'lump-sum'
                    ? ui.amountPlaceholder
                    : ui.monthlyPlaceholder
                }
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
              />
            </div>

            {/* Term + Unit Switch */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.termLabel}
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  inputMode="decimal"
                  step={termUnit === 'months' ? '1' : '0.25'}
                  min={termUnit === 'months' ? '3' : '0.25'}
                  max={termUnit === 'months' ? '60' : '5'}
                  value={termInput}
                  onChange={e => {
                    setTermInput(e.target.value)
                    setActivePreset(null)
                  }}
                  placeholder={
                    termUnit === 'months'
                      ? ui.termPlaceholderMonths
                      : ui.termPlaceholderYears
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
                />
                <div className="inline-flex rounded-lg border border-gray-300 dark:border-gray-700 overflow-hidden shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (termUnit !== 'months') {
                        const n = Number(termInput)
                        if (Number.isFinite(n) && n > 0) {
                          setTermInput(String(Math.round(n * 12)))
                        }
                        setTermUnit('months')
                        setActivePreset(null)
                      }
                    }}
                    className={`px-3 py-2 text-xs font-medium transition-colors ${
                      termUnit === 'months'
                        ? 'bg-orange-500 text-white'
                        : 'bg-white dark:bg-gray-950 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                  >
                    {ui.unitMonths}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (termUnit !== 'years') {
                        const n = Number(termInput)
                        if (Number.isFinite(n) && n > 0) {
                          const yrs = n / 12
                          setTermInput(String(Number(yrs.toFixed(2))))
                        }
                        setTermUnit('years')
                        setActivePreset(null)
                      }
                    }}
                    className={`px-3 py-2 text-xs font-medium transition-colors ${
                      termUnit === 'years'
                        ? 'bg-orange-500 text-white'
                        : 'bg-white dark:bg-gray-950 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                  >
                    {ui.unitYears}
                  </button>
                </div>
              </div>
            </div>

            {/* Annual Rate */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.rateLabel}
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                max="100"
                value={rateInput}
                onChange={e => {
                  setRateInput(e.target.value)
                  setActivePreset(null)
                }}
                placeholder={ui.ratePlaceholder}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
              />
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
              <Calculator className="w-4 h-4" />
              <span>{ui.emptyHint}</span>
            </div>
          )}
        </div>

        {/* Results Section */}
        {calcResult.ok && (
          <>
            {/* Key Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-gradient-to-br from-orange-50 to-amber-50/70 dark:from-orange-950/40 dark:to-gray-900 border border-orange-200/80 dark:border-orange-900/60 rounded-xl p-5">
                <div className="text-xs font-medium text-orange-700 dark:text-orange-300 flex items-center gap-1.5">
                  <Landmark className="w-3.5 h-3.5" />
                  {ui.finalAmount}
                </div>
                <div className="mt-2 text-2xl sm:text-3xl font-bold font-mono text-gray-900 dark:text-gray-50 tracking-tight break-all">
                  {formatMoney(calcResult.data.finalAmount)}
                  {ui.currencyUnit && (
                    <span className="text-sm font-normal text-gray-500 dark:text-gray-400 ml-1">
                      {ui.currencyUnit}
                    </span>
                  )}
                </div>
                <div className="mt-1.5 text-xs text-gray-500 dark:text-gray-400 font-mono">
                  {(calcResult.data.finalAmount / 10000).toFixed(2)} {ui.unitWanShort} ·{' '}
                  {ui.termSummary(calcResult.data.totalMonths)}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.totalInterest}
                </div>
                <div className="mt-2 text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400 tracking-tight break-all">
                  +{formatMoney(calcResult.data.totalInterest)}
                  {ui.currencyUnit && (
                    <span className="text-sm font-normal text-gray-500 dark:text-gray-400 ml-1">
                      {ui.currencyUnit}
                    </span>
                  )}
                </div>
                <div className="mt-1.5 text-xs text-gray-500 dark:text-gray-400 font-mono">
                  {ui.effectiveYield}: {calcResult.data.effectiveAnnualYield.toFixed(2)}%
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.avgMonthlyInterest}
                </div>
                <div className="mt-2 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100 tracking-tight break-all">
                  {formatMoney(calcResult.data.avgMonthlyInterest)}
                  {ui.currencyUnit && (
                    <span className="text-sm font-normal text-gray-500 dark:text-gray-400 ml-1">
                      {ui.currencyUnit}
                    </span>
                  )}
                </div>
                <div className="mt-1.5 text-xs text-gray-500 dark:text-gray-400 font-mono">
                  {ui.totalPrincipal}: {formatMoney(calcResult.data.totalPrincipal)}
                  {ui.currencyUnit ? ` ${ui.currencyUnit}` : ''}
                </div>
              </div>
            </div>

            {/* Principal vs Interest Ratio Bar */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2">
                <span className="font-medium text-gray-700 dark:text-gray-300">
                  {ui.ratioTitle}
                </span>
                <div className="flex items-center gap-4 font-mono">
                  <span className="inline-flex items-center gap-1.5 text-blue-700 dark:text-blue-400">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                    {ui.principalRatio}: {calcResult.data.principalRatio.toFixed(1)}%
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    {ui.interestRatio}: {calcResult.data.interestRatio.toFixed(1)}%
                  </span>
                </div>
              </div>
              <div className="w-full h-3 rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800 flex">
                <div
                  className="bg-blue-500 h-full transition-all"
                  style={{ width: `${calcResult.data.principalRatio}%` }}
                />
                <div
                  className="bg-emerald-500 h-full transition-all"
                  style={{ width: `${calcResult.data.interestRatio}%` }}
                />
              </div>
            </div>

            {/* Simple vs Compound Comparison */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-gray-200">
                  <Scale className="w-4 h-4 text-orange-500" />
                  {ui.compareTitle}
                </span>
                <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
                  {ui.compareExtra(calcResult.data.compoundAdvantage)}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(
                  [
                    {
                      type: 'simple' as InterestType,
                      title: ui.interestSimple,
                      summary: calcResult.data.simpleComparison,
                    },
                    {
                      type: 'compound' as InterestType,
                      title: ui.interestCompound,
                      summary: calcResult.data.compoundComparison,
                    },
                  ] as const
                ).map(item => {
                  const isActive = calcResult.data.interestType === item.type
                  return (
                    <button
                      key={item.type}
                      type="button"
                      onClick={() => setInterestType(item.type)}
                      className={`text-left rounded-lg border p-3.5 transition-all ${
                        isActive
                          ? 'border-orange-400 dark:border-orange-600 bg-orange-50/50 dark:bg-orange-950/20'
                          : 'border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-semibold text-gray-700 dark:text-gray-200">
                          {item.title}
                        </span>
                        {isActive && (
                          <span className="text-[11px] px-1.5 py-0.5 rounded bg-orange-100 dark:bg-orange-900/50 text-orange-700 dark:text-orange-300 font-medium">
                            {ui.activeBadge}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-baseline justify-between gap-2 font-mono text-xs sm:text-sm">
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                          +{formatMoney(item.summary.totalInterest)}
                          {ui.currencyUnit ? ` ${ui.currencyUnit}` : ''}
                        </span>
                        <span className="text-gray-700 dark:text-gray-300">
                          {ui.finalAmount}: {formatMoney(item.summary.finalAmount)}
                        </span>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Period Breakdown Table */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  {calcResult.data.mode === 'lump-sum'
                    ? ui.scheduleTitleLump
                    : ui.scheduleTitleRegular}
                </h2>
                <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                  {ui.termSummary(calcResult.data.totalMonths)}
                </span>
              </div>
              <div className="overflow-x-auto max-h-[380px] overflow-y-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-gray-50 dark:bg-gray-800/70 text-xs text-gray-500 dark:text-gray-400 sticky top-0">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">{ui.colPeriod}</th>
                      {calcResult.data.mode === 'regular' && (
                        <th className="px-4 py-2.5 font-medium text-right">
                          {ui.colDeposit}
                        </th>
                      )}
                      <th className="px-4 py-2.5 font-medium text-right">
                        {ui.colPrincipal}
                      </th>
                      <th className="px-4 py-2.5 font-medium text-right">
                        {ui.colPeriodInterest}
                      </th>
                      <th className="px-4 py-2.5 font-medium text-right">
                        {ui.colCumInterest}
                      </th>
                      <th className="px-4 py-2.5 font-medium text-right">
                        {ui.colBalance}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800 font-mono text-xs sm:text-sm">
                    {calcResult.data.schedule.map(row => (
                      <tr
                        key={row.period}
                        className="hover:bg-orange-50/40 dark:hover:bg-orange-950/20 transition-colors"
                      >
                        <td className="px-4 py-2.5 text-gray-700 dark:text-gray-300 font-sans font-medium">
                          {calcResult.data.mode === 'lump-sum'
                            ? ui.periodLabelLump(row.monthsElapsed)
                            : ui.periodLabelRegular(row.monthsElapsed)}
                        </td>
                        {calcResult.data.mode === 'regular' && (
                          <td className="px-4 py-2.5 text-right text-gray-600 dark:text-gray-400">
                            {formatMoney(row.depositThisPeriod)}
                          </td>
                        )}
                        <td className="px-4 py-2.5 text-right text-gray-700 dark:text-gray-300">
                          {formatMoney(row.cumulativePrincipal)}
                        </td>
                        <td className="px-4 py-2.5 text-right text-gray-500 dark:text-gray-400">
                          +{formatMoney(row.periodInterest)}
                        </td>
                        <td className="px-4 py-2.5 text-right text-emerald-600 dark:text-emerald-400">
                          +{formatMoney(row.cumulativeInterest)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold text-gray-900 dark:text-gray-100">
                          {formatMoney(row.totalAmount)}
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
        <div className="flex items-start gap-2 text-xs text-gray-500 dark:text-gray-400 px-1">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-gray-400" />
          <span>{ui.disclaimer}</span>
        </div>
      </div>
    </ToolPage>
  )
}
