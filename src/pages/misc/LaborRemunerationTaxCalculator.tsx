import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  FIXED_DEDUCTION_AMOUNT,
  FIXED_DEDUCTION_THRESHOLD,
  LABOR_TAX_BRACKETS,
  LABOR_TAX_TABLE_VERSION_DATE,
  MAX_LABOR_INCOME_AMOUNT,
  calculateLaborRemunerationTax,
  type LaborDeductionRule,
  type LaborRemunerationTaxErrorCode,
} from '../../lib/laborRemunerationTaxCalculator'
import {
  AlertCircle,
  Calculator,
  Info,
  Layers,
  Receipt,
  Trash2,
} from 'lucide-react'

const QUICK_INCOMES = [3000, 10000, 30000, 80000]

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatNumberTrim(value: number): string {
  if (!Number.isFinite(value)) return '0'
  return String(Number(value.toFixed(2)))
}

export default function LaborRemunerationTaxCalculator() {
  const { language } = useI18n()
  const [income, setIncome] = useState<string>('10000')

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        inputSectionTitle: 'Single-Time Labor Remuneration Income',
        incomeLabel: 'Gross Labor Remuneration Income (CNY)',
        incomePlaceholder: 'e.g. 10000',
        incomeHint: `Single payment up to ¥${MAX_LABOR_INCOME_AMOUNT.toLocaleString('en-US')}. Income ≤ ¥${FIXED_DEDUCTION_THRESHOLD.toLocaleString('en-US')} deducts ¥${FIXED_DEDUCTION_AMOUNT}; income > ¥${FIXED_DEDUCTION_THRESHOLD.toLocaleString('en-US')} deducts 20%.`,
        quickPresets: 'Quick Presets',
        clear: 'Clear',
        copyResult: 'Copy Result',
        emptyHint:
          'Enter a single-time labor remuneration amount to calculate expense deduction, taxable income, withheld IIT, take-home pay, and effective tax rate.',
        cardNetIncome: 'Take-Home Income',
        cardWithheldTax: 'Withheld Income Tax',
        cardEffectiveRate: 'Effective Tax Rate',
        detailTitle: 'Calculation Breakdown',
        labelGrossIncome: 'Gross Remuneration Income',
        labelDeductionRule: 'Expense Deduction Rule',
        labelDeductionAmount: 'Expense Deduction Amount',
        labelTaxableIncome: 'Taxable Income',
        labelBracketRate: 'Withholding Rate & Quick Deduction',
        labelWithheldTax: 'Withheld Income Tax',
        labelNetIncome: 'Take-Home Income (Gross − Tax)',
        labelEffectiveRate: 'Effective Tax Rate',
        deductionRules: {
          fixed_800: `Income ≤ ¥4,000: Fixed ¥800 deduction`,
          rate_20: 'Income > ¥4,000: 20% expense deduction',
        } as Record<LaborDeductionRule, string>,
        exemptNote: 'Gross income ≤ ¥800: taxable income is ¥0.00 (no withholding tax due).',
        tierBadge: (level: number, rate: number, quick: number) =>
          level > 0
            ? `Tier ${level} · ${formatNumberTrim(rate * 100)}% (Quick −¥${formatMoney(quick)})`
            : 'Exempt (0%)',
        tierBreakdownTitle: 'Progressive Withholding Breakdown by Tier',
        colTier: 'Tier',
        colTierRange: 'Taxable Income Range (CNY)',
        colSurcharge: 'Surcharge',
        colRate: 'Withholding Rate',
        colTaxablePart: 'Taxable Amount in Tier',
        colTierTax: 'Tax in Tier',
        colQuick: 'Quick Deduction',
        surchargeLabel: (ratio: number) =>
          ratio === 0 ? 'None' : ratio === 0.5 ? '+50% Surcharge' : '+100% Surcharge',
        tierEmptyNote: 'Taxable income is ¥0.00; no individual income tax is withheld.',
        totalRowLabel: 'Total',
        refTableTitle: `China Labor Remuneration IIT Withholding Rate Table (Schedule II · Effective ${LABOR_TAX_TABLE_VERSION_DATE})`,
        rangeUpTo: (max: number) => `≤ ${max.toLocaleString('en-US')}`,
        rangeBetween: (min: number, max: number) =>
          `${min.toLocaleString('en-US')} – ${max.toLocaleString('en-US')}`,
        rangeOver: (min: number) => `> ${min.toLocaleString('en-US')}`,
        comprehensiveNoteTitle: 'Annual Comprehensive Income Settlement Notice',
        comprehensiveNoteBody:
          'Labor remuneration is part of comprehensive income under China IIT law. This tool calculates single-payment withholding only; during annual IIT settlement, labor remuneration (counted at 80% of gross) is combined with salaries, author remuneration, and royalties to recalculate tax (refund or additional payment applies). Please refer to the latest tax authority regulations.',
        disclaimer: `Calculated based on China Individual Income Tax Law withholding rules for labor remuneration (${LABOR_TAX_TABLE_VERSION_DATE}) for reference only. Subject to the latest regulations issued by tax authorities.`,
        copySummary: (d: {
          gross: string
          deduction: string
          taxable: string
          tax: string
          net: string
          effectiveRate: string
          tierText: string
        }) =>
          [
            `Single Labor Remuneration: ¥${d.gross}`,
            `Expense Deduction: ¥${d.deduction}`,
            `Taxable Income: ¥${d.taxable}`,
            `Withholding Bracket: ${d.tierText}`,
            `Withheld Tax: ¥${d.tax}`,
            `Take-Home Income: ¥${d.net}`,
            `Effective Tax Rate: ${d.effectiveRate}%`,
          ].join('\n'),
        errors: {
          invalid_income: 'Please enter a valid numeric labor remuneration amount.',
          income_non_positive: 'Labor remuneration income must be greater than 0.',
          income_out_of_range: `Labor remuneration income must not exceed ¥${MAX_LABOR_INCOME_AMOUNT.toLocaleString('en-US')}.`,
        } as Record<LaborRemunerationTaxErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        inputSectionTitle: '1回あたりの労務報酬収入',
        incomeLabel: '労務報酬収入（税込前・人民元）',
        incomePlaceholder: '例: 10000',
        incomeHint: `1回あたり上限 ¥${MAX_LABOR_INCOME_AMOUNT.toLocaleString('en-US')}。¥${FIXED_DEDUCTION_THRESHOLD.toLocaleString('en-US')}以下は ¥${FIXED_DEDUCTION_AMOUNT} 控除、¥${FIXED_DEDUCTION_THRESHOLD.toLocaleString('en-US')}超は 20% 控除。`,
        quickPresets: 'よく使う金額',
        clear: 'クリア',
        copyResult: '結果をコピー',
        emptyHint:
          '1回あたりの労務報酬収入を入力すると、経費控除額・課税所得額・源泉徴収税額・手取り額・実質税率を自動計算します。',
        cardNetIncome: '税引後手取り額',
        cardWithheldTax: '源泉徴収税額',
        cardEffectiveRate: '実質税負担率',
        detailTitle: '計算内訳',
        labelGrossIncome: '1回あたり労務報酬収入',
        labelDeductionRule: '経費控除ルール',
        labelDeductionAmount: '経費控除額',
        labelTaxableIncome: '課税所得額',
        labelBracketRate: '適用源泉税率・速算控除額',
        labelWithheldTax: '源泉徴収税額',
        labelNetIncome: '税引後手取り額（収入 − 税額）',
        labelEffectiveRate: '実質税負担率',
        deductionRules: {
          fixed_800: '収入 ≤ ¥4,000：定額 ¥800 控除',
          rate_20: '収入 > ¥4,000：収入の 20% 控除',
        } as Record<LaborDeductionRule, string>,
        exemptNote: '収入が ¥800 以下のため課税所得額は ¥0.00（源泉徴収なし）です。',
        tierBadge: (level: number, rate: number, quick: number) =>
          level > 0
            ? `第${level}段階 · ${formatNumberTrim(rate * 100)}%（速算控除 −¥${formatMoney(quick)}）`
            : '非課税 (0%)',
        tierBreakdownTitle: '累進割増 段階別計算内訳',
        colTier: '段階',
        colTierRange: '課税所得額の範囲（元）',
        colSurcharge: '割増率',
        colRate: '源泉税率',
        colTaxablePart: '段階内の課税所得',
        colTierTax: '段階内の税額',
        colQuick: '速算控除額',
        surchargeLabel: (ratio: number) =>
          ratio === 0 ? '割増なし' : ratio === 0.5 ? '5割増（+50%）' : '10割増（+100%）',
        tierEmptyNote: '課税所得額が ¥0.00 のため、源泉徴収税額はありません。',
        totalRowLabel: '合計',
        refTableTitle: `中国個人所得税 労務報酬所得 源泉徴収税率表（表二 · 施行基準 ${LABOR_TAX_TABLE_VERSION_DATE}）`,
        rangeUpTo: (max: number) => `≤ ${max.toLocaleString('en-US')}`,
        rangeBetween: (min: number, max: number) =>
          `${min.toLocaleString('en-US')} ～ ${max.toLocaleString('en-US')}`,
        rangeOver: (min: number) => `> ${min.toLocaleString('en-US')}`,
        comprehensiveNoteTitle: '総合所得の年度精算（確定申告）に関する注意',
        comprehensiveNoteBody:
          '中国の個人所得税法では労務報酬所得は総合所得に含まれます。本ツールは1回ごとの源泉徴収額のみを試算するもので、年度確定申告（匯算清繳）では給与所得等と合算（労務報酬は収入額の80%を算入）して再計算され、還付または追加納付が行われます。最新規定は税務当局の公式発表をご確認ください。',
        disclaimer: `中国個人所得税法の労務報酬所得源泉徴収ルール（${LABOR_TAX_TABLE_VERSION_DATE}基準）に基づく参考試算です。実際の申告は税務当局の最新規定に従ってください。`,
        copySummary: (d: {
          gross: string
          deduction: string
          taxable: string
          tax: string
          net: string
          effectiveRate: string
          tierText: string
        }) =>
          [
            `1回あたり労務報酬収入: ¥${d.gross}`,
            `経費控除額: ¥${d.deduction}`,
            `課税所得額: ¥${d.taxable}`,
            `適用税率: ${d.tierText}`,
            `源泉徴収税額: ¥${d.tax}`,
            `税引後手取り額: ¥${d.net}`,
            `実質税負担率: ${d.effectiveRate}%`,
          ].join('\n'),
        errors: {
          invalid_income: '有効な数値の労務報酬収入を入力してください。',
          income_non_positive: '労務報酬収入は 0 より大きい値を入力してください。',
          income_out_of_range: `労務報酬収入は ¥${MAX_LABOR_INCOME_AMOUNT.toLocaleString('en-US')} 以下で入力してください。`,
        } as Record<LaborRemunerationTaxErrorCode, string>,
      }
    }

    return {
      inputSectionTitle: '单次劳务报酬输入',
      incomeLabel: '单次劳务报酬税前收入（元）',
      incomePlaceholder: '例如：10000',
      incomeHint: `支持最高 ¥${MAX_LABOR_INCOME_AMOUNT.toLocaleString('en-US')}。收入 ≤ ¥${FIXED_DEDUCTION_THRESHOLD.toLocaleString('en-US')} 减除 ¥${FIXED_DEDUCTION_AMOUNT} 费用；收入 > ¥${FIXED_DEDUCTION_THRESHOLD.toLocaleString('en-US')} 减除 20% 费用。`,
      quickPresets: '常见金额预设',
      clear: '清空',
      copyResult: '复制结果',
      emptyHint:
        '输入单次劳务报酬收入后，将实时计算费用扣除额、应纳税所得额、预扣税额、税后到手收入与实际税负率。',
      cardNetIncome: '税后到手收入',
      cardWithheldTax: '预扣预缴税额',
      cardEffectiveRate: '实际税负率',
      detailTitle: '计税明细',
      labelGrossIncome: '单次劳务报酬收入',
      labelDeductionRule: '费用扣除规则',
      labelDeductionAmount: '费用扣除额',
      labelTaxableIncome: '应纳税所得额',
      labelBracketRate: '适用预扣率与速算扣除数',
      labelWithheldTax: '预扣税额',
      labelNetIncome: '税后到手收入（收入 − 预扣税额）',
      labelEffectiveRate: '实际税负率',
      deductionRules: {
        fixed_800: '收入 ≤ 4,000 元：减除固定费用 800 元',
        rate_20: '收入 > 4,000 元：减除 20% 费用',
      } as Record<LaborDeductionRule, string>,
      exemptNote: '本次收入不超过 800 元，应纳税所得额为 ¥0.00，无需预扣个税。',
      tierBadge: (level: number, rate: number, quick: number) =>
        level > 0
          ? `第 ${level} 档 · ${formatNumberTrim(rate * 100)}%（速算扣除 −¥${formatMoney(quick)}）`
          : '免税 (0%)',
      tierBreakdownTitle: '三级超额累进加征分段明细',
      colTier: '级数',
      colTierRange: '应纳税所得额级距（元）',
      colSurcharge: '加征说明',
      colRate: '预扣率',
      colTaxablePart: '本档应纳税所得额',
      colTierTax: '本档预扣税额',
      colQuick: '速算扣除数',
      surchargeLabel: (ratio: number) =>
        ratio === 0 ? '无加征' : ratio === 0.5 ? '加征五成' : '加征十成',
      tierEmptyNote: '应纳税所得额为 ¥0.00，无需缴纳预扣个税。',
      totalRowLabel: '合计',
      refTableTitle: `个人所得税预扣率表二（劳务报酬所得预扣预缴适用 · ${LABOR_TAX_TABLE_VERSION_DATE} 起施行）`,
      rangeUpTo: (max: number) => `不超过 ${max.toLocaleString('en-US')}`,
      rangeBetween: (min: number, max: number) =>
        `超过 ${min.toLocaleString('en-US')} 至 ${max.toLocaleString('en-US')}`,
      rangeOver: (min: number) => `超过 ${min.toLocaleString('en-US')}`,
      comprehensiveNoteTitle: '年度汇算清缴提示',
      comprehensiveNoteBody:
        '劳务报酬所得属于综合所得，年度汇算清缴时将与工资薪金、稿酬、特许权使用费合并计税（其中劳务报酬以收入减除 20% 费用后的余额并入综合所得，多退少补）。本工具仅计算单次预扣预缴税额，实际纳税金额以税务部门最新规定为准。',
      disclaimer: `按现行《个人所得税法》劳务报酬所得预扣预缴规则（${LABOR_TAX_TABLE_VERSION_DATE}）计算，仅供参考，请以税务部门最新规定及实际申报为准。`,
      copySummary: (d: {
        gross: string
        deduction: string
        taxable: string
        tax: string
        net: string
        effectiveRate: string
        tierText: string
      }) =>
        [
          `单次劳务报酬收入：¥${d.gross}`,
          `费用扣除额：¥${d.deduction}`,
          `应纳税所得额：¥${d.taxable}`,
          `适用预扣档位：${d.tierText}`,
          `预扣税额：¥${d.tax}`,
          `税后到手收入：¥${d.net}`,
          `实际税负率：${d.effectiveRate}%`,
        ].join('\n'),
      errors: {
        invalid_income: '请输入合法的劳务报酬数字金额。',
        income_non_positive: '单次劳务报酬收入必须大于 0 元。',
        income_out_of_range: `单次劳务报酬收入不能超过 ¥${MAX_LABOR_INCOME_AMOUNT.toLocaleString('en-US')}。`,
      } as Record<LaborRemunerationTaxErrorCode, string>,
    }
  }, [language])

  const hasAnyInput = income.trim() !== ''
  const outcome = useMemo(() => calculateLaborRemunerationTax({ income }), [income])

  const copyText = useMemo(() => {
    if (!outcome.ok) return ''
    const d = outcome.data
    return ui.copySummary({
      gross: formatMoney(d.grossIncome),
      deduction: formatMoney(d.deductionAmount),
      taxable: formatMoney(d.taxableIncome),
      tax: formatMoney(d.withheldTax),
      net: formatMoney(d.netIncome),
      effectiveRate: formatNumberTrim(d.effectiveTaxRate),
      tierText: ui.tierBadge(d.bracketLevel, d.taxRate, d.quickDeduction),
    })
  }, [outcome, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Input Card */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
              <Calculator className="w-4 h-4 text-orange-500" />
              {ui.inputSectionTitle}
            </span>
            <div className="flex items-center gap-2">
              {outcome.ok && <CopyButton text={copyText} label={ui.copyResult} />}
              <button
                type="button"
                onClick={() => setIncome('')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {ui.clear}
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            <label
              htmlFor="labor-income-input"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              {ui.incomeLabel}
            </label>
            <input
              id="labor-income-input"
              type="text"
              inputMode="decimal"
              value={income}
              onChange={e => setIncome(e.target.value)}
              placeholder={ui.incomePlaceholder}
              className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400">{ui.incomeHint}</p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {ui.quickPresets}:
              </span>
              {QUICK_INCOMES.map(amount => {
                const active = Number(income.trim()) === amount && income.trim() !== ''
                return (
                  <button
                    key={amount}
                    type="button"
                    onClick={() => setIncome(String(amount))}
                    className={`px-2.5 py-1 rounded-lg border text-xs font-mono transition-colors ${
                      active
                        ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 font-semibold'
                        : 'border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-orange-300 dark:hover:border-orange-700'
                    }`}
                  >
                    ¥{amount.toLocaleString('en-US')}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Validation Errors */}
          {'errors' in outcome && hasAnyInput && (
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
          <div className="space-y-6">
            {/* Summary Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/70 dark:border-emerald-900/50 p-4">
                <div className="text-xs text-emerald-700 dark:text-emerald-400">
                  {ui.cardNetIncome}
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-emerald-700 dark:text-emerald-300">
                  ¥{formatMoney(outcome.data.netIncome)}
                </div>
              </div>
              <div className="rounded-xl bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200/70 dark:border-rose-900/50 p-4">
                <div className="text-xs text-rose-700 dark:text-rose-400">
                  {ui.cardWithheldTax}
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-rose-700 dark:text-rose-300">
                  -¥{formatMoney(outcome.data.withheldTax)}
                </div>
              </div>
              <div className="rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.cardEffectiveRate}
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  {formatNumberTrim(outcome.data.effectiveTaxRate)}%
                </div>
              </div>
            </div>

            {outcome.data.taxableIncome === 0 && (
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3 text-xs sm:text-sm text-emerald-800 dark:text-emerald-200 font-medium">
                {ui.exemptNote}
              </div>
            )}

            {/* Calculation Breakdown Card */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-3">
              <div className="flex items-center gap-2 pb-1">
                <Receipt className="w-4 h-4 text-orange-500" />
                <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  {ui.detailTitle}
                </h2>
              </div>
              <div className="divide-y divide-gray-100 dark:divide-gray-800 text-xs sm:text-sm">
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <span className="text-gray-500 dark:text-gray-400">{ui.labelGrossIncome}</span>
                  <span className="font-mono font-medium text-gray-900 dark:text-gray-100">
                    ¥{formatMoney(outcome.data.grossIncome)}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <span className="text-gray-500 dark:text-gray-400">{ui.labelDeductionRule}</span>
                  <span className="text-right font-medium text-gray-800 dark:text-gray-200">
                    {ui.deductionRules[outcome.data.deductionRule]}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <span className="text-gray-500 dark:text-gray-400">
                    {ui.labelDeductionAmount}
                  </span>
                  <span className="font-mono text-gray-700 dark:text-gray-300">
                    -¥{formatMoney(outcome.data.deductionAmount)}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <span className="text-gray-500 dark:text-gray-400">{ui.labelTaxableIncome}</span>
                  <span className="font-mono font-semibold text-gray-900 dark:text-gray-100">
                    ¥{formatMoney(outcome.data.taxableIncome)}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <span className="text-gray-500 dark:text-gray-400">{ui.labelBracketRate}</span>
                  <span className="font-mono font-medium text-orange-600 dark:text-orange-400 text-right">
                    {ui.tierBadge(
                      outcome.data.bracketLevel,
                      outcome.data.taxRate,
                      outcome.data.quickDeduction
                    )}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <span className="text-gray-500 dark:text-gray-400">{ui.labelWithheldTax}</span>
                  <span className="font-mono font-semibold text-rose-600 dark:text-rose-400">
                    -¥{formatMoney(outcome.data.withheldTax)}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <span className="text-gray-500 dark:text-gray-400">{ui.labelNetIncome}</span>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    ¥{formatMoney(outcome.data.netIncome)}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <span className="text-gray-500 dark:text-gray-400">{ui.labelEffectiveRate}</span>
                  <span className="font-mono font-medium text-gray-900 dark:text-gray-100">
                    {formatNumberTrim(outcome.data.effectiveTaxRate)}%
                  </span>
                </div>
              </div>
            </div>

            {/* Tier-by-Tier Breakdown */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-100 dark:border-gray-800 flex items-center gap-2">
                <Layers className="w-4 h-4 text-orange-500" />
                <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  {ui.tierBreakdownTitle}
                </h2>
              </div>
              {outcome.data.tierBreakdown.length === 0 ? (
                <div className="p-5 text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                  {ui.tierEmptyNote}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs sm:text-sm">
                    <thead className="bg-gray-50 dark:bg-gray-800/60 text-xs text-gray-500 dark:text-gray-400">
                      <tr>
                        <th className="text-left font-medium px-5 py-2.5">{ui.colTier}</th>
                        <th className="text-left font-medium px-4 py-2.5">{ui.colTierRange}</th>
                        <th className="text-left font-medium px-4 py-2.5">{ui.colSurcharge}</th>
                        <th className="text-right font-medium px-4 py-2.5">{ui.colRate}</th>
                        <th className="text-right font-medium px-4 py-2.5">{ui.colTaxablePart}</th>
                        <th className="text-right font-medium px-5 py-2.5">{ui.colTierTax}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800 font-mono">
                      {outcome.data.tierBreakdown.map(item => {
                        const rangeText =
                          item.min === 0
                            ? ui.rangeUpTo(item.max)
                            : !Number.isFinite(item.max)
                              ? ui.rangeOver(item.min)
                              : ui.rangeBetween(item.min, item.max)
                        return (
                          <tr key={item.level}>
                            <td className="px-5 py-2.5">{item.level}</td>
                            <td className="px-4 py-2.5 font-sans">{rangeText}</td>
                            <td className="px-4 py-2.5 font-sans text-gray-600 dark:text-gray-300">
                              {ui.surchargeLabel(item.surchargeRatio)}
                            </td>
                            <td className="px-4 py-2.5 text-right">
                              {formatNumberTrim(item.rate * 100)}%
                            </td>
                            <td className="px-4 py-2.5 text-right">
                              ¥{formatMoney(item.taxablePart)}
                            </td>
                            <td className="px-5 py-2.5 text-right text-rose-600 dark:text-rose-400 font-medium">
                              ¥{formatMoney(item.taxAmount)}
                            </td>
                          </tr>
                        )
                      })}
                      <tr className="bg-gray-50/80 dark:bg-gray-800/40 font-semibold">
                        <td
                          colSpan={4}
                          className="px-5 py-2.5 font-sans text-gray-800 dark:text-gray-200"
                        >
                          {ui.totalRowLabel}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          ¥{formatMoney(outcome.data.taxableIncome)}
                        </td>
                        <td className="px-5 py-2.5 text-right text-rose-600 dark:text-rose-400">
                          ¥{formatMoney(outcome.data.withheldTax)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ) : (
          !hasAnyInput && (
            <div className="rounded-xl border border-dashed border-gray-300 dark:border-gray-700 p-8 text-center text-sm text-gray-500 dark:text-gray-400">
              {ui.emptyHint}
            </div>
          )
        )}

        {/* Comprehensive Income Settlement Notice */}
        <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/25 p-4 text-xs sm:text-sm text-amber-800 dark:text-amber-200 flex items-start gap-2.5">
          <Info className="w-4 h-4 mt-0.5 flex-shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <div className="font-semibold">{ui.comprehensiveNoteTitle}</div>
            <div className="mt-1 leading-relaxed">{ui.comprehensiveNoteBody}</div>
          </div>
        </div>

        {/* Reference Rate Table */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-gray-100 dark:border-gray-800">
            <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
              {ui.refTableTitle}
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-gray-50 dark:bg-gray-800/60 text-gray-500 dark:text-gray-400">
                <tr>
                  <th className="text-left font-medium px-5 py-2">{ui.colTier}</th>
                  <th className="text-left font-medium px-4 py-2">{ui.colTierRange}</th>
                  <th className="text-left font-medium px-4 py-2">{ui.colSurcharge}</th>
                  <th className="text-right font-medium px-4 py-2">{ui.colRate}</th>
                  <th className="text-right font-medium px-5 py-2">{ui.colQuick}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {LABOR_TAX_BRACKETS.map(b => {
                  const isActive = outcome.ok && outcome.data.bracketLevel === b.level
                  const rangeLabel =
                    b.min === 0
                      ? ui.rangeUpTo(b.max)
                      : !Number.isFinite(b.max)
                        ? ui.rangeOver(b.min)
                        : ui.rangeBetween(b.min, b.max)
                  return (
                    <tr
                      key={b.level}
                      className={
                        isActive
                          ? 'bg-orange-50/80 dark:bg-orange-950/30 font-semibold text-orange-700 dark:text-orange-300'
                          : 'text-gray-700 dark:text-gray-300'
                      }
                    >
                      <td className="px-5 py-2 font-mono">{b.level}</td>
                      <td className="px-4 py-2">{rangeLabel}</td>
                      <td className="px-4 py-2">{ui.surchargeLabel(b.surchargeRatio)}</td>
                      <td className="px-4 py-2 text-right font-mono">
                        {formatNumberTrim(b.rate * 100)}%
                      </td>
                      <td className="px-5 py-2 text-right font-mono">
                        ¥{b.quickDeduction.toLocaleString('en-US')}
                      </td>
                    </tr>
                  )
                })}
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
