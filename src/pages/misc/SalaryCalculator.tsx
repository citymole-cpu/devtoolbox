import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  calculateSalary,
  DEFAULT_ITEMIZED_RATES,
  DEFAULT_TAX_THRESHOLD,
  DEFAULT_TOTAL_SOCIAL_RATE,
  MONTHLY_TAX_BRACKETS,
  TAX_TABLE_VERSION_DATE,
  type ItemizedSocialRates,
  type SalaryErrorCode,
  type SocialRateMode,
} from '../../lib/salaryCalculator'
import {
  AlertCircle,
  Calendar,
  Info,
  Receipt,
  ShieldCheck,
  Sliders,
  Trash2,
  Wallet,
} from 'lucide-react'

const QUICK_SALARIES = [5000, 8000, 15000, 30000]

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

export default function SalaryCalculator() {
  const { language } = useI18n()

  const [grossSalary, setGrossSalary] = useState<string>('15000')
  const [socialRateMode, setSocialRateMode] = useState<SocialRateMode>('itemized')
  const [totalSocialRate, setTotalSocialRate] = useState<string>(DEFAULT_TOTAL_SOCIAL_RATE)
  const [itemizedRates, setItemizedRates] = useState<ItemizedSocialRates>({
    ...DEFAULT_ITEMIZED_RATES,
  })
  const [specialDeduction, setSpecialDeduction] = useState<string>('0')
  const [taxThreshold, setTaxThreshold] = useState<string>(String(DEFAULT_TAX_THRESHOLD))

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        inputSectionTitle: 'Salary & Deduction Parameters',
        grossSalaryLabel: 'Monthly Gross Salary (CNY)',
        grossSalaryPlaceholder: 'e.g. 15000',
        quickPresets: 'Common Salary Presets',
        socialRateTitle: 'Social Security & Housing Fund Rate',
        modeTotal: 'Combined Rate',
        modeItemized: 'Itemized Rates',
        totalRateLabel: 'Total Contribution Rate (%)',
        totalRateHint: 'Typical combined employee rate is ~22.5% (8% pension + 2% medical + 0.5% unemployment + 12% housing fund)',
        pensionLabel: 'Pension (%)',
        medicalLabel: 'Medical (%)',
        unemploymentLabel: 'Unemployment (%)',
        housingFundLabel: 'Housing Fund (%)',
        combinedSumLabel: (sum: string) => `Combined rate: ${sum}%`,
        specialDeductionLabel: 'Special Additional Deductions (CNY/mo)',
        specialDeductionHint: 'Total of child education, mortgage/rent, elderly care, etc.',
        taxThresholdLabel: 'Tax Exemption Threshold (CNY/mo)',
        taxThresholdHint: 'Default 5,000 CNY/month under China IIT law',
        clear: 'Clear',
        copyResult: 'Copy Result',
        emptyHint: 'Enter a valid monthly gross salary and deduction settings to see your take-home pay breakdown.',
        kpiNetSalary: 'Take-Home Pay (Net)',
        kpiGrossSalary: 'Gross Salary',
        kpiSocialSecurity: 'Social Security & Fund',
        kpiIncomeTax: 'Income Tax',
        taxBracketBadge: (level: number, rate: number) =>
          level > 0 ? `Tier ${level} · ${formatNumberTrim(rate * 100)}%` : 'Tax-Exempt (0%)',
        proportionTitle: 'Salary Distribution',
        legendNet: 'Take-Home',
        legendSocial: 'Social & Fund',
        legendTax: 'Income Tax',
        payslipTitle: 'Monthly Payslip Breakdown',
        colItem: 'Item',
        colNote: 'Rate / Basis',
        colAmount: 'Amount (CNY)',
        rowGross: 'Monthly Gross Salary',
        rowSocialTotal: 'Social Security & Housing Fund',
        rowPension: 'Pension Insurance',
        rowMedical: 'Medical Insurance',
        rowUnemployment: 'Unemployment Insurance',
        rowHousingFund: 'Housing Provident Fund',
        rowThreshold: 'Tax Exemption Threshold',
        rowSpecial: 'Special Additional Deductions',
        rowTaxable: 'Monthly Taxable Income',
        rowIncomeTax: 'Individual Income Tax',
        rowNet: 'Net Take-Home Salary',
        quickDeductionNote: (rate: number, quick: number) =>
          rate > 0 ? `${formatNumberTrim(rate * 100)}% − quick deduction ${formatMoney(quick)}` : 'Exempt (taxable income ≤ 0)',
        annualTitle: 'Annual Conversion (Monthly × 12)',
        annualGross: 'Annual Gross',
        annualSocial: 'Annual Social & Fund',
        annualTax: 'Annual Income Tax',
        annualNet: 'Annual Take-Home',
        bonusTipTitle: 'Year-End Bonus Tax Tip',
        bonusTipBody:
          'Annual one-time bonuses can be taxed separately (divided by 12 to find the monthly bracket rate and quick deduction) or combined into comprehensive annual income. Compare both methods during annual settlement.',
        bracketTableTitle: `China 7-Tier Monthly IIT Brackets (Effective ${TAX_TABLE_VERSION_DATE})`,
        colTier: 'Tier',
        colRange: 'Monthly Taxable Income (CNY)',
        colRate: 'Rate',
        colQuick: 'Quick Deduction',
        rangeUpTo: (max: number) => `≤ ${max.toLocaleString('en-US')}`,
        rangeBetween: (min: number, max: number) =>
          `${min.toLocaleString('en-US')} – ${max.toLocaleString('en-US')}`,
        rangeOver: (min: number) => `> ${min.toLocaleString('en-US')}`,
        disclaimer: `For reference only; actual payroll depends on your employer's calculation, local contribution base caps, and cumulative withholding rules. Tax table version: ${TAX_TABLE_VERSION_DATE}.`,
        copySummary: (d: {
          gross: string
          social: string
          socialRate: string
          threshold: string
          special: string
          taxable: string
          tax: string
          taxTier: string
          net: string
          netPct: string
          annualGross: string
          annualNet: string
        }) =>
          [
            'Salary Calculator Result (China IIT)',
            `Monthly Gross Salary: ¥${d.gross}`,
            `Social Security & Fund (${d.socialRate}%): -¥${d.social}`,
            `Tax Threshold / Special Deductions: ¥${d.threshold} / ¥${d.special}`,
            `Taxable Income: ¥${d.taxable}`,
            `Individual Income Tax (${d.taxTier}): -¥${d.tax}`,
            `Monthly Take-Home Pay: ¥${d.net} (${d.netPct}%)`,
            `Annual Conversion (×12): Gross ¥${d.annualGross} → Net ¥${d.annualNet}`,
            'Note: For reference only; actual payroll is subject to employer calculation.',
          ].join('\n'),
        errors: {
          invalid_gross_salary: 'Monthly gross salary must be a valid number greater than 0.',
          gross_salary_out_of_range: 'Monthly gross salary exceeds the supported maximum.',
          invalid_social_rate: 'Social security & housing fund rate must be a valid number.',
          social_rate_out_of_range: 'Social security & housing fund rate must be between 0% and 100%.',
          invalid_item_rate: 'Each itemized contribution rate must be a valid number.',
          item_rate_out_of_range: 'Each itemized contribution rate must be between 0% and 100%.',
          total_rate_exceeds_100: 'Total itemized contribution rates cannot exceed 100%.',
          invalid_special_deduction: 'Special additional deductions must be a non-negative number.',
          special_deduction_out_of_range: 'Special additional deductions exceed the supported maximum.',
          invalid_tax_threshold: 'Tax exemption threshold must be a non-negative number.',
          tax_threshold_out_of_range: 'Tax exemption threshold exceeds the supported maximum.',
        } as Record<SalaryErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        inputSectionTitle: '給与・控除条件の設定',
        grossSalaryLabel: '税引前月収（元 / CNY）',
        grossSalaryPlaceholder: '例: 15000',
        quickPresets: 'よく使う月収プリセット',
        socialRateTitle: '社会保険・住宅積立金の負担率',
        modeTotal: '合計率で入力',
        modeItemized: '項目別に入力',
        totalRateLabel: '合計負担率（%）',
        totalRateHint: '一般的な個人負担率の目安は約 22.5%（年金8% + 医療2% + 失業0.5% + 公積金12%）',
        pensionLabel: '養老保険（%）',
        medicalLabel: '医療保険（%）',
        unemploymentLabel: '失業保険（%）',
        housingFundLabel: '住宅公積金（%）',
        combinedSumLabel: (sum: string) => `合計負担率: ${sum}%`,
        specialDeductionLabel: '特別付加控除額（元/月）',
        specialDeductionHint: '子女教育・住宅ローン/家賃・高齢者扶養などの合計',
        taxThresholdLabel: '基礎控除（課税最低限・元/月）',
        taxThresholdHint: '中国個人所得税法の標準は 5,000 元/月',
        clear: 'クリア',
        copyResult: '結果をコピー',
        emptyHint: '有効な税引前月収と控除条件を入力すると、手取り給与と明細がリアルタイム表示されます。',
        kpiNetSalary: '手取り月収（税引後）',
        kpiGrossSalary: '税引前月収',
        kpiSocialSecurity: '社保・公積金控除',
        kpiIncomeTax: '個人所得税',
        taxBracketBadge: (level: number, rate: number) =>
          level > 0 ? `第${level}段階 · ${formatNumberTrim(rate * 100)}%` : '非課税（0%）',
        proportionTitle: '給与内訳の割合',
        legendNet: '手取り',
        legendSocial: '社保・公積金',
        legendTax: '所得税',
        payslipTitle: '給与明細シミュレーション',
        colItem: '項目',
        colNote: '料率・計算根拠',
        colAmount: '金額（元）',
        rowGross: '税引前月収',
        rowSocialTotal: '社会保険・住宅公積金 合計',
        rowPension: '養老保険',
        rowMedical: '医療保険',
        rowUnemployment: '失業保険',
        rowHousingFund: '住宅公積金',
        rowThreshold: '基礎控除（起徴点）',
        rowSpecial: '特別付加控除',
        rowTaxable: '課税所得額',
        rowIncomeTax: '個人所得税',
        rowNet: '差引支給額（手取り）',
        quickDeductionNote: (rate: number, quick: number) =>
          rate > 0 ? `税率 ${formatNumberTrim(rate * 100)}% − 速算控除 ${formatMoney(quick)}` : '課税対象外（課税所得 ≤ 0）',
        annualTitle: '年収換算（月収 × 12）',
        annualGross: '税引前年収',
        annualSocial: '年間社保・公積金',
        annualTax: '年間所得税',
        annualNet: '手取り年収',
        bonusTipTitle: '賞与（年終奨）の課税ヒント',
        bonusTipBody:
          '賞与は「単独課税（賞与÷12で月次税率表を適用）」または「総合所得合算」を選択可能です。年度精算時に有利な方式をご確認ください。',
        bracketTableTitle: `中国 個人所得税 7段階累進税率表（月額換算・${TAX_TABLE_VERSION_DATE} 施行）`,
        colTier: '段階',
        colRange: '月次課税所得額（元）',
        colRate: '税率',
        colQuick: '速算控除額',
        rangeUpTo: (max: number) => `${max.toLocaleString('en-US')} 以下`,
        rangeBetween: (min: number, max: number) =>
          `${min.toLocaleString('en-US')} 超 〜 ${max.toLocaleString('en-US')}`,
        rangeOver: (min: number) => `${min.toLocaleString('en-US')} 超`,
        disclaimer: `本結果は参考試算です。実際の支給額は勤務先の計算・地域の保険料上限・累計源泉徴収方式により異なります。税率表基準日：${TAX_TABLE_VERSION_DATE}。`,
        copySummary: (d: {
          gross: string
          social: string
          socialRate: string
          threshold: string
          special: string
          taxable: string
          tax: string
          taxTier: string
          net: string
          netPct: string
          annualGross: string
          annualNet: string
        }) =>
          [
            '給与手取り計算結果（中国個人所得税）',
            `税引前月収: ¥${d.gross}`,
            `社保・公積金控除（${d.socialRate}%）: -¥${d.social}`,
            `基礎控除 / 特別付加控除: ¥${d.threshold} / ¥${d.special}`,
            `課税所得額: ¥${d.taxable}`,
            `個人所得税（${d.taxTier}）: -¥${d.tax}`,
            `手取り月収: ¥${d.net}（${d.netPct}%）`,
            `年収換算（×12）: 税引前 ¥${d.annualGross} → 手取り ¥${d.annualNet}`,
            '※参考値です。実際は勤務先の給与計算に準拠します。',
          ].join('\n'),
        errors: {
          invalid_gross_salary: '税引前月収は 0 より大きい有効な数値を入力してください。',
          gross_salary_out_of_range: '税引前月収が対応上限を超えています。',
          invalid_social_rate: '社保・公積金の負担率は有効な数値を入力してください。',
          social_rate_out_of_range: '社保・公積金の負担率は 0%〜100% の範囲で入力してください。',
          invalid_item_rate: '各社会保険・公積金の料率は有効な数値を入力してください。',
          item_rate_out_of_range: '各項目別の負担率は 0%〜100% の範囲で入力してください。',
          total_rate_exceeds_100: '項目別負担率の合計は 100% 以下にしてください。',
          invalid_special_deduction: '特別付加控除額は 0 以上の有効な数値を入力してください。',
          special_deduction_out_of_range: '特別付加控除額が対応上限を超えています。',
          invalid_tax_threshold: '基礎控除額は 0 以上の有効な数値を入力してください。',
          tax_threshold_out_of_range: '基礎控除額が対応上限を超えています。',
        } as Record<SalaryErrorCode, string>,
      }
    }

    return {
      inputSectionTitle: '薪资与扣除项设置',
      grossSalaryLabel: '税前月薪（元）',
      grossSalaryPlaceholder: '例如 15000',
      quickPresets: '常用月薪预设',
      socialRateTitle: '社保公积金个人缴纳比例',
      modeTotal: '综合比例',
      modeItemized: '分项比例',
      totalRateLabel: '社保公积金综合比例（%）',
      totalRateHint: '常见个人合计比例约 22.5%（养老 8% + 医疗 2% + 失业 0.5% + 公积金 12%）',
      pensionLabel: '养老保险（%）',
      medicalLabel: '医疗保险（%）',
      unemploymentLabel: '失业保险（%）',
      housingFundLabel: '住房公积金（%）',
      combinedSumLabel: (sum: string) => `分项合计比例：${sum}%`,
      specialDeductionLabel: '专项附加扣除合计（元/月）',
      specialDeductionHint: '子女教育、住房贷款利息/租房、赡养老人、3岁以下婴幼儿照护等合计',
      taxThresholdLabel: '个税起征点（元/月）',
      taxThresholdHint: '现行标准默认 5000 元/月，可按需修改',
      clear: '清空',
      copyResult: '复制结果',
      emptyHint: '请输入有效的税前月薪及扣除参数，实时查看税后到手工资与工资条明细。',
      kpiNetSalary: '税后到手工资',
      kpiGrossSalary: '税前月薪',
      kpiSocialSecurity: '社保公积金扣除',
      kpiIncomeTax: '个人所得税',
      taxBracketBadge: (level: number, rate: number) =>
        level > 0 ? `第 ${level} 档 · ${formatNumberTrim(rate * 100)}%` : '免征个税 (0%)',
      proportionTitle: '税前月薪去向占比',
      legendNet: '税后到手',
      legendSocial: '社保公积金',
      legendTax: '个人所得税',
      payslipTitle: '月度工资条明细',
      colItem: '项目',
      colNote: '比例 / 说明',
      colAmount: '金额（元）',
      rowGross: '税前月薪',
      rowSocialTotal: '社保公积金个人扣除合计',
      rowPension: '养老保险',
      rowMedical: '医疗保险',
      rowUnemployment: '失业保险',
      rowHousingFund: '住房公积金',
      rowThreshold: '个税起征点（免征额）',
      rowSpecial: '专项附加扣除',
      rowTaxable: '应纳税所得额',
      rowIncomeTax: '个人所得税',
      rowNet: '实发税后工资',
      quickDeductionNote: (rate: number, quick: number) =>
        rate > 0 ? `税率 ${formatNumberTrim(rate * 100)}% − 速算扣除数 ${formatMoney(quick)}` : '未达起征点（应纳税所得额 ≤ 0）',
      annualTitle: '年薪换算（月薪 × 12）',
      annualGross: '税前年薪',
      annualSocial: '年度社保公积金',
      annualTax: '年度预估个税',
      annualNet: '年度税后到手',
      bonusTipTitle: '年终奖计税提示',
      bonusTipBody:
        '全年一次性奖金可选择“单独计税”（奖金除以 12 查找月度税率表计算）或“并入综合所得计税”，建议年度汇算清缴时对比两种方式择优申报。',
      bracketTableTitle: `中国个人所得税七级超额累进税率表（月度换算，${TAX_TABLE_VERSION_DATE} 起施行）`,
      colTier: '级数',
      colRange: '月应纳税所得额（元）',
      colRate: '税率',
      colQuick: '速算扣除数',
      rangeUpTo: (max: number) => `不超过 ${max.toLocaleString('en-US')}`,
      rangeBetween: (min: number, max: number) =>
        `超过 ${min.toLocaleString('en-US')} 至 ${max.toLocaleString('en-US')}`,
      rangeOver: (min: number) => `超过 ${min.toLocaleString('en-US')}`,
      disclaimer: `仅供参考，实际以单位核算为准（各地社保基数上下限、大病医疗附加及年度累计预扣法可能带来差异）。税率表版本日期：${TAX_TABLE_VERSION_DATE}。`,
      copySummary: (d: {
        gross: string
        social: string
        socialRate: string
        threshold: string
        special: string
        taxable: string
        tax: string
        taxTier: string
        net: string
        netPct: string
        annualGross: string
        annualNet: string
      }) =>
        [
          '薪资计算器结果（中国个税七级累进）',
          `税前月薪：¥${d.gross}`,
          `社保公积金扣除（${d.socialRate}%）：-¥${d.social}`,
          `起征点 / 专项附加扣除：¥${d.threshold} / ¥${d.special}`,
          `应纳税所得额：¥${d.taxable}`,
          `个人所得税（${d.taxTier}）：-¥${d.tax}`,
          `税后到手工资：¥${d.net}（占比 ${d.netPct}%）`,
          `年薪换算（×12）：税前 ¥${d.annualGross} → 税后 ¥${d.annualNet}`,
          '注：仅供参考，实际以单位核算为准。',
        ].join('\n'),
      errors: {
        invalid_gross_salary: '税前月薪必须是大于 0 的有效数字。',
        gross_salary_out_of_range: '税前月薪超出支持上限。',
        invalid_social_rate: '社保公积金综合比例必须是有效数字。',
        social_rate_out_of_range: '社保公积金综合比例必须在 0% 到 100% 之间。',
        invalid_item_rate: '社保公积金分项比例必须是有效数字。',
        item_rate_out_of_range: '每项社保公积金比例必须在 0% 到 100% 之间。',
        total_rate_exceeds_100: '社保公积金分项比例合计不能超过 100%。',
        invalid_special_deduction: '专项附加扣除额必须是不小于 0 的有效数字。',
        special_deduction_out_of_range: '专项附加扣除额超出支持上限。',
        invalid_tax_threshold: '个税起征点必须是不小于 0 的有效数字。',
        tax_threshold_out_of_range: '个税起征点超出支持上限。',
      } as Record<SalaryErrorCode, string>,
    }
  }, [language])

  const itemizedSum = useMemo(() => {
    const vals = [
      Number(itemizedRates.pension || 0),
      Number(itemizedRates.medical || 0),
      Number(itemizedRates.unemployment || 0),
      Number(itemizedRates.housingFund || 0),
    ]
    if (vals.some(v => !Number.isFinite(v))) return '--'
    return formatNumberTrim(vals.reduce((acc, v) => acc + v, 0))
  }, [itemizedRates])

  const handleModeSwitch = (nextMode: SocialRateMode) => {
    if (nextMode === socialRateMode) return
    if (nextMode === 'total' && itemizedSum !== '--') {
      setTotalSocialRate(itemizedSum)
    }
    setSocialRateMode(nextMode)
  }

  const handleItemizedChange = (field: keyof ItemizedSocialRates, value: string) => {
    setItemizedRates(prev => ({ ...prev, [field]: value }))
  }

  const handleClear = () => {
    setGrossSalary('')
    setSocialRateMode('itemized')
    setTotalSocialRate(DEFAULT_TOTAL_SOCIAL_RATE)
    setItemizedRates({ ...DEFAULT_ITEMIZED_RATES })
    setSpecialDeduction('0')
    setTaxThreshold(String(DEFAULT_TAX_THRESHOLD))
  }

  const hasAnyInput = grossSalary.trim() !== ''

  const outcome = useMemo(
    () =>
      calculateSalary({
        grossSalary,
        socialRateMode,
        totalSocialRate,
        itemizedRates,
        specialDeduction,
        taxThreshold,
      }),
    [grossSalary, socialRateMode, totalSocialRate, itemizedRates, specialDeduction, taxThreshold]
  )

  const copyText = useMemo(() => {
    if (!outcome.ok) return ''
    const d = outcome.data
    return ui.copySummary({
      gross: formatMoney(d.grossSalary),
      social: formatMoney(d.socialSecurityDeduction),
      socialRate: formatNumberTrim(d.effectiveSocialRate),
      threshold: formatMoney(d.taxThreshold),
      special: formatMoney(d.specialDeduction),
      taxable: formatMoney(d.taxableIncome),
      tax: formatMoney(d.incomeTax),
      taxTier: ui.taxBracketBadge(d.taxBracketLevel, d.taxRate),
      net: formatMoney(d.netSalary),
      netPct: formatNumberTrim(d.netPercent),
      annualGross: formatMoney(d.annualGross),
      annualNet: formatMoney(d.annualNet),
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
              {ui.inputSectionTitle}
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

          {/* Gross Salary + Presets */}
          <div className="space-y-2.5">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              {ui.grossSalaryLabel}
            </label>
            <input
              type="number"
              inputMode="decimal"
              step="any"
              min="0"
              value={grossSalary}
              onChange={e => setGrossSalary(e.target.value)}
              placeholder={ui.grossSalaryPlaceholder}
              className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
            />
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {ui.quickPresets}:
              </span>
              {QUICK_SALARIES.map(amount => {
                const active = Number(grossSalary) === amount && grossSalary.trim() !== ''
                return (
                  <button
                    key={amount}
                    type="button"
                    onClick={() => setGrossSalary(String(amount))}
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
          </div>

          {/* Social Security & Housing Fund Rates */}
          <div className="pt-3 border-t border-gray-100 dark:border-gray-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-orange-500" />
                {ui.socialRateTitle}
              </span>
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden text-xs">
                <button
                  type="button"
                  onClick={() => handleModeSwitch('itemized')}
                  className={`px-3 py-1 font-medium transition-colors ${
                    socialRateMode === 'itemized'
                      ? 'bg-orange-500 text-white'
                      : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  {ui.modeItemized}
                </button>
                <button
                  type="button"
                  onClick={() => handleModeSwitch('total')}
                  className={`px-3 py-1 font-medium transition-colors ${
                    socialRateMode === 'total'
                      ? 'bg-orange-500 text-white'
                      : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  {ui.modeTotal}
                </button>
              </div>
            </div>

            {socialRateMode === 'total' ? (
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                  {ui.totalRateLabel}
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.5"
                  min="0"
                  max="100"
                  value={totalSocialRate}
                  onChange={e => setTotalSocialRate(e.target.value)}
                  placeholder="22.5"
                  className="w-full sm:w-64 px-3.5 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400">{ui.totalRateHint}</p>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                      {ui.pensionLabel}
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.5"
                      min="0"
                      max="100"
                      value={itemizedRates.pension}
                      onChange={e => handleItemizedChange('pension', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                      {ui.medicalLabel}
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.5"
                      min="0"
                      max="100"
                      value={itemizedRates.medical}
                      onChange={e => handleItemizedChange('medical', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                      {ui.unemploymentLabel}
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.1"
                      min="0"
                      max="100"
                      value={itemizedRates.unemployment}
                      onChange={e => handleItemizedChange('unemployment', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                      {ui.housingFundLabel}
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="1"
                      min="0"
                      max="100"
                      value={itemizedRates.housingFund}
                      onChange={e => handleItemizedChange('housingFund', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
                    />
                  </div>
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                  {ui.combinedSumLabel(itemizedSum)}
                </div>
              </div>
            )}
          </div>

          {/* Special Additional Deductions & Tax Threshold */}
          <div className="pt-3 border-t border-gray-100 dark:border-gray-800 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-orange-500" />
                {ui.specialDeductionLabel}
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="100"
                min="0"
                value={specialDeduction}
                onChange={e => setSpecialDeduction(e.target.value)}
                placeholder="0"
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {ui.specialDeductionHint}
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.taxThresholdLabel}
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="100"
                min="0"
                value={taxThreshold}
                onChange={e => setTaxThreshold(e.target.value)}
                placeholder="5000"
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {ui.taxThresholdHint}
              </p>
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
          <div className="space-y-5">
            {/* Summary KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 p-4">
                <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  {ui.kpiNetSalary}
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-emerald-700 dark:text-emerald-300">
                  ¥{formatMoney(outcome.data.netSalary)}
                </div>
                <div className="mt-1 text-xs text-emerald-600/90 dark:text-emerald-400/80 font-mono">
                  {formatNumberTrim(outcome.data.netPercent)}%
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.kpiGrossSalary}
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  ¥{formatMoney(outcome.data.grossSalary)}
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 font-mono">100%</div>
              </div>

              <div className="rounded-xl border border-orange-200 dark:border-orange-900/60 bg-orange-50/70 dark:bg-orange-950/30 p-4">
                <div className="text-xs font-medium text-orange-700 dark:text-orange-400">
                  {ui.kpiSocialSecurity}
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-orange-700 dark:text-orange-300">
                  -¥{formatMoney(outcome.data.socialSecurityDeduction)}
                </div>
                <div className="mt-1 text-xs text-orange-600/90 dark:text-orange-400/80 font-mono">
                  {formatNumberTrim(outcome.data.socialSecurityPercent)}%
                </div>
              </div>

              <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 p-4">
                <div className="text-xs font-medium text-rose-700 dark:text-rose-400">
                  {ui.kpiIncomeTax}
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-rose-700 dark:text-rose-300">
                  -¥{formatMoney(outcome.data.incomeTax)}
                </div>
                <div className="mt-1 text-xs text-rose-600/90 dark:text-rose-400/80 font-mono">
                  {ui.taxBracketBadge(outcome.data.taxBracketLevel, outcome.data.taxRate)}
                </div>
              </div>
            </div>

            {/* Proportion Bar Card */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  {ui.proportionTitle}
                </span>
                <div className="flex flex-wrap items-center gap-4 text-xs text-gray-600 dark:text-gray-300">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    {ui.legendNet}: <strong className="font-mono">{formatNumberTrim(outcome.data.netPercent)}%</strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
                    {ui.legendSocial}: <strong className="font-mono">{formatNumberTrim(outcome.data.socialSecurityPercent)}%</strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                    {ui.legendTax}: <strong className="font-mono">{formatNumberTrim(outcome.data.taxPercent)}%</strong>
                  </span>
                </div>
              </div>
              <div className="w-full h-4 rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800 flex">
                {outcome.data.netPercent > 0 && (
                  <div
                    className="h-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${outcome.data.netPercent}%` }}
                    title={`${ui.legendNet}: ${formatNumberTrim(outcome.data.netPercent)}%`}
                  />
                )}
                {outcome.data.socialSecurityPercent > 0 && (
                  <div
                    className="h-full bg-orange-500 transition-all duration-300"
                    style={{ width: `${outcome.data.socialSecurityPercent}%` }}
                    title={`${ui.legendSocial}: ${formatNumberTrim(outcome.data.socialSecurityPercent)}%`}
                  />
                )}
                {outcome.data.taxPercent > 0 && (
                  <div
                    className="h-full bg-rose-500 transition-all duration-300"
                    style={{ width: `${outcome.data.taxPercent}%` }}
                    title={`${ui.legendTax}: ${formatNumberTrim(outcome.data.taxPercent)}%`}
                  />
                )}
              </div>
            </div>

            {/* Payslip Breakdown Table */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-100 dark:border-gray-800 flex items-center gap-2">
                <Receipt className="w-4 h-4 text-orange-500" />
                <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  {ui.payslipTitle}
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-800/60 text-xs text-gray-500 dark:text-gray-400">
                    <tr>
                      <th className="text-left font-medium px-5 py-2.5">{ui.colItem}</th>
                      <th className="text-left font-medium px-4 py-2.5">{ui.colNote}</th>
                      <th className="text-right font-medium px-5 py-2.5">{ui.colAmount}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    <tr>
                      <td className="px-5 py-2.5 font-medium text-gray-900 dark:text-gray-100">
                        {ui.rowGross}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-gray-500 dark:text-gray-400">100%</td>
                      <td className="px-5 py-2.5 text-right font-mono font-semibold text-gray-900 dark:text-gray-100">
                        ¥{formatMoney(outcome.data.grossSalary)}
                      </td>
                    </tr>

                    <tr className="bg-orange-50/40 dark:bg-orange-950/15">
                      <td className="px-5 py-2.5 font-medium text-orange-700 dark:text-orange-300">
                        {ui.rowSocialTotal}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-orange-600/90 dark:text-orange-400/90 font-mono">
                        {formatNumberTrim(outcome.data.effectiveSocialRate)}%
                      </td>
                      <td className="px-5 py-2.5 text-right font-mono font-medium text-orange-700 dark:text-orange-300">
                        -¥{formatMoney(outcome.data.socialSecurityDeduction)}
                      </td>
                    </tr>

                    {outcome.data.itemizedDeductions && (
                      <>
                        <tr className="text-xs text-gray-600 dark:text-gray-400">
                          <td className="pl-9 pr-5 py-2">↳ {ui.rowPension}</td>
                          <td className="px-4 py-2 font-mono">{itemizedRates.pension || '0'}%</td>
                          <td className="px-5 py-2 text-right font-mono">
                            -¥{formatMoney(outcome.data.itemizedDeductions.pension)}
                          </td>
                        </tr>
                        <tr className="text-xs text-gray-600 dark:text-gray-400">
                          <td className="pl-9 pr-5 py-2">↳ {ui.rowMedical}</td>
                          <td className="px-4 py-2 font-mono">{itemizedRates.medical || '0'}%</td>
                          <td className="px-5 py-2 text-right font-mono">
                            -¥{formatMoney(outcome.data.itemizedDeductions.medical)}
                          </td>
                        </tr>
                        <tr className="text-xs text-gray-600 dark:text-gray-400">
                          <td className="pl-9 pr-5 py-2">↳ {ui.rowUnemployment}</td>
                          <td className="px-4 py-2 font-mono">
                            {itemizedRates.unemployment || '0'}%
                          </td>
                          <td className="px-5 py-2 text-right font-mono">
                            -¥{formatMoney(outcome.data.itemizedDeductions.unemployment)}
                          </td>
                        </tr>
                        <tr className="text-xs text-gray-600 dark:text-gray-400">
                          <td className="pl-9 pr-5 py-2">↳ {ui.rowHousingFund}</td>
                          <td className="px-4 py-2 font-mono">
                            {itemizedRates.housingFund || '0'}%
                          </td>
                          <td className="px-5 py-2 text-right font-mono">
                            -¥{formatMoney(outcome.data.itemizedDeductions.housingFund)}
                          </td>
                        </tr>
                      </>
                    )}

                    <tr>
                      <td className="px-5 py-2.5 text-gray-700 dark:text-gray-300">
                        {ui.rowThreshold}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-gray-500 dark:text-gray-400">—</td>
                      <td className="px-5 py-2.5 text-right font-mono text-gray-600 dark:text-gray-400">
                        ¥{formatMoney(outcome.data.taxThreshold)}
                      </td>
                    </tr>

                    <tr>
                      <td className="px-5 py-2.5 text-gray-700 dark:text-gray-300">
                        {ui.rowSpecial}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-gray-500 dark:text-gray-400">—</td>
                      <td className="px-5 py-2.5 text-right font-mono text-gray-600 dark:text-gray-400">
                        ¥{formatMoney(outcome.data.specialDeduction)}
                      </td>
                    </tr>

                    <tr>
                      <td className="px-5 py-2.5 font-medium text-gray-800 dark:text-gray-200">
                        {ui.rowTaxable}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-gray-500 dark:text-gray-400">
                        {ui.taxBracketBadge(outcome.data.taxBracketLevel, outcome.data.taxRate)}
                      </td>
                      <td className="px-5 py-2.5 text-right font-mono font-medium text-gray-800 dark:text-gray-200">
                        ¥{formatMoney(outcome.data.taxableIncome)}
                      </td>
                    </tr>

                    <tr className="bg-rose-50/40 dark:bg-rose-950/15">
                      <td className="px-5 py-2.5 font-medium text-rose-700 dark:text-rose-300">
                        {ui.rowIncomeTax}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-rose-600/90 dark:text-rose-400/90">
                        {ui.quickDeductionNote(outcome.data.taxRate, outcome.data.quickDeduction)}
                      </td>
                      <td className="px-5 py-2.5 text-right font-mono font-medium text-rose-700 dark:text-rose-300">
                        -¥{formatMoney(outcome.data.incomeTax)}
                      </td>
                    </tr>

                    <tr className="bg-emerald-50/60 dark:bg-emerald-950/25">
                      <td className="px-5 py-3 font-bold text-emerald-800 dark:text-emerald-300">
                        {ui.rowNet}
                      </td>
                      <td className="px-4 py-3 text-xs font-mono text-emerald-700 dark:text-emerald-400">
                        {formatNumberTrim(outcome.data.netPercent)}%
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-base font-bold text-emerald-700 dark:text-emerald-300">
                        ¥{formatMoney(outcome.data.netSalary)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Annual Conversion & Year-End Bonus Tip */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-orange-500" />
                <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  {ui.annualTitle}
                </h2>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-3">
                  <div className="text-xs text-gray-500 dark:text-gray-400">{ui.annualGross}</div>
                  <div className="mt-1 text-base font-bold font-mono text-gray-900 dark:text-gray-100">
                    ¥{formatMoney(outcome.data.annualGross)}
                  </div>
                </div>
                <div className="rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-3">
                  <div className="text-xs text-gray-500 dark:text-gray-400">{ui.annualSocial}</div>
                  <div className="mt-1 text-base font-bold font-mono text-orange-600 dark:text-orange-400">
                    -¥{formatMoney(outcome.data.annualSocialSecurity)}
                  </div>
                </div>
                <div className="rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-3">
                  <div className="text-xs text-gray-500 dark:text-gray-400">{ui.annualTax}</div>
                  <div className="mt-1 text-base font-bold font-mono text-rose-600 dark:text-rose-400">
                    -¥{formatMoney(outcome.data.annualTax)}
                  </div>
                </div>
                <div className="rounded-lg border border-emerald-100 dark:border-emerald-900/50 bg-emerald-50/60 dark:bg-emerald-950/20 p-3">
                  <div className="text-xs text-emerald-700 dark:text-emerald-400">
                    {ui.annualNet}
                  </div>
                  <div className="mt-1 text-base font-bold font-mono text-emerald-700 dark:text-emerald-300">
                    ¥{formatMoney(outcome.data.annualNet)}
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/25 p-3.5 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2.5">
                <Info className="w-4 h-4 mt-0.5 flex-shrink-0 text-amber-600 dark:text-amber-400" />
                <div>
                  <span className="font-semibold">{ui.bonusTipTitle}：</span>
                  <span>{ui.bonusTipBody}</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          !hasAnyInput && (
            <div className="rounded-xl border border-dashed border-gray-300 dark:border-gray-700 p-8 text-center text-sm text-gray-500 dark:text-gray-400">
              {ui.emptyHint}
            </div>
          )
        )}

        {/* 7-Tier Tax Bracket Reference Table */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-gray-100 dark:border-gray-800">
            <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
              {ui.bracketTableTitle}
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm">
              <thead className="bg-gray-50 dark:bg-gray-800/60 text-xs text-gray-500 dark:text-gray-400">
                <tr>
                  <th className="text-left font-medium px-5 py-2">{ui.colTier}</th>
                  <th className="text-left font-medium px-4 py-2">{ui.colRange}</th>
                  <th className="text-right font-medium px-4 py-2">{ui.colRate}</th>
                  <th className="text-right font-medium px-5 py-2">{ui.colQuick}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {MONTHLY_TAX_BRACKETS.map(b => {
                  const isActive = outcome.ok && outcome.data.taxBracketLevel === b.level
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
                      <td className="px-4 py-2 font-mono">{rangeLabel}</td>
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
