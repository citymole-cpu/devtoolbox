import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import { MONTHLY_TAX_BRACKETS } from '../../lib/salaryCalculator'
import {
  ANNUAL_BASIC_DEDUCTION,
  ANNUAL_TAX_BRACKETS,
  DEFAULT_SOCIAL_RATE,
  QUICK_BONUS_PRESETS,
  TAX_TABLE_VERSION_DATE,
  calculateYearEndBonus,
  type IncomeInputMode,
  type YearEndBonusErrorCode,
} from '../../lib/yearEndBonusCalculator'
import {
  AlertCircle,
  AlertTriangle,
  Award,
  Calculator,
  CheckCircle2,
  Gift,
  Info,
  Scale,
  Trash2,
} from 'lucide-react'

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

export default function YearEndBonusCalculator() {
  const { language } = useI18n()

  const [bonusAmount, setBonusAmount] = useState<string>('60000')
  const [incomeInputMode, setIncomeInputMode] = useState<IncomeInputMode>('direct')
  const [annualTaxableIncome, setAnnualTaxableIncome] = useState<string>('80000')
  const [monthlySalary, setMonthlySalary] = useState<string>('15000')
  const [socialSecurityRate, setSocialSecurityRate] = useState<string>(DEFAULT_SOCIAL_RATE)
  const [monthlySpecialDeduction, setMonthlySpecialDeduction] = useState<string>('0')

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        inputSectionTitle: 'Year-End Bonus & Income Settings',
        bonusLabel: 'Pre-Tax Year-End Bonus (CNY)',
        bonusPlaceholder: 'e.g. 60000',
        quickPresets: 'Quick Bonus Presets',
        presetLabels: {
          10000: '10k (¥10,000)',
          30000: '30k (¥30,000)',
          60000: '60k (¥60,000)',
          120000: '120k (¥120,000)',
          240000: '240k (¥240,000)',
        } as Record<number, string>,
        incomeSectionTitle: 'Annual Comprehensive Income (Excluding Bonus)',
        modeDirect: 'Direct Taxable Income',
        modeSalary: 'Estimate from Monthly Salary (Optional)',
        annualTaxableLabel: 'Annual Taxable Income (CNY)',
        annualTaxablePlaceholder: 'e.g. 80000',
        annualTaxableHint:
          'Annual taxable income from regular salary = Annual Gross − ¥60,000 basic deduction − Annual Social Security & Housing Fund − Annual Special Additional Deductions.',
        monthlySalaryLabel: 'Monthly Gross Salary (CNY)',
        socialRateLabel: 'Social Security & Fund Rate (%)',
        monthlySpecialLabel: 'Monthly Special Deductions (CNY)',
        estimateFormula: (d: {
          annualGross: string
          annualSocial: string
          basic: string
          annualSpecial: string
          estimated: string
          raw: number
        }) =>
          `Annual Gross ¥${d.annualGross} − Social/Fund ¥${d.annualSocial} − Basic Deduction ¥${d.basic} − Special Deductions ¥${d.annualSpecial} = Estimated Taxable Income ¥${d.estimated}${
            d.raw < 0 ? ` (unused deduction ¥${formatMoney(-d.raw)} can offset combined bonus)` : ''
          }`,
        clear: 'Clear',
        copyResult: 'Copy Result',
        emptyHint:
          'Enter a valid pre-tax year-end bonus and income settings to compare separate taxation vs. combined taxation.',
        betterSeparateTitle: 'Separate Taxation Is More Favorable',
        betterCombinedTitle: 'Combined Taxation Is More Favorable',
        betterEqualTitle: 'Both Methods Yield the Same Tax',
        savingsSubtitle: (savings: string) => `Saves ¥${savings} in individual income tax`,
        equalSubtitle: 'No tax difference between separate and combined taxation under current inputs',
        cliffWarningTitle: 'Tax Cliff Alert (Separate Taxation)',
        cliffWarningBody: (d: {
          bonus: string
          threshold: string
          maxInefficient: string
          netNow: string
          netAtThreshold: string
        }) =>
          `Your bonus (¥${d.bonus}) falls in the cliff zone (¥${d.threshold} – ¥${d.maxInefficient}). Under separate taxation, take-home pay is ¥${d.netNow}, which is lower than ¥${d.netAtThreshold} at a ¥${d.threshold} bonus.`,
        recommendedBadge: 'Recommended',
        tieBadge: 'Same Tax',
        separateTitle: 'Method A: Separate Taxation',
        separateSubtitle: 'Bonus ÷ 12 against monthly tax brackets',
        combinedTitle: 'Method B: Combined into Comprehensive Income',
        combinedSubtitle: 'Added to annual taxable income under 7-tier annual brackets',
        labelNetBonus: 'Take-Home Bonus (Net)',
        labelTaxAmount: 'Income Tax',
        labelEffectiveRate: 'Effective Tax Rate',
        labelMonthlyEquiv: 'Bonus ÷ 12 Equivalent',
        labelAppliedBracket: 'Applied Bracket',
        labelFormula: 'Formula',
        tierBadge: (level: number, rate: number) =>
          level > 0 ? `Tier ${level} · ${formatNumberTrim(rate * 100)}%` : 'Tax-Exempt (0%)',
        separateFormula: (bonus: string, rate: string, quick: string) =>
          `¥${bonus} × ${rate}% − ¥${quick}`,
        labelBeforeCombined: 'Taxable Income Before Bonus',
        labelTaxBefore: 'Tax Before Bonus',
        labelAfterCombined: 'Taxable Income After Bonus',
        labelTaxAfter: 'Total Annual Tax After Bonus',
        labelUnusedOffset: 'Unused Basic Deduction Offset',
        labelCombinedFormula: 'Incremental Tax on Bonus',
        combinedFormulaText: (afterTax: string, beforeTax: string) =>
          `¥${afterTax} − ¥${beforeTax}`,
        compareTableTitle: 'Side-by-Side Comparison',
        colMetric: 'Metric',
        colSeparate: 'Separate Taxation',
        colCombined: 'Combined Taxation',
        colDiff: 'Difference (A vs B)',
        metricGross: 'Pre-Tax Bonus',
        metricTax: 'Income Tax',
        metricNet: 'Net Take-Home Bonus',
        metricRate: 'Effective Tax Rate',
        refTableTitle: `China 7-Tier IIT Reference Tables (Current Reference · Effective ${TAX_TABLE_VERSION_DATE})`,
        monthlyRefTitle: 'Monthly Brackets (Used for Separate Bonus ÷ 12)',
        annualRefTitle: 'Annual Comprehensive Brackets (Used for Combined Income)',
        colTier: 'Tier',
        colRange: 'Taxable Income (CNY)',
        colRate: 'Rate',
        colQuick: 'Quick Deduction',
        rangeUpTo: (max: number) => `≤ ${max.toLocaleString('en-US')}`,
        rangeBetween: (min: number, max: number) =>
          `${min.toLocaleString('en-US')} – ${max.toLocaleString('en-US')}`,
        rangeOver: (min: number) => `> ${min.toLocaleString('en-US')}`,
        disclaimer: `Tax brackets shown are current reference values (${TAX_TABLE_VERSION_DATE}) and are for estimation only. Please refer to the latest official regulations from the tax authorities and your final annual IIT settlement.`,
        copySummary: (d: {
          bonus: string
          baseIncome: string
          sepNet: string
          sepTax: string
          sepRate: string
          combNet: string
          combTax: string
          combRate: string
          conclusion: string
        }) =>
          [
            'Year-End Bonus Tax Comparison (China IIT)',
            `Pre-Tax Bonus: ¥${d.bonus}`,
            `Annual Taxable Income (Excl. Bonus): ¥${d.baseIncome}`,
            `[Separate Taxation] Tax: ¥${d.sepTax} (${d.sepRate}%) | Net: ¥${d.sepNet}`,
            `[Combined Taxation] Tax: ¥${d.combTax} (${d.combRate}%) | Net: ¥${d.combNet}`,
            `Recommendation: ${d.conclusion}`,
            'Note: Tax brackets are current reference values; subject to latest tax authority rules.',
          ].join('\n'),
        errors: {
          invalid_bonus_amount: 'Pre-tax year-end bonus must be a valid number greater than 0.',
          bonus_out_of_range: 'Pre-tax year-end bonus exceeds the supported maximum (100,000,000).',
          invalid_annual_taxable_income: 'Annual taxable income must be a non-negative number.',
          annual_taxable_out_of_range: 'Annual taxable income exceeds the supported maximum.',
          invalid_monthly_salary: 'Monthly gross salary must be a non-negative number.',
          monthly_salary_out_of_range: 'Monthly gross salary exceeds the supported maximum.',
          invalid_social_rate: 'Social security & housing fund rate must be a valid number.',
          social_rate_out_of_range: 'Social security & housing fund rate must be between 0% and 100%.',
          invalid_monthly_special: 'Monthly special deductions must be a non-negative number.',
          monthly_special_out_of_range: 'Monthly special deductions exceed the supported maximum.',
        } as Record<YearEndBonusErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        inputSectionTitle: '賞与・総合所得条件の設定',
        bonusLabel: '税引前賞与（年終奨・元 / CNY）',
        bonusPlaceholder: '例: 60000',
        quickPresets: 'よく使う賞与プリセット',
        presetLabels: {
          10000: '1万元',
          30000: '3万元',
          60000: '6万元',
          120000: '12万元',
          240000: '24万元',
        } as Record<number, string>,
        incomeSectionTitle: '年間総合課税所得（賞与を除く）',
        modeDirect: '年間課税所得を直接入力',
        modeSalary: '月収から簡易試算（任意）',
        annualTaxableLabel: '年間課税所得額（元 / CNY）',
        annualTaxablePlaceholder: '例: 80000',
        annualTaxableHint:
          '通常の給与等に係る年間課税所得 ＝ 年収 − 基礎控除 60,000 元 − 年間社保・公積金 − 年間特別付加控除。',
        monthlySalaryLabel: '税引前月収（元）',
        socialRateLabel: '社保・公積金負担率（%）',
        monthlySpecialLabel: '月次特別付加控除（元）',
        estimateFormula: (d: {
          annualGross: string
          annualSocial: string
          basic: string
          annualSpecial: string
          estimated: string
          raw: number
        }) =>
          `年収 ¥${d.annualGross} − 社保・公積金 ¥${d.annualSocial} − 基礎控除 ¥${d.basic} − 特別付加控除 ¥${d.annualSpecial} ＝ 推定年間課税所得 ¥${d.estimated}${
            d.raw < 0 ? `（未消化控除額 ¥${formatMoney(-d.raw)} は合算時に賞与から控除可能）` : ''
          }`,
        clear: 'クリア',
        copyResult: '結果をコピー',
        emptyHint:
          '有効な税引前賞与と所得条件を入力すると、単独課税と総合所得合算の税額・手取り比較がリアルタイム表示されます。',
        betterSeparateTitle: '「単独課税」のほうが有利です',
        betterCombinedTitle: '「総合所得合算」のほうが有利です',
        betterEqualTitle: 'どちらの方式でも税額は同じです',
        savingsSubtitle: (savings: string) => `節税額：¥${savings}`,
        equalSubtitle: '現在の条件では単独課税と合算課税の所得税額は同一です',
        cliffWarningTitle: '税率急増区間（手取り逆転）注意',
        cliffWarningBody: (d: {
          bonus: string
          threshold: string
          maxInefficient: string
          netNow: string
          netAtThreshold: string
        }) =>
          `賞与 ¥${d.bonus} は単独課税の逆転区間（¥${d.threshold} 超〜¥${d.maxInefficient}）に該当します。手取りは ¥${d.netNow} となり、¥${d.threshold} 支給時の手取り（¥${d.netAtThreshold}）を下回ります。`,
        recommendedBadge: 'おすすめ',
        tieBadge: '同額',
        separateTitle: '方式 A：単独課税',
        separateSubtitle: '賞与 ÷ 12 の金額で月次税率表を適用',
        combinedTitle: '方式 B：総合所得に合算',
        combinedSubtitle: '年間給与所得に合算し年度7段階累進税率を適用',
        labelNetBonus: '税引後手取り額',
        labelTaxAmount: '個人所得税額',
        labelEffectiveRate: '実質税率',
        labelMonthlyEquiv: '賞与 ÷ 12 換算額',
        labelAppliedBracket: '適用税率区分',
        labelFormula: '計算式',
        tierBadge: (level: number, rate: number) =>
          level > 0 ? `第${level}段階 · ${formatNumberTrim(rate * 100)}%` : '非課税（0%）',
        separateFormula: (bonus: string, rate: string, quick: string) =>
          `¥${bonus} × ${rate}% − ¥${quick}`,
        labelBeforeCombined: '合算前の課税所得',
        labelTaxBefore: '合算前の年間税額',
        labelAfterCombined: '合算後の総課税所得',
        labelTaxAfter: '合算後の年間総税額',
        labelUnusedOffset: '未消化控除による相殺額',
        labelCombinedFormula: '賞与分の追加税額',
        combinedFormulaText: (afterTax: string, beforeTax: string) =>
          `¥${afterTax} − ¥${beforeTax}`,
        compareTableTitle: '2方式の比較一覧',
        colMetric: '項目',
        colSeparate: '単独課税',
        colCombined: '総合所得合算',
        colDiff: '差額（A vs B）',
        metricGross: '税引前賞与',
        metricTax: '所得税額',
        metricNet: '手取り金額',
        metricRate: '実質税率',
        refTableTitle: `中国個人所得税 7段階累進税率表（現行参考値・${TAX_TABLE_VERSION_DATE} 施行）`,
        monthlyRefTitle: '月次換算税率表（単独課税：賞与÷12 に適用）',
        annualRefTitle: '年度総合所得 税率表（総合所得合算に適用）',
        colTier: '段階',
        colRange: '課税所得額（元）',
        colRate: '税率',
        colQuick: '速算控除額',
        rangeUpTo: (max: number) => `${max.toLocaleString('en-US')} 以下`,
        rangeBetween: (min: number, max: number) =>
          `${min.toLocaleString('en-US')} 超 〜 ${max.toLocaleString('en-US')}`,
        rangeOver: (min: number) => `${min.toLocaleString('en-US')} 超`,
        disclaimer: `表示の税率表は現行の参考値（${TAX_TABLE_VERSION_DATE} 施行）です。実際の課税は税務当局の最新規定および年末確定申告（匯算清繳）に準拠します。`,
        copySummary: (d: {
          bonus: string
          baseIncome: string
          sepNet: string
          sepTax: string
          sepRate: string
          combNet: string
          combTax: string
          combRate: string
          conclusion: string
        }) =>
          [
            '賞与（年終奨）所得税比較結果（中国個人所得税）',
            `税引前賞与: ¥${d.bonus}`,
            `年間課税所得（賞与除く）: ¥${d.baseIncome}`,
            `【単独課税】税額 ¥${d.sepTax}（実質 ${d.sepRate}%）｜手取り ¥${d.sepNet}`,
            `【総合合算】税額 ¥${d.combTax}（実質 ${d.combRate}%）｜手取り ¥${d.combNet}`,
            `比較結論: ${d.conclusion}`,
            '※税率表は現行の参考値です。最新規定は税務当局の案内をご確認ください。',
          ].join('\n'),
        errors: {
          invalid_bonus_amount: '税引前賞与は 0 より大きい有効な数値を入力してください。',
          bonus_out_of_range: '税引前賞与が対応上限（1億元）を超えています。',
          invalid_annual_taxable_income: '年間課税所得額は 0 以上の有効な数値を入力してください。',
          annual_taxable_out_of_range: '年間課税所得額が対応上限を超えています。',
          invalid_monthly_salary: '税引前月収は 0 以上の有効な数値を入力してください。',
          monthly_salary_out_of_range: '税引前月収が対応上限を超えています。',
          invalid_social_rate: '社保・公積金負担率は有効な数値を入力してください。',
          social_rate_out_of_range: '社保・公積金負担率は 0%〜100% の範囲で入力してください。',
          invalid_monthly_special: '月次特別付加控除は 0 以上の有効な数値を入力してください。',
          monthly_special_out_of_range: '月次特別付加控除が対応上限を超えています。',
        } as Record<YearEndBonusErrorCode, string>,
      }
    }

    return {
      inputSectionTitle: '年终奖与综合所得参数设置',
      bonusLabel: '年终奖税前金额（元）',
      bonusPlaceholder: '例如 60000',
      quickPresets: '常用年终奖金额快捷选择',
      presetLabels: {
        10000: '1 万',
        30000: '3 万',
        60000: '6 万',
        120000: '12 万',
        240000: '24 万',
      } as Record<number, string>,
      incomeSectionTitle: '全年综合所得（不含年终奖，用于“并入综合所得”对比）',
      modeDirect: '直接输入全年应纳税所得额',
      modeSalary: '按月薪辅助估算（可选）',
      annualTaxableLabel: '全年应纳税所得额（不含年终奖，元）',
      annualTaxablePlaceholder: '例如 80000',
      annualTaxableHint:
        '全年应纳税所得额 = 全年税前工资 − 60,000 元减除费用 − 全年五险一金个人部分 − 全年专项附加扣除（若为负可填 0 或切换月薪估算）。',
      monthlySalaryLabel: '税前月薪（元）',
      socialRateLabel: '社保公积金个人比例（%）',
      monthlySpecialLabel: '月度专项附加扣除（元/月）',
      estimateFormula: (d: {
        annualGross: string
        annualSocial: string
        basic: string
        annualSpecial: string
        estimated: string
        raw: number
      }) =>
        `年薪 ¥${d.annualGross} − 年社保公积金 ¥${d.annualSocial} − 减除费用 ¥${d.basic} − 年专项附加扣除 ¥${d.annualSpecial} = 估算全年应纳税所得额 ¥${d.estimated}${
          d.raw < 0 ? `（含未用足减除费用 ¥${formatMoney(-d.raw)}，并入计税时可先抵扣年终奖）` : ''
        }`,
      clear: '清空',
      copyResult: '复制结果',
      emptyHint:
        '请输入有效的年终奖税前金额与综合所得参数，实时对比“单独计税”与“并入综合所得”两种方式。',
      betterSeparateTitle: '建议选择：单独计税更划算',
      betterCombinedTitle: '建议选择：并入综合所得更划算',
      betterEqualTitle: '两种计税方式税额相同',
      savingsSubtitle: (savings: string) => `相比另一种方式预计节税 ¥${savings}`,
      equalSubtitle: '当前输入条件下，单独计税与并入综合所得个税金额一致',
      cliffWarningTitle: '年终奖临界点“多发少得”提醒（单独计税）',
      cliffWarningBody: (d: {
        bonus: string
        threshold: string
        maxInefficient: string
        netNow: string
        netAtThreshold: string
      }) =>
        `当前年终奖 ¥${d.bonus} 落在单独计税无效区间（¥${d.threshold} 至 ¥${d.maxInefficient}），税后到手 ¥${d.netNow} 反而低于发 ¥${d.threshold} 时的税后到手 ¥${d.netAtThreshold}。`,
      recommendedBadge: '更划算',
      tieBadge: '税额相同',
      separateTitle: '方式一：单独计税',
      separateSubtitle: '年终奖 ÷ 12 查找月度税率表计税',
      combinedTitle: '方式二：并入综合所得',
      combinedSubtitle: '与全年应纳税所得额合并，按七级超额累进税率计税',
      labelNetBonus: '税后到手金额',
      labelTaxAmount: '应纳税额',
      labelEffectiveRate: '实际税率',
      labelMonthlyEquiv: '月均折算（奖金 ÷ 12）',
      labelAppliedBracket: '适用税率档位',
      labelFormula: '计税公式',
      tierBadge: (level: number, rate: number) =>
        level > 0 ? `第 ${level} 档 · ${formatNumberTrim(rate * 100)}%` : '免征个税 (0%)',
      separateFormula: (bonus: string, rate: string, quick: string) =>
        `¥${bonus} × ${rate}% − ¥${quick}`,
      labelBeforeCombined: '合并前年终奖外应纳税所得额',
      labelTaxBefore: '合并前综合所得个税',
      labelAfterCombined: '合并后全年总应纳税所得额',
      labelTaxAfter: '合并后全年总个税',
      labelUnusedOffset: '未用足基本减除费用抵扣',
      labelCombinedFormula: '年终奖对应增量个税',
      combinedFormulaText: (afterTax: string, beforeTax: string) =>
        `¥${afterTax} − ¥${beforeTax}`,
      compareTableTitle: '两种计税方式明细对比',
      colMetric: '对比指标',
      colSeparate: '单独计税',
      colCombined: '并入综合所得',
      colDiff: '差额（单独 vs 合并）',
      metricGross: '年终奖税前金额',
      metricTax: '应纳个人所得税',
      metricNet: '税后到手金额',
      metricRate: '实际税率',
      refTableTitle: `中国个人所得税七级超额累进税率表（现行参考值 · ${TAX_TABLE_VERSION_DATE} 起施行）`,
      monthlyRefTitle: '按月换算后税率表（单独计税：年终奖 ÷ 12 适用）',
      annualRefTitle: '综合所得年度税率表（并入综合所得适用）',
      colTier: '级数',
      colRange: '应纳税所得额（元）',
      colRate: '税率',
      colQuick: '速算扣除数',
      rangeUpTo: (max: number) => `不超过 ${max.toLocaleString('en-US')}`,
      rangeBetween: (min: number, max: number) =>
        `超过 ${min.toLocaleString('en-US')} 至 ${max.toLocaleString('en-US')}`,
      rangeOver: (min: number) => `超过 ${min.toLocaleString('en-US')}`,
      disclaimer: `页面所列税率表为现行个人所得税法参考值（${TAX_TABLE_VERSION_DATE} 起施行），计算结果仅供参考，实际计税与汇算清缴请以税务部门最新规定及单位核算为准。`,
      copySummary: (d: {
        bonus: string
        baseIncome: string
        sepNet: string
        sepTax: string
        sepRate: string
        combNet: string
        combTax: string
        combRate: string
        conclusion: string
      }) =>
        [
          '年终奖个税对比计算结果',
          `年终奖税前金额：¥${d.bonus}`,
          `全年应纳税所得额（不含年终奖）：¥${d.baseIncome}`,
          `【单独计税】个税 ¥${d.sepTax}（实际税率 ${d.sepRate}%）｜到手 ¥${d.sepNet}`,
          `【并入综合所得】个税 ¥${d.combTax}（实际税率 ${d.combRate}%）｜到手 ¥${d.combNet}`,
          `对比结论：${d.conclusion}`,
          '注：税率表为现行参考值，实际以税务部门最新规定为准。',
        ].join('\n'),
      errors: {
        invalid_bonus_amount: '年终奖税前金额必须是大于 0 的有效数字。',
        bonus_out_of_range: '年终奖税前金额超出支持上限（1 亿元）。',
        invalid_annual_taxable_income: '全年应纳税所得额必须是不小于 0 的有效数字。',
        annual_taxable_out_of_range: '全年应纳税所得额超出支持上限。',
        invalid_monthly_salary: '税前月薪必须是不小于 0 的有效数字。',
        monthly_salary_out_of_range: '税前月薪超出支持上限。',
        invalid_social_rate: '社保公积金比例必须是有效数字。',
        social_rate_out_of_range: '社保公积金比例必须在 0% 到 100% 之间。',
        invalid_monthly_special: '月度专项附加扣除必须是不小于 0 的有效数字。',
        monthly_special_out_of_range: '月度专项附加扣除超出支持上限。',
      } as Record<YearEndBonusErrorCode, string>,
    }
  }, [language])

  const handleClear = () => {
    setBonusAmount('')
    setIncomeInputMode('direct')
    setAnnualTaxableIncome('0')
    setMonthlySalary('0')
    setSocialSecurityRate(DEFAULT_SOCIAL_RATE)
    setMonthlySpecialDeduction('0')
  }

  const hasAnyInput = bonusAmount.trim() !== ''

  const outcome = useMemo(
    () =>
      calculateYearEndBonus({
        bonusAmount,
        incomeInputMode,
        annualTaxableIncome,
        monthlySalary,
        socialSecurityRate,
        monthlySpecialDeduction,
      }),
    [
      bonusAmount,
      incomeInputMode,
      annualTaxableIncome,
      monthlySalary,
      socialSecurityRate,
      monthlySpecialDeduction,
    ]
  )

  const copyText = useMemo(() => {
    if (!outcome.ok) return ''
    const d = outcome.data
    const conclusion =
      d.betterMethod === 'separate'
        ? `${ui.betterSeparateTitle}（${ui.savingsSubtitle(formatMoney(d.taxSavings))}）`
        : d.betterMethod === 'combined'
          ? `${ui.betterCombinedTitle}（${ui.savingsSubtitle(formatMoney(d.taxSavings))}）`
          : ui.betterEqualTitle
    return ui.copySummary({
      bonus: formatMoney(d.bonusAmount),
      baseIncome: formatMoney(d.combined.baseTaxableIncome),
      sepNet: formatMoney(d.separate.netBonus),
      sepTax: formatMoney(d.separate.tax),
      sepRate: formatNumberTrim(d.separate.effectiveTaxRate),
      combNet: formatMoney(d.combined.netBonus),
      combTax: formatMoney(d.combined.tax),
      combRate: formatNumberTrim(d.combined.effectiveTaxRate),
      conclusion,
    })
  }, [outcome, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Input Card */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-5">
          {/* Header & Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
              <Gift className="w-4 h-4 text-orange-500" />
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

          {/* Pre-tax Bonus Input + Quick Presets */}
          <div className="space-y-2.5">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              {ui.bonusLabel}
            </label>
            <input
              type="number"
              inputMode="decimal"
              step="any"
              min="0"
              value={bonusAmount}
              onChange={e => setBonusAmount(e.target.value)}
              placeholder={ui.bonusPlaceholder}
              className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
            />
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {ui.quickPresets}:
              </span>
              {QUICK_BONUS_PRESETS.map(amount => {
                const active = Number(bonusAmount) === amount && bonusAmount.trim() !== ''
                return (
                  <button
                    key={amount}
                    type="button"
                    onClick={() => setBonusAmount(String(amount))}
                    className={`px-3 py-1 rounded-lg border text-xs font-medium transition-colors ${
                      active
                        ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400'
                        : 'border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-orange-300 dark:hover:border-orange-700'
                    }`}
                  >
                    {ui.presetLabels[amount] ?? `¥${amount.toLocaleString('en-US')}`}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Comprehensive Income Input / Optional Monthly Salary Estimator */}
          <div className="pt-3 border-t border-gray-100 dark:border-gray-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                <Calculator className="w-4 h-4 text-orange-500" />
                {ui.incomeSectionTitle}
              </span>
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden text-xs">
                <button
                  type="button"
                  onClick={() => setIncomeInputMode('direct')}
                  className={`px-3 py-1 font-medium transition-colors ${
                    incomeInputMode === 'direct'
                      ? 'bg-orange-500 text-white'
                      : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  {ui.modeDirect}
                </button>
                <button
                  type="button"
                  onClick={() => setIncomeInputMode('salary')}
                  className={`px-3 py-1 font-medium transition-colors ${
                    incomeInputMode === 'salary'
                      ? 'bg-orange-500 text-white'
                      : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  {ui.modeSalary}
                </button>
              </div>
            </div>

            {incomeInputMode === 'direct' ? (
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                  {ui.annualTaxableLabel}
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="any"
                  min="0"
                  value={annualTaxableIncome}
                  onChange={e => setAnnualTaxableIncome(e.target.value)}
                  placeholder={ui.annualTaxablePlaceholder}
                  className="w-full sm:w-80 px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400">{ui.annualTaxableHint}</p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                      {ui.monthlySalaryLabel}
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="any"
                      min="0"
                      value={monthlySalary}
                      onChange={e => setMonthlySalary(e.target.value)}
                      placeholder="15000"
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                      {ui.socialRateLabel}
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.5"
                      min="0"
                      max="100"
                      value={socialSecurityRate}
                      onChange={e => setSocialSecurityRate(e.target.value)}
                      placeholder="22.5"
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                      {ui.monthlySpecialLabel}
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="100"
                      min="0"
                      value={monthlySpecialDeduction}
                      onChange={e => setMonthlySpecialDeduction(e.target.value)}
                      placeholder="0"
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
                    />
                  </div>
                </div>
                {outcome.ok && outcome.data.salaryEstimate && (
                  <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 px-3.5 py-2 text-xs text-gray-600 dark:text-gray-300 font-mono">
                    {ui.estimateFormula({
                      annualGross: formatMoney(outcome.data.salaryEstimate.annualGrossSalary),
                      annualSocial: formatMoney(outcome.data.salaryEstimate.annualSocialSecurity),
                      basic: ANNUAL_BASIC_DEDUCTION.toLocaleString('en-US'),
                      annualSpecial: formatMoney(outcome.data.salaryEstimate.annualSpecialDeduction),
                      estimated: formatMoney(outcome.data.salaryEstimate.estimatedTaxableIncome),
                      raw: outcome.data.salaryEstimate.rawComprehensiveNet,
                    })}
                  </div>
                )}
              </div>
            )}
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
            {/* Winner Banner */}
            <div
              className={`rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
                outcome.data.betterMethod === 'equal'
                  ? 'border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/30 text-blue-800 dark:text-blue-200'
                  : 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200'
              }`}
            >
              <div className="flex items-center gap-3">
                <Award className="w-6 h-6 flex-shrink-0" />
                <div>
                  <div className="text-sm font-bold">
                    {outcome.data.betterMethod === 'separate'
                      ? ui.betterSeparateTitle
                      : outcome.data.betterMethod === 'combined'
                        ? ui.betterCombinedTitle
                        : ui.betterEqualTitle}
                  </div>
                  <div className="text-xs opacity-90 mt-0.5">
                    {outcome.data.betterMethod === 'equal'
                      ? ui.equalSubtitle
                      : ui.savingsSubtitle(formatMoney(outcome.data.taxSavings))}
                  </div>
                </div>
              </div>
              {outcome.data.betterMethod !== 'equal' && (
                <div className="text-right font-mono">
                  <div className="text-lg font-bold">
                    +¥{formatMoney(outcome.data.taxSavings)}
                  </div>
                </div>
              )}
            </div>

            {/* Cliff Warning Alert */}
            {outcome.data.separate.cliffWarning && (
              <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/80 dark:bg-amber-950/30 p-4 text-xs sm:text-sm text-amber-800 dark:text-amber-200 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0 text-amber-600 dark:text-amber-400" />
                <div>
                  <div className="font-semibold">{ui.cliffWarningTitle}</div>
                  <div className="mt-0.5">
                    {ui.cliffWarningBody({
                      bonus: formatMoney(outcome.data.bonusAmount),
                      threshold: formatMoney(outcome.data.separate.cliffWarning.threshold),
                      maxInefficient: formatMoney(
                        outcome.data.separate.cliffWarning.maxInefficient
                      ),
                      netNow: formatMoney(outcome.data.separate.netBonus),
                      netAtThreshold: formatMoney(
                        outcome.data.separate.cliffWarning.netAtThreshold
                      ),
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Side-by-Side Comparison Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Separate Taxation Card */}
              <div
                className={`rounded-xl border bg-white dark:bg-gray-900 p-5 space-y-4 transition-colors ${
                  outcome.data.betterMethod === 'separate'
                    ? 'border-emerald-400 dark:border-emerald-600 ring-1 ring-emerald-500/20'
                    : 'border-gray-200 dark:border-gray-800'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-gray-900 dark:text-gray-100">
                      {ui.separateTitle}
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      {ui.separateSubtitle}
                    </p>
                  </div>
                  {outcome.data.betterMethod === 'separate' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {ui.recommendedBadge}
                    </span>
                  )}
                  {outcome.data.betterMethod === 'equal' && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
                      {ui.tieBadge}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-3 sm:col-span-1 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/70 dark:border-emerald-900/50 p-3">
                    <div className="text-xs text-emerald-700 dark:text-emerald-400">
                      {ui.labelNetBonus}
                    </div>
                    <div className="mt-1 text-lg font-bold font-mono text-emerald-700 dark:text-emerald-300">
                      ¥{formatMoney(outcome.data.separate.netBonus)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200/70 dark:border-rose-900/50 p-3">
                    <div className="text-xs text-rose-700 dark:text-rose-400">
                      {ui.labelTaxAmount}
                    </div>
                    <div className="mt-1 text-lg font-bold font-mono text-rose-700 dark:text-rose-300">
                      -¥{formatMoney(outcome.data.separate.tax)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-gray-50 dark:bg-gray-800/50 border border-gray-200/70 dark:border-gray-700/60 p-3">
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {ui.labelEffectiveRate}
                    </div>
                    <div className="mt-1 text-lg font-bold font-mono text-gray-900 dark:text-gray-100">
                      {formatNumberTrim(outcome.data.separate.effectiveTaxRate)}%
                    </div>
                  </div>
                </div>

                <div className="divide-y divide-gray-100 dark:divide-gray-800 text-xs sm:text-sm">
                  <div className="py-2 flex items-center justify-between gap-2">
                    <span className="text-gray-500 dark:text-gray-400">{ui.labelMonthlyEquiv}</span>
                    <span className="font-mono font-medium text-gray-900 dark:text-gray-100">
                      ¥{formatMoney(outcome.data.separate.monthlyEquivalent)}
                    </span>
                  </div>
                  <div className="py-2 flex items-center justify-between gap-2">
                    <span className="text-gray-500 dark:text-gray-400">
                      {ui.labelAppliedBracket}
                    </span>
                    <span className="font-mono font-medium text-orange-600 dark:text-orange-400">
                      {ui.tierBadge(
                        outcome.data.separate.bracketLevel,
                        outcome.data.separate.taxRate
                      )}
                    </span>
                  </div>
                  <div className="py-2 flex items-center justify-between gap-2">
                    <span className="text-gray-500 dark:text-gray-400">{ui.labelFormula}</span>
                    <span className="font-mono text-xs text-gray-700 dark:text-gray-300">
                      {ui.separateFormula(
                        formatMoney(outcome.data.bonusAmount),
                        formatNumberTrim(outcome.data.separate.taxRate * 100),
                        formatMoney(outcome.data.separate.quickDeduction)
                      )}
                    </span>
                  </div>
                </div>
              </div>

              {/* Combined Taxation Card */}
              <div
                className={`rounded-xl border bg-white dark:bg-gray-900 p-5 space-y-4 transition-colors ${
                  outcome.data.betterMethod === 'combined'
                    ? 'border-emerald-400 dark:border-emerald-600 ring-1 ring-emerald-500/20'
                    : 'border-gray-200 dark:border-gray-800'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-gray-900 dark:text-gray-100">
                      {ui.combinedTitle}
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      {ui.combinedSubtitle}
                    </p>
                  </div>
                  {outcome.data.betterMethod === 'combined' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {ui.recommendedBadge}
                    </span>
                  )}
                  {outcome.data.betterMethod === 'equal' && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
                      {ui.tieBadge}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-3 sm:col-span-1 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/70 dark:border-emerald-900/50 p-3">
                    <div className="text-xs text-emerald-700 dark:text-emerald-400">
                      {ui.labelNetBonus}
                    </div>
                    <div className="mt-1 text-lg font-bold font-mono text-emerald-700 dark:text-emerald-300">
                      ¥{formatMoney(outcome.data.combined.netBonus)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200/70 dark:border-rose-900/50 p-3">
                    <div className="text-xs text-rose-700 dark:text-rose-400">
                      {ui.labelTaxAmount}
                    </div>
                    <div className="mt-1 text-lg font-bold font-mono text-rose-700 dark:text-rose-300">
                      -¥{formatMoney(outcome.data.combined.tax)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-gray-50 dark:bg-gray-800/50 border border-gray-200/70 dark:border-gray-700/60 p-3">
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {ui.labelEffectiveRate}
                    </div>
                    <div className="mt-1 text-lg font-bold font-mono text-gray-900 dark:text-gray-100">
                      {formatNumberTrim(outcome.data.combined.effectiveTaxRate)}%
                    </div>
                  </div>
                </div>

                <div className="divide-y divide-gray-100 dark:divide-gray-800 text-xs sm:text-sm">
                  <div className="py-2 flex items-center justify-between gap-2">
                    <span className="text-gray-500 dark:text-gray-400">
                      {ui.labelBeforeCombined}
                    </span>
                    <span className="font-mono text-gray-900 dark:text-gray-100">
                      ¥{formatMoney(outcome.data.combined.baseTaxableIncome)} (
                      {ui.tierBadge(
                        outcome.data.combined.beforeBracketLevel,
                        outcome.data.combined.beforeTaxRate
                      )}
                      )
                    </span>
                  </div>
                  <div className="py-2 flex items-center justify-between gap-2">
                    <span className="text-gray-500 dark:text-gray-400">
                      {ui.labelAfterCombined}
                    </span>
                    <span className="font-mono font-medium text-orange-600 dark:text-orange-400">
                      ¥{formatMoney(outcome.data.combined.totalTaxableIncome)} (
                      {ui.tierBadge(
                        outcome.data.combined.afterBracketLevel,
                        outcome.data.combined.afterTaxRate
                      )}
                      )
                    </span>
                  </div>
                  {outcome.data.combined.unusedDeductionOffset > 0 && (
                    <div className="py-2 flex items-center justify-between gap-2">
                      <span className="text-gray-500 dark:text-gray-400">
                        {ui.labelUnusedOffset}
                      </span>
                      <span className="font-mono text-emerald-600 dark:text-emerald-400">
                        -¥{formatMoney(outcome.data.combined.unusedDeductionOffset)}
                      </span>
                    </div>
                  )}
                  <div className="py-2 flex items-center justify-between gap-2">
                    <span className="text-gray-500 dark:text-gray-400">
                      {ui.labelCombinedFormula}
                    </span>
                    <span className="font-mono text-xs text-gray-700 dark:text-gray-300">
                      {ui.combinedFormulaText(
                        formatMoney(outcome.data.combined.taxAfterBonus),
                        formatMoney(outcome.data.combined.taxBeforeBonus)
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Summary Comparison Table */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-100 dark:border-gray-800 flex items-center gap-2">
                <Scale className="w-4 h-4 text-orange-500" />
                <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  {ui.compareTableTitle}
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-800/60 text-xs text-gray-500 dark:text-gray-400">
                    <tr>
                      <th className="text-left font-medium px-5 py-2.5">{ui.colMetric}</th>
                      <th className="text-right font-medium px-4 py-2.5">{ui.colSeparate}</th>
                      <th className="text-right font-medium px-4 py-2.5">{ui.colCombined}</th>
                      <th className="text-right font-medium px-5 py-2.5">{ui.colDiff}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800 font-mono">
                    <tr>
                      <td className="px-5 py-2.5 font-sans font-medium text-gray-800 dark:text-gray-200">
                        {ui.metricGross}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        ¥{formatMoney(outcome.data.bonusAmount)}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        ¥{formatMoney(outcome.data.bonusAmount)}
                      </td>
                      <td className="px-5 py-2.5 text-right text-gray-400">¥0.00</td>
                    </tr>
                    <tr>
                      <td className="px-5 py-2.5 font-sans font-medium text-rose-700 dark:text-rose-300">
                        {ui.metricTax}
                      </td>
                      <td className="px-4 py-2.5 text-right text-rose-600 dark:text-rose-400">
                        -¥{formatMoney(outcome.data.separate.tax)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-rose-600 dark:text-rose-400">
                        -¥{formatMoney(outcome.data.combined.tax)}
                      </td>
                      <td className="px-5 py-2.5 text-right">
                        {outcome.data.separate.tax === outcome.data.combined.tax
                          ? '¥0.00'
                          : outcome.data.separate.tax < outcome.data.combined.tax
                            ? `-¥${formatMoney(outcome.data.taxSavings)}`
                            : `+¥${formatMoney(outcome.data.taxSavings)}`}
                      </td>
                    </tr>
                    <tr className="bg-emerald-50/40 dark:bg-emerald-950/15 font-semibold">
                      <td className="px-5 py-2.5 font-sans text-emerald-800 dark:text-emerald-300">
                        {ui.metricNet}
                      </td>
                      <td className="px-4 py-2.5 text-right text-emerald-700 dark:text-emerald-300">
                        ¥{formatMoney(outcome.data.separate.netBonus)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-emerald-700 dark:text-emerald-300">
                        ¥{formatMoney(outcome.data.combined.netBonus)}
                      </td>
                      <td className="px-5 py-2.5 text-right text-emerald-700 dark:text-emerald-300">
                        {outcome.data.separate.netBonus === outcome.data.combined.netBonus
                          ? '¥0.00'
                          : outcome.data.separate.netBonus > outcome.data.combined.netBonus
                            ? `+¥${formatMoney(outcome.data.taxSavings)}`
                            : `-¥${formatMoney(outcome.data.taxSavings)}`}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-2.5 font-sans text-gray-600 dark:text-gray-400">
                        {ui.metricRate}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {formatNumberTrim(outcome.data.separate.effectiveTaxRate)}%
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {formatNumberTrim(outcome.data.combined.effectiveTaxRate)}%
                      </td>
                      <td className="px-5 py-2.5 text-right text-gray-500 dark:text-gray-400">
                        {formatNumberTrim(
                          outcome.data.separate.effectiveTaxRate -
                            outcome.data.combined.effectiveTaxRate
                        )}
                        %
                      </td>
                    </tr>
                  </tbody>
                </table>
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

        {/* Reference Tax Bracket Tables */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-gray-100 dark:border-gray-800">
            <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
              {ui.refTableTitle}
            </h2>
          </div>
          <div className="grid grid-cols-1 xl:grid-cols-2 divide-y xl:divide-y-0 xl:divide-x divide-gray-100 dark:divide-gray-800">
            <div>
              <div className="px-5 py-2.5 bg-gray-50/70 dark:bg-gray-800/40 text-xs font-medium text-gray-600 dark:text-gray-300">
                {ui.monthlyRefTitle}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-gray-50 dark:bg-gray-800/60 text-gray-500 dark:text-gray-400">
                    <tr>
                      <th className="text-left font-medium px-4 py-2">{ui.colTier}</th>
                      <th className="text-left font-medium px-3 py-2">{ui.colRange}</th>
                      <th className="text-right font-medium px-3 py-2">{ui.colRate}</th>
                      <th className="text-right font-medium px-4 py-2">{ui.colQuick}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {MONTHLY_TAX_BRACKETS.map(b => {
                      const isActive = outcome.ok && outcome.data.separate.bracketLevel === b.level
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
                          <td className="px-4 py-2 font-mono">{b.level}</td>
                          <td className="px-3 py-2 font-mono">{rangeLabel}</td>
                          <td className="px-3 py-2 text-right font-mono">
                            {formatNumberTrim(b.rate * 100)}%
                          </td>
                          <td className="px-4 py-2 text-right font-mono">
                            ¥{b.quickDeduction.toLocaleString('en-US')}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <div className="px-5 py-2.5 bg-gray-50/70 dark:bg-gray-800/40 text-xs font-medium text-gray-600 dark:text-gray-300">
                {ui.annualRefTitle}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-gray-50 dark:bg-gray-800/60 text-gray-500 dark:text-gray-400">
                    <tr>
                      <th className="text-left font-medium px-4 py-2">{ui.colTier}</th>
                      <th className="text-left font-medium px-3 py-2">{ui.colRange}</th>
                      <th className="text-right font-medium px-3 py-2">{ui.colRate}</th>
                      <th className="text-right font-medium px-4 py-2">{ui.colQuick}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {ANNUAL_TAX_BRACKETS.map(b => {
                      const isActive =
                        outcome.ok && outcome.data.combined.afterBracketLevel === b.level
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
                          <td className="px-4 py-2 font-mono">{b.level}</td>
                          <td className="px-3 py-2 font-mono">{rangeLabel}</td>
                          <td className="px-3 py-2 text-right font-mono">
                            {formatNumberTrim(b.rate * 100)}%
                          </td>
                          <td className="px-4 py-2 text-right font-mono">
                            ¥{b.quickDeduction.toLocaleString('en-US')}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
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
