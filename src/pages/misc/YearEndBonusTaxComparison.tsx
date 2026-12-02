import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  ANNUAL_BASIC_DEDUCTION,
  ANNUAL_TAX_BRACKETS,
  MONTHLY_TAX_BRACKETS,
  SEPARATE_CLIFF_RANGES,
  TAX_TABLE_VERSION_DATE,
  compareBonusTaxMethods,
  type BonusTaxComparisonErrorCode,
  type ComparisonIncomeMode,
} from '../../lib/yearEndBonusTaxComparison'
import {
  AlertCircle,
  AlertTriangle,
  Award,
  BarChart3,
  Calculator,
  CheckCircle2,
  Info,
  Scale,
  Sparkles,
  Trash2,
} from 'lucide-react'

interface ScenarioPreset {
  id: string
  bonusAmount: string
  incomeMode: ComparisonIncomeMode
  annualTaxableIncome: string
  annualSalary: string
  annualSocialSecurity: string
  annualSpecialDeduction: string
}

const SCENARIO_PRESETS: readonly ScenarioPreset[] = [
  {
    id: 'low_36k',
    bonusAmount: '36000',
    incomeMode: 'taxable',
    annualTaxableIncome: '80000',
    annualSalary: '180000',
    annualSocialSecurity: '28000',
    annualSpecialDeduction: '12000',
  },
  {
    id: 'cross_144k',
    bonusAmount: '144000',
    incomeMode: 'taxable',
    annualTaxableIncome: '120000',
    annualSalary: '240000',
    annualSocialSecurity: '36000',
    annualSpecialDeduction: '24000',
  },
  {
    id: 'cliff_150k',
    bonusAmount: '150000',
    incomeMode: 'taxable',
    annualTaxableIncome: '60000',
    annualSalary: '160000',
    annualSocialSecurity: '28000',
    annualSpecialDeduction: '12000',
  },
  {
    id: 'high_combined_wins',
    bonusAmount: '500000',
    incomeMode: 'taxable',
    annualTaxableIncome: '200000',
    annualSalary: '340000',
    annualSocialSecurity: '56000',
    annualSpecialDeduction: '24000',
  },
  {
    id: 'salary_unused_deduction',
    bonusAmount: '36000',
    incomeMode: 'salary',
    annualTaxableIncome: '0',
    annualSalary: '48000',
    annualSocialSecurity: '0',
    annualSpecialDeduction: '0',
  },
]

const QUICK_BONUSES = [0, 36_000, 38_000, 144_000, 150_000, 300_000, 500_000] as const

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

export default function YearEndBonusTaxComparison() {
  const { language } = useI18n()

  const [bonusAmount, setBonusAmount] = useState<string>('144000')
  const [incomeMode, setIncomeMode] = useState<ComparisonIncomeMode>('taxable')
  const [annualTaxableIncome, setAnnualTaxableIncome] = useState<string>('120000')
  const [annualSalary, setAnnualSalary] = useState<string>('240000')
  const [annualSocialSecurity, setAnnualSocialSecurity] = useState<string>('36000')
  const [annualSpecialDeduction, setAnnualSpecialDeduction] = useState<string>('24000')

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        inputTitle: 'Bonus & Comprehensive Income Inputs',
        presetsLabel: 'Typical Comparison Scenarios',
        presetNames: {
          low_36k: '¥36k (3% Bracket)',
          cross_144k: '¥144k Cross-Bracket',
          cliff_150k: '¥150k Cliff Trap (Combined Wins)',
          high_combined_wins: '¥500k High Bonus (Combined Wins)',
          salary_unused_deduction: 'Unused Deduction Offset',
        } as Record<string, string>,
        bonusLabel: 'Pre-Tax Year-End Bonus (CNY)',
        bonusPlaceholder: 'e.g. 144000 (0 allowed)',
        quickBonusesLabel: 'Quick Bonus Amounts',
        incomeModeTitle: 'Annual Comprehensive Income (Excluding Bonus)',
        modeTaxable: 'Direct Annual Taxable Income',
        modeSalary: 'Simplified Annual Salary & Deductions',
        annualTaxableLabel: 'Annual Taxable Income (CNY)',
        annualTaxablePlaceholder: 'e.g. 120000',
        annualTaxableHint:
          'Annual comprehensive taxable income excluding bonus = Annual Gross Salary − ¥60,000 basic deduction − Annual Social Security & Housing Fund − Annual Special Additional Deductions.',
        annualSalaryLabel: 'Annual Gross Salary (CNY)',
        annualSocialLabel: 'Annual Social Security & Fund (CNY)',
        annualSpecialLabel: 'Annual Special Deductions (CNY)',
        salaryEstimateText: (d: {
          salary: string
          social: string
          basic: string
          special: string
          estimated: string
          raw: number
        }) =>
          `¥${d.salary} − ¥${d.social} (Social/Fund) − ¥${d.basic} (Basic) − ¥${d.special} (Special) = Estimated Taxable Income ¥${d.estimated}${
            d.raw < 0
              ? ` (¥${formatMoney(-d.raw)} unused deduction can offset combined bonus)`
              : ''
          }`,
        clear: 'Clear',
        copyResult: 'Copy Summary',
        emptyHint:
          'Enter a valid year-end bonus (≥ 0) and comprehensive income to compare separate vs. combined taxation.',
        betterSeparate: 'Separate Taxation Saves More Tax',
        betterCombined: 'Combined Comprehensive Income Saves More Tax',
        betterEqual: 'Both Methods Result in the Exact Same Tax',
        savingsSubtitle: (savings: string) => `Tax savings of ¥${savings} compared to the alternative`,
        equalSubtitle: 'Tax difference is ¥0.00 under current inputs',
        cliffInTitle: 'Tax Cliff Alert: Separate Taxation May Pay More Tax',
        cliffInBody: (d: {
          bonus: string
          threshold: string
          maxInefficient: string
          extraTax: string
          netLoss: string
          fromRate: string
          toRate: string
        }) =>
          `Your bonus (¥${d.bonus}) falls in the separate-taxation cliff zone (¥${d.threshold} – ¥${d.maxInefficient}, jumping from ${d.fromRate}% to ${d.toRate}%). Compared with a ¥${d.threshold} bonus, separate tax increases by ¥${d.extraTax} and take-home drops by ¥${d.netLoss}. Combined taxation avoids this cliff jump.`,
        cliffNearTitle: 'Near Tax Rate Jump Threshold',
        cliffNearBody: (d: {
          bonus: string
          threshold: string
          fromRate: string
          toRate: string
          jumpDelta: string
        }) =>
          `Your bonus (¥${d.bonus}) is right near the ¥${d.threshold} separate-taxation threshold (${d.fromRate}% → ${d.toRate}%). Exceeding ¥${d.threshold} by even ¥1 causes a sudden ¥${d.jumpDelta} tax jump under separate taxation, which can make separate taxation cost more than combined.`,
        recommendedBadge: 'Better Choice',
        tieBadge: 'Equal Tax',
        separateTitle: 'Method A: Separate Taxation',
        separateSubtitle: 'Bonus ÷ 12 matched against 7-tier monthly brackets',
        combinedTitle: 'Method B: Combined into Comprehensive Income',
        combinedSubtitle: 'Bonus added to annual taxable income under 7-tier annual brackets',
        labelBonusTax: 'Bonus Tax',
        labelNetBonus: 'Net Take-Home Bonus',
        labelEffectiveRate: 'Effective Rate',
        labelMonthlyEquiv: 'Bonus ÷ 12',
        labelBracket: 'Applied Bracket',
        labelFormula: 'Bonus Tax Formula',
        labelRegularTax: 'Regular Income Tax (Excl. Bonus)',
        labelTotalAnnualTax: 'Total Annual Tax (Salary + Bonus)',
        labelBeforeIncome: 'Taxable Income Before Bonus',
        labelAfterIncome: 'Taxable Income After Bonus',
        labelUnusedOffset: 'Unused Deduction Offset',
        labelCombinedFormula: 'Incremental Tax Formula',
        tierBadge: (level: number, rate: number) =>
          level > 0 ? `Tier ${level} (${formatNumberTrim(rate * 100)}%)` : '0% (Zero Bonus)',
        separateFormula: (bonus: string, rate: string, quick: string) =>
          `¥${bonus} × ${rate}% − ¥${quick}`,
        combinedFormula: (totalTax: string, regTax: string) => `¥${totalTax} − ¥${regTax}`,
        visualTitle: 'Bonus Tax & Take-Home Visual Comparison',
        compareTableTitle: 'Detailed Side-by-Side Comparison',
        colMetric: 'Metric',
        colSeparate: 'Separate Taxation',
        colCombined: 'Combined Taxation',
        colDiff: 'Difference (Separate − Combined)',
        metricGross: 'Pre-Tax Year-End Bonus',
        metricBonusTax: 'Bonus Tax',
        metricNetBonus: 'Net Take-Home Bonus',
        metricEffectiveRate: 'Bonus Effective Tax Rate',
        metricTotalAnnualTax: 'Total Annual IIT (Incl. Regular)',
        milestoneTitle: 'Comparison Across Key Bonus Thresholds (Under Current Comprehensive Income)',
        colBonusAmount: 'Year-End Bonus',
        colSepTax: 'Separate Tax',
        colCombTax: 'Combined Tax',
        colTaxDiff: 'Difference (Sep − Comb)',
        colWinner: 'Better Method',
        winnerSeparate: 'Separate',
        winnerCombined: 'Combined',
        winnerEqual: 'Equal',
        currentTag: 'Current',
        cliffTag: 'Cliff',
        refTitle: `China 7-Tier IIT & Cliff Reference (${TAX_TABLE_VERSION_DATE})`,
        monthlyRefTitle: 'Monthly Brackets (Separate Bonus ÷ 12)',
        annualRefTitle: 'Annual Brackets (Combined Comprehensive)',
        cliffRefTitle: 'Separate Taxation "More Bonus, Less Net" Cliff Intervals',
        colTier: 'Tier',
        colRange: 'Taxable Income (CNY)',
        colRate: 'Rate',
        colQuick: 'Quick Deduction',
        colCliffRange: 'Cliff Bonus Range (CNY)',
        colRateJump: 'Rate Jump',
        colJumpDelta: '¥1 Jump Delta',
        rangeUpTo: (max: number) => `≤ ${max.toLocaleString('en-US')}`,
        rangeBetween: (min: number, max: number) =>
          `${min.toLocaleString('en-US')} – ${max.toLocaleString('en-US')}`,
        rangeOver: (min: number) => `> ${min.toLocaleString('en-US')}`,
        disclaimer:
          'Estimated according to the current Individual Income Tax Law and year-end bonus preferential policy. Results are for reference only and subject to official tax authority regulations and annual settlement.',
        copySummary: (d: {
          bonus: string
          baseIncome: string
          sepTax: string
          sepNet: string
          sepRate: string
          combTax: string
          combNet: string
          combRate: string
          diff: string
          conclusion: string
        }) =>
          [
            'Year-End Bonus Tax Comparison (Separate vs. Combined)',
            `Pre-Tax Bonus: ¥${d.bonus}`,
            `Annual Comprehensive Taxable Income (Excl. Bonus): ¥${d.baseIncome}`,
            `Separate Taxation: Tax ¥${d.sepTax} (${d.sepRate}%) | Net ¥${d.sepNet}`,
            `Combined Taxation: Tax ¥${d.combTax} (${d.combRate}%) | Net ¥${d.combNet}`,
            `Difference (Separate − Combined): ${d.diff}`,
            `Conclusion: ${d.conclusion}`,
            'Note: Estimated per current IIT rules; for reference only.',
          ].join('\n'),
        errors: {
          invalid_bonus_amount: 'Year-end bonus must be a valid number ≥ 0.',
          bonus_out_of_range: 'Year-end bonus exceeds the supported maximum (100,000,000).',
          invalid_annual_taxable_income:
            'Annual comprehensive taxable income must be a valid number ≥ 0.',
          annual_taxable_out_of_range:
            'Annual comprehensive taxable income exceeds the supported maximum.',
          invalid_annual_salary: 'Annual gross salary must be a valid number ≥ 0.',
          annual_salary_out_of_range: 'Annual gross salary exceeds the supported maximum.',
          invalid_annual_social_security:
            'Annual social security & fund deduction must be a valid number ≥ 0.',
          annual_social_security_out_of_range:
            'Annual social security & fund deduction exceeds the supported maximum.',
          invalid_annual_special_deduction:
            'Annual special additional deductions must be a valid number ≥ 0.',
          annual_special_deduction_out_of_range:
            'Annual special additional deductions exceed the supported maximum.',
        } as Record<BonusTaxComparisonErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        inputTitle: '賞与・年間総合所得の条件入力',
        presetsLabel: '代表的な比較シナリオ',
        presetNames: {
          low_36k: '3.6万元（3%区分）',
          cross_144k: '14.4万元 境界比較',
          cliff_150k: '15万元 逆転罠（合算が有利）',
          high_combined_wins: '50万元 高額賞与（合算が有利）',
          salary_unused_deduction: '基礎控除未消化の相殺',
        } as Record<string, string>,
        bonusLabel: '税引前賞与（年終奨・元 / CNY）',
        bonusPlaceholder: '例: 144000（0入力可）',
        quickBonusesLabel: '賞与クイック入力',
        incomeModeTitle: '年間総合課税所得（賞与を除く）',
        modeTaxable: '年間課税所得額を直接入力',
        modeSalary: '年収・控除額から簡易試算',
        annualTaxableLabel: '年間課税所得額（元 / CNY）',
        annualTaxablePlaceholder: '例: 120000',
        annualTaxableHint:
          '賞与を除く年間総合課税所得 ＝ 年間総支給 − 基礎控除 60,000 元 − 年間社保・公積金 − 年間特別付加控除。',
        annualSalaryLabel: '年間総支給額（税引前給与・元）',
        annualSocialLabel: '年間社保・公積金控除（元）',
        annualSpecialLabel: '年間特別付加控除（元）',
        salaryEstimateText: (d: {
          salary: string
          social: string
          basic: string
          special: string
          estimated: string
          raw: number
        }) =>
          `¥${d.salary} − 社保・公積金 ¥${d.social} − 基礎控除 ¥${d.basic} − 特別付加控除 ¥${d.special} ＝ 推定課税所得 ¥${d.estimated}${
            d.raw < 0 ? `（未消化控除 ¥${formatMoney(-d.raw)} は合算時に賞与から控除可能）` : ''
          }`,
        clear: 'クリア',
        copyResult: '比較結果をコピー',
        emptyHint:
          '有効な税引前賞与（0以上）と年間総合所得を入力すると、単独課税と総合所得合算の税額差を比較表示します。',
        betterSeparate: '「単独課税」のほうが節税になります',
        betterCombined: '「総合所得合算」のほうが節税になります',
        betterEqual: '両方式の税額は同額です',
        savingsSubtitle: (savings: string) => `もう一方の方式より ¥${savings} 節税`,
        equalSubtitle: '現在の条件では税額差はありません（¥0.00）',
        cliffInTitle: '税率急増区間注意：単独課税のほうが多く納税する可能性があります',
        cliffInBody: (d: {
          bonus: string
          threshold: string
          maxInefficient: string
          extraTax: string
          netLoss: string
          fromRate: string
          toRate: string
        }) =>
          `賞与 ¥${d.bonus} は単独課税の手取り逆転区間（¥${d.threshold} 超〜¥${d.maxInefficient}、税率 ${d.fromRate}%→${d.toRate}%）に入っています。¥${d.threshold} 支給時と比べ税額が ¥${d.extraTax} 増え、手取りが ¥${d.netLoss} 減少します。総合所得合算ならこの急増を回避できます。`,
        cliffNearTitle: '税率跳ね上がり境界の付近です',
        cliffNearBody: (d: {
          bonus: string
          threshold: string
          fromRate: string
          toRate: string
          jumpDelta: string
        }) =>
          `賞与 ¥${d.bonus} は単独課税の境界 ¥${d.threshold}（${d.fromRate}% → ${d.toRate}%）付近です。¥${d.threshold} を 1 元でも超えると単独課税の税額が ¥${d.jumpDelta} 急増するため、合算より税額が高くなる場合があります。`,
        recommendedBadge: '有利な方式',
        tieBadge: '同額',
        separateTitle: '方式 A：単独課税',
        separateSubtitle: '賞与 ÷ 12 を月次7段階税率表に当てはめて算出',
        combinedTitle: '方式 B：総合所得に合算',
        combinedSubtitle: '賞与を年間課税所得に合算し年度7段階累進税率で再計算',
        labelBonusTax: '賞与に係る税額',
        labelNetBonus: '賞与の手取り額',
        labelEffectiveRate: '実質税率',
        labelMonthlyEquiv: '賞与 ÷ 12 換算',
        labelBracket: '適用税率区分',
        labelFormula: '税額計算式',
        labelRegularTax: '通常所得の年税額',
        labelTotalAnnualTax: '年間合計税額（給与＋賞与）',
        labelBeforeIncome: '合算前の課税所得',
        labelAfterIncome: '合算後の課税所得',
        labelUnusedOffset: '未消化控除による相殺',
        labelCombinedFormula: '賞与増分税額の式',
        tierBadge: (level: number, rate: number) =>
          level > 0 ? `第${level}段階（${formatNumberTrim(rate * 100)}%）` : '0%（賞与0元）',
        separateFormula: (bonus: string, rate: string, quick: string) =>
          `¥${bonus} × ${rate}% − ¥${quick}`,
        combinedFormula: (totalTax: string, regTax: string) => `¥${totalTax} − ¥${regTax}`,
        visualTitle: '賞与税額と手取り額の視覚比較',
        compareTableTitle: '比較サマリー表',
        colMetric: '項目',
        colSeparate: '単独課税',
        colCombined: '総合所得合算',
        colDiff: '差額（単独 − 合算）',
        metricGross: '税引前賞与',
        metricBonusTax: '賞与税額',
        metricNetBonus: '賞与手取り額',
        metricEffectiveRate: '賞与実質税率',
        metricTotalAnnualTax: '年間所得税合計',
        milestoneTitle: '現在の総合所得における主要境界金額別の比較',
        colBonusAmount: '賞与金額',
        colSepTax: '単独課税額',
        colCombTax: '合算増分税額',
        colTaxDiff: '税額差（単独−合算）',
        colWinner: '有利な方式',
        winnerSeparate: '単独課税',
        winnerCombined: '合算課税',
        winnerEqual: '同額',
        currentTag: '現在値',
        cliffTag: '逆転区間',
        refTitle: `中国 7段階個人所得税率表・逆転区間参考（${TAX_TABLE_VERSION_DATE}）`,
        monthlyRefTitle: '月次税率表（単独課税：賞与 ÷ 12）',
        annualRefTitle: '年度税率表（総合所得合算）',
        cliffRefTitle: '単独課税「支給増・手取り減」の6つの逆転区間',
        colTier: '段階',
        colRange: '課税所得額（元）',
        colRate: '税率',
        colQuick: '速算控除額',
        colCliffRange: '逆転賞与区間（元）',
        colRateJump: '税率変化',
        colJumpDelta: '1元超過時の税増',
        rangeUpTo: (max: number) => `≤ ${max.toLocaleString('en-US')}`,
        rangeBetween: (min: number, max: number) =>
          `${min.toLocaleString('en-US')} – ${max.toLocaleString('en-US')}`,
        rangeOver: (min: number) => `> ${min.toLocaleString('en-US')}`,
        disclaimer:
          '現行の中国個人所得税法および年間賞与課税政策に基づく試算です。実際の納税額は税務当局の規定および年度確定申告（匯算清繳）に準じます。結果は参考用です。',
        copySummary: (d: {
          bonus: string
          baseIncome: string
          sepTax: string
          sepNet: string
          sepRate: string
          combTax: string
          combNet: string
          combRate: string
          diff: string
          conclusion: string
        }) =>
          [
            '賞与（年終奨）課税方式比較結果',
            `税引前賞与：¥${d.bonus}`,
            `賞与を除く年間課税所得：¥${d.baseIncome}`,
            `単独課税：税額 ¥${d.sepTax}（${d.sepRate}%）｜手取り ¥${d.sepNet}`,
            `総合所得合算：税額 ¥${d.combTax}（${d.combRate}%）｜手取り ¥${d.combNet}`,
            `税額差（単独 − 合算）：${d.diff}`,
            `結論：${d.conclusion}`,
            '※現行税法に基づく参考試算であり、実際の税務規定が優先されます。',
          ].join('\n'),
        errors: {
          invalid_bonus_amount: '税引前賞与は 0 以上の有効な数値を入力してください。',
          bonus_out_of_range: '賞与額が上限（100,000,000）を超えています。',
          invalid_annual_taxable_income: '年間課税所得額は 0 以上の有効な数値を入力してください。',
          annual_taxable_out_of_range: '年間課税所得額が上限を超えています。',
          invalid_annual_salary: '年間総支給額は 0 以上の有効な数値を入力してください。',
          annual_salary_out_of_range: '年間総支給額が上限を超えています。',
          invalid_annual_social_security: '年間社保・公積金控除は 0 以上の有効な数値を入力してください。',
          annual_social_security_out_of_range: '年間社保・公積金控除が上限を超えています。',
          invalid_annual_special_deduction: '年間特別付加控除は 0 以上の有効な数値を入力してください。',
          annual_special_deduction_out_of_range: '年間特別付加控除が上限を超えています。',
        } as Record<BonusTaxComparisonErrorCode, string>,
      }
    }

    return {
      inputTitle: '年终奖与全年综合所得设置',
      presetsLabel: '典型对比场景一键填入',
      presetNames: {
        low_36k: '3.6万（3%低税率档）',
        cross_144k: '14.4万跨档对比',
        cliff_150k: '15万跳档陷阱（并入更优）',
        high_combined_wins: '50万高奖金（并入更优）',
        salary_unused_deduction: '日常未用完起征点抵扣',
      } as Record<string, string>,
      bonusLabel: '年终奖税前金额（元）',
      bonusPlaceholder: '如 144000（支持填 0）',
      quickBonusesLabel: '常用年终奖金额',
      incomeModeTitle: '全年综合所得（不含年终奖）',
      modeTaxable: '直接填应纳税所得额',
      modeSalary: '按年薪与扣除项简化输入',
      annualTaxableLabel: '全年综合所得应纳税所得额（元）',
      annualTaxablePlaceholder: '如 120000',
      annualTaxableHint:
        '全年综合所得应纳税所得额（不含年终奖）= 全年税前工资 − 60,000 元减除费用 − 全年个人三险一金 − 全年专项附加扣除。',
      annualSalaryLabel: '全年税前工资薪金收入（元）',
      annualSocialLabel: '全年个人三险一金（元）',
      annualSpecialLabel: '全年专项附加扣除（元）',
      salaryEstimateText: (d: {
        salary: string
        social: string
        basic: string
        special: string
        estimated: string
        raw: number
      }) =>
        `年薪 ¥${d.salary} − 三险一金 ¥${d.social} − 减除费用 ¥${d.basic} − 专项附加 ¥${d.special} = 预估应纳税所得额 ¥${d.estimated}${
          d.raw < 0 ? `（未用完扣除额 ¥${formatMoney(-d.raw)} 可在并入时抵扣年终奖）` : ''
        }`,
      clear: '清空',
      copyResult: '复制对比结果',
      emptyHint: '请输入有效的年终奖金额（≥ 0）与综合所得条件，实时对比单独计税与并入综合所得的税额差异。',
      betterSeparate: '推荐「单独计税」：税负更低',
      betterCombined: '推荐「并入综合所得」：税负更低',
      betterEqual: '两种计税方式税额完全相同',
      savingsSubtitle: (savings: string) => `相比另一种方式可节税 ¥${savings}`,
      equalSubtitle: '当前输入条件下两种方式税额差为 ¥0.00',
      cliffInTitle: '临界跳档提示：处于“多发少得”区间，单独计税可能反而多缴',
      cliffInBody: (d: {
        bonus: string
        threshold: string
        maxInefficient: string
        extraTax: string
        netLoss: string
        fromRate: string
        toRate: string
      }) =>
        `当前年终奖 ¥${d.bonus} 落在单独计税跳档临界区间（¥${d.threshold} – ¥${d.maxInefficient}，全额税率由 ${d.fromRate}% 跃升至 ${d.toRate}%）。相比发 ¥${d.threshold}，单独计税税额骤增 ¥${d.extraTax}、税后少拿 ¥${d.netLoss}；选择并入综合所得可避免整笔奖金全额跳档。`,
      cliffNearTitle: '税率跳档临界点附近提示',
      cliffNearBody: (d: {
        bonus: string
        threshold: string
        fromRate: string
        toRate: string
        jumpDelta: string
      }) =>
        `当前年终奖 ¥${d.bonus} 接近或正处于 ¥${d.threshold} 单独计税跳档临界值（${d.fromRate}% → ${d.toRate}%）。一旦超过 ¥${d.threshold}（哪怕多发 1 元），单独计税税额将瞬间跳涨 ¥${d.jumpDelta}，此时单独计税往往反而比并入综合所得多缴税。`,
      recommendedBadge: '更优方案',
      tieBadge: '税额相同',
      separateTitle: '方式 A：全年一次性奖金单独计税',
      separateSubtitle: '年终奖 ÷ 12 定档月度税率表，全额乘税率减速算扣除数',
      combinedTitle: '方式 B：并入当年综合所得计税',
      combinedSubtitle: '年终奖计入全年应纳税所得额，按七级年度税率表算增量税额',
      labelBonusTax: '年终奖应纳税额',
      labelNetBonus: '年终奖税后到手',
      labelEffectiveRate: '年终奖实际税率',
      labelMonthlyEquiv: '年终奖 ÷ 12 月均折算',
      labelBracket: '适用税率档位',
      labelFormula: '年终奖计税公式',
      labelRegularTax: '日常综合所得个税（不含奖）',
      labelTotalAnnualTax: '全年总个税（工资 + 年终奖）',
      labelBeforeIncome: '并入前全年应纳税所得额',
      labelAfterIncome: '并入后全年应纳税所得额',
      labelUnusedOffset: '未用完扣除额抵扣',
      labelCombinedFormula: '并入增量税额公式',
      tierBadge: (level: number, rate: number) =>
        level > 0 ? `第 ${level} 级（${formatNumberTrim(rate * 100)}%）` : '0%（年终奖为 0）',
      separateFormula: (bonus: string, rate: string, quick: string) =>
        `¥${bonus} × ${rate}% − ¥${quick}`,
      combinedFormula: (totalTax: string, regTax: string) => `¥${totalTax} − ¥${regTax}`,
      visualTitle: '两种计税方式税额与到手金额直观对比',
      compareTableTitle: '详细对比汇总表',
      colMetric: '对比项目',
      colSeparate: '单独计税',
      colCombined: '并入综合所得',
      colDiff: '差额（单独 − 并入）',
      metricGross: '税前年终奖',
      metricBonusTax: '年终奖税额',
      metricNetBonus: '税后到手年终奖',
      metricEffectiveRate: '年终奖实际税率',
      metricTotalAnnualTax: '全年总个税（含工资）',
      milestoneTitle: '当前综合所得下，不同年终奖临界金额对比速览',
      colBonusAmount: '年终奖金额',
      colSepTax: '单独计税额',
      colCombTax: '并入增量税额',
      colTaxDiff: '税额差（单独−并入）',
      colWinner: '更优方式',
      winnerSeparate: '单独计税',
      winnerCombined: '并入综合所得',
      winnerEqual: '税额相同',
      currentTag: '当前',
      cliffTag: '跳档临界区',
      refTitle: `现行个人所得税七级税率表与单独计税临界区间参考（${TAX_TABLE_VERSION_DATE}）`,
      monthlyRefTitle: '月度税率表（单独计税：年终奖 ÷ 12）',
      annualRefTitle: '年度综合所得税率表（并入计税）',
      cliffRefTitle: '单独计税“多发少得”6 个临界跳档区间',
      colTier: '级数',
      colRange: '应纳税所得额（元）',
      colRate: '税率',
      colQuick: '速算扣除数',
      colCliffRange: '跳档无效区间（元）',
      colRateJump: '税率跳档',
      colJumpDelta: '越线1元税额跳升',
      rangeUpTo: (max: number) => `不超过 ${max.toLocaleString('en-US')}`,
      rangeBetween: (min: number, max: number) =>
        `超过 ${min.toLocaleString('en-US')} 至 ${max.toLocaleString('en-US')}`,
      rangeOver: (min: number) => `超过 ${min.toLocaleString('en-US')}`,
      disclaimer:
        '按现行《中华人民共和国个人所得税法》及全年一次性奖金计税政策估算，实际以税务规定及年度汇算清缴为准，结果仅供参考。',
      copySummary: (d: {
        bonus: string
        baseIncome: string
        sepTax: string
        sepNet: string
        sepRate: string
        combTax: string
        combNet: string
        combRate: string
        diff: string
        conclusion: string
      }) =>
        [
          '年终奖计税方式对比结果（单独计税 vs 并入综合所得）',
          `税前年终奖：¥${d.bonus}`,
          `全年综合所得应纳税所得额（不含年终奖）：¥${d.baseIncome}`,
          `单独计税：税额 ¥${d.sepTax}（${d.sepRate}%）｜到手 ¥${d.sepNet}`,
          `并入综合所得：税额 ¥${d.combTax}（${d.combRate}%）｜到手 ¥${d.combNet}`,
          `税额差额（单独 − 并入）：${d.diff}`,
          `对比结论：${d.conclusion}`,
          '注：按现行个人所得税法与年终奖计税政策估算，实际以税务规定为准，结果仅供参考。',
        ].join('\n'),
      errors: {
        invalid_bonus_amount: '年终奖金额必须为大于或等于 0 的有效数字。',
        bonus_out_of_range: '年终奖金额超出支持上限（100,000,000）。',
        invalid_annual_taxable_income: '全年综合所得应纳税所得额必须为大于或等于 0 的有效数字。',
        annual_taxable_out_of_range: '全年综合所得应纳税所得额超出支持上限。',
        invalid_annual_salary: '全年税前工资必须为大于或等于 0 的有效数字。',
        annual_salary_out_of_range: '全年税前工资超出支持上限。',
        invalid_annual_social_security: '全年个人三险一金必须为大于或等于 0 的有效数字。',
        annual_social_security_out_of_range: '全年个人三险一金超出支持上限。',
        invalid_annual_special_deduction: '全年专项附加扣除必须为大于或等于 0 的有效数字。',
        annual_special_deduction_out_of_range: '全年专项附加扣除超出支持上限。',
      } as Record<BonusTaxComparisonErrorCode, string>,
    }
  }, [language])

  const outcome = useMemo(
    () =>
      compareBonusTaxMethods({
        bonusAmount,
        incomeMode,
        annualTaxableIncome,
        annualSalary,
        annualSocialSecurity,
        annualSpecialDeduction,
      }),
    [
      bonusAmount,
      incomeMode,
      annualTaxableIncome,
      annualSalary,
      annualSocialSecurity,
      annualSpecialDeduction,
    ]
  )

  const applyPreset = (preset: ScenarioPreset) => {
    setBonusAmount(preset.bonusAmount)
    setIncomeMode(preset.incomeMode)
    setAnnualTaxableIncome(preset.annualTaxableIncome)
    setAnnualSalary(preset.annualSalary)
    setAnnualSocialSecurity(preset.annualSocialSecurity)
    setAnnualSpecialDeduction(preset.annualSpecialDeduction)
  }

  const handleClear = () => {
    setBonusAmount('')
    setAnnualTaxableIncome('0')
    setAnnualSalary('0')
    setAnnualSocialSecurity('0')
    setAnnualSpecialDeduction('0')
  }

  const formatSignedDiff = (diff: number): string => {
    if (diff === 0) return '¥0.00'
    return diff > 0 ? `+¥${formatMoney(diff)}` : `-¥${formatMoney(Math.abs(diff))}`
  }

  const copyText = useMemo(() => {
    if (!outcome.ok) return ''
    const d = outcome.data
    const conclusion =
      d.betterMethod === 'separate'
        ? `${ui.betterSeparate} (${ui.savingsSubtitle(formatMoney(d.taxSavings))})`
        : d.betterMethod === 'combined'
          ? `${ui.betterCombined} (${ui.savingsSubtitle(formatMoney(d.taxSavings))})`
          : ui.betterEqual
    return ui.copySummary({
      bonus: formatMoney(d.bonusAmount),
      baseIncome: formatMoney(d.combined.baseTaxableIncome),
      sepTax: formatMoney(d.separate.bonusTax),
      sepNet: formatMoney(d.separate.netBonus),
      sepRate: formatNumberTrim(d.separate.effectiveTaxRate),
      combTax: formatMoney(d.combined.bonusTax),
      combNet: formatMoney(d.combined.netBonus),
      combRate: formatNumberTrim(d.combined.effectiveTaxRate),
      diff: formatSignedDiff(d.taxDifference),
      conclusion,
    })
  }, [outcome, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Input Card */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Scale className="w-5 h-5 text-orange-500" />
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {ui.inputTitle}
              </h2>
            </div>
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

          {/* Scenario Presets */}
          <div className="space-y-1.5">
            <div className="text-xs font-medium text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-orange-500" />
              <span>{ui.presetsLabel}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {SCENARIO_PRESETS.map(preset => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="px-2.5 py-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-800/60 text-xs font-medium text-gray-700 dark:text-gray-200 hover:border-orange-400 hover:text-orange-600 dark:hover:text-orange-400 transition-colors"
                >
                  {ui.presetNames[preset.id]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-1">
            {/* Left: Bonus Input */}
            <div className="lg:col-span-5 space-y-3">
              <div>
                <label
                  htmlFor="bonus-comparison-amount"
                  className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5"
                >
                  {ui.bonusLabel}
                </label>
                <input
                  id="bonus-comparison-amount"
                  type="number"
                  min={0}
                  step="any"
                  value={bonusAmount}
                  onChange={e => setBonusAmount(e.target.value)}
                  placeholder={ui.bonusPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-base font-mono font-semibold text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
                />
              </div>

              <div className="space-y-1.5">
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.quickBonusesLabel}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_BONUSES.map(val => {
                    const active = Number(bonusAmount) === val && bonusAmount.trim() !== ''
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setBonusAmount(String(val))}
                        className={`px-2.5 py-1 rounded-md text-xs font-mono border transition-colors ${
                          active
                            ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 font-semibold'
                            : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                        }`}
                      >
                        ¥{val.toLocaleString('en-US')}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Right: Comprehensive Income Inputs */}
            <div className="lg:col-span-7 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-gray-600 dark:text-gray-400 flex items-center gap-1.5">
                  <Calculator className="w-3.5 h-3.5 text-orange-500" />
                  {ui.incomeModeTitle}
                </span>
                <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 p-0.5">
                  <button
                    type="button"
                    onClick={() => setIncomeMode('taxable')}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                      incomeMode === 'taxable'
                        ? 'bg-white dark:bg-gray-900 text-orange-600 dark:text-orange-400 shadow-sm'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                    }`}
                  >
                    {ui.modeTaxable}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIncomeMode('salary')}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                      incomeMode === 'salary'
                        ? 'bg-white dark:bg-gray-900 text-orange-600 dark:text-orange-400 shadow-sm'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                    }`}
                  >
                    {ui.modeSalary}
                  </button>
                </div>
              </div>

              {incomeMode === 'taxable' ? (
                <div className="space-y-2">
                  <label
                    htmlFor="annual-taxable-income"
                    className="block text-xs font-medium text-gray-600 dark:text-gray-400"
                  >
                    {ui.annualTaxableLabel}
                  </label>
                  <input
                    id="annual-taxable-income"
                    type="number"
                    min={0}
                    step="any"
                    value={annualTaxableIncome}
                    onChange={e => setAnnualTaxableIncome(e.target.value)}
                    placeholder={ui.annualTaxablePlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-base font-mono font-semibold text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
                  />
                  <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                    {ui.annualTaxableHint}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label
                        htmlFor="annual-salary-input"
                        className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1"
                      >
                        {ui.annualSalaryLabel}
                      </label>
                      <input
                        id="annual-salary-input"
                        type="number"
                        min={0}
                        step="any"
                        value={annualSalary}
                        onChange={e => setAnnualSalary(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm font-mono text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="annual-social-input"
                        className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1"
                      >
                        {ui.annualSocialLabel}
                      </label>
                      <input
                        id="annual-social-input"
                        type="number"
                        min={0}
                        step="any"
                        value={annualSocialSecurity}
                        onChange={e => setAnnualSocialSecurity(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm font-mono text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="annual-special-input"
                        className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1"
                      >
                        {ui.annualSpecialLabel}
                      </label>
                      <input
                        id="annual-special-input"
                        type="number"
                        min={0}
                        step="any"
                        value={annualSpecialDeduction}
                        onChange={e => setAnnualSpecialDeduction(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm font-mono text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
                      />
                    </div>
                  </div>
                  {outcome.ok && outcome.data.salarySummary && (
                    <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200/70 dark:border-gray-700/60 px-3 py-2 text-xs font-mono text-gray-700 dark:text-gray-300">
                      {ui.salaryEstimateText({
                        salary: formatMoney(outcome.data.salarySummary.annualSalary),
                        social: formatMoney(outcome.data.salarySummary.annualSocialSecurity),
                        basic: formatMoney(ANNUAL_BASIC_DEDUCTION),
                        special: formatMoney(outcome.data.salarySummary.annualSpecialDeduction),
                        estimated: formatMoney(outcome.data.salarySummary.estimatedTaxableIncome),
                        raw: outcome.data.salarySummary.rawComprehensiveNet,
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Validation Errors */}
          {'errors' in outcome && (() => {
            const visibleErrors = outcome.errors.filter(
              code => !(code === 'invalid_bonus_amount' && bonusAmount.trim() === '')
            )
            if (visibleErrors.length === 0) return null
            return (
              <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3.5 text-xs sm:text-sm text-red-700 dark:text-red-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <ul className="space-y-1">
                  {visibleErrors.map(code => (
                    <li key={code}>{ui.errors[code]}</li>
                  ))}
                </ul>
              </div>
            )
          })()}
        </div>

        {/* Result Section */}
        {outcome.ok ? (
          <div className="space-y-5">
            {/* Conclusion Banner */}
            <div
              className={`rounded-xl border p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 ${
                outcome.data.betterMethod === 'equal'
                  ? 'border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/25 text-blue-900 dark:text-blue-200'
                  : 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/80 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
              }`}
            >
              <div className="flex items-center gap-3">
                <Award className="w-6 h-6 flex-shrink-0" />
                <div>
                  <div className="text-sm sm:text-base font-bold">
                    {outcome.data.betterMethod === 'separate'
                      ? ui.betterSeparate
                      : outcome.data.betterMethod === 'combined'
                        ? ui.betterCombined
                        : ui.betterEqual}
                  </div>
                  <div className="text-xs sm:text-sm opacity-90 mt-0.5">
                    {outcome.data.betterMethod === 'equal'
                      ? ui.equalSubtitle
                      : ui.savingsSubtitle(formatMoney(outcome.data.taxSavings))}
                  </div>
                </div>
              </div>
              <div className="text-right font-mono">
                <div className="text-lg sm:text-xl font-bold">
                  {outcome.data.betterMethod === 'equal'
                    ? '¥0.00'
                    : `+¥${formatMoney(outcome.data.taxSavings)}`}
                </div>
              </div>
            </div>

            {/* Cliff / Threshold Alert */}
            {outcome.data.cliffAnalysis.status === 'in_cliff' &&
              outcome.data.cliffAnalysis.range && (
                <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/90 dark:bg-amber-950/35 p-4 text-xs sm:text-sm text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0 text-amber-600 dark:text-amber-400" />
                  <div>
                    <div className="font-semibold">{ui.cliffInTitle}</div>
                    <p className="mt-1 leading-relaxed">
                      {ui.cliffInBody({
                        bonus: formatMoney(outcome.data.bonusAmount),
                        threshold: formatMoney(outcome.data.cliffAnalysis.range.threshold),
                        maxInefficient: formatMoney(
                          outcome.data.cliffAnalysis.range.maxInefficient
                        ),
                        extraTax: formatMoney(outcome.data.cliffAnalysis.extraTaxOverThreshold),
                        netLoss: formatMoney(outcome.data.cliffAnalysis.netLossVsThreshold),
                        fromRate: formatNumberTrim(
                          outcome.data.cliffAnalysis.range.fromRate * 100
                        ),
                        toRate: formatNumberTrim(outcome.data.cliffAnalysis.range.toRate * 100),
                      })}
                    </p>
                  </div>
                </div>
              )}

            {outcome.data.cliffAnalysis.status === 'near_threshold' &&
              outcome.data.cliffAnalysis.range && (
                <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/25 p-4 text-xs sm:text-sm text-amber-800 dark:text-amber-200 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0 text-amber-500" />
                  <div>
                    <div className="font-semibold">{ui.cliffNearTitle}</div>
                    <p className="mt-1 leading-relaxed">
                      {ui.cliffNearBody({
                        bonus: formatMoney(outcome.data.bonusAmount),
                        threshold: formatMoney(outcome.data.cliffAnalysis.range.threshold),
                        fromRate: formatNumberTrim(
                          outcome.data.cliffAnalysis.range.fromRate * 100
                        ),
                        toRate: formatNumberTrim(outcome.data.cliffAnalysis.range.toRate * 100),
                        jumpDelta: formatMoney(
                          outcome.data.cliffAnalysis.range.jumpDeltaAtThreshold
                        ),
                      })}
                    </p>
                  </div>
                </div>
              )}

            {/* Side-by-Side Comparison Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Method A: Separate */}
              <div
                className={`rounded-xl border bg-white dark:bg-gray-900 p-5 space-y-4 transition-colors ${
                  outcome.data.betterMethod === 'separate'
                    ? 'border-emerald-400 dark:border-emerald-600 ring-1 ring-emerald-500/20'
                    : 'border-gray-200 dark:border-gray-800'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-gray-900 dark:text-gray-100">
                      {ui.separateTitle}
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      {ui.separateSubtitle}
                    </p>
                  </div>
                  {outcome.data.betterMethod === 'separate' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex-shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {ui.recommendedBadge}
                    </span>
                  )}
                  {outcome.data.betterMethod === 'equal' && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 flex-shrink-0">
                      {ui.tieBadge}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-3 sm:col-span-1 rounded-lg bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200/70 dark:border-rose-900/50 p-3">
                    <div className="text-xs text-rose-700 dark:text-rose-400">
                      {ui.labelBonusTax}
                    </div>
                    <div className="mt-1 text-lg font-bold font-mono text-rose-700 dark:text-rose-300">
                      ¥{formatMoney(outcome.data.separate.bonusTax)}
                    </div>
                  </div>
                  <div className="col-span-3 sm:col-span-1 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/70 dark:border-emerald-900/50 p-3">
                    <div className="text-xs text-emerald-700 dark:text-emerald-400">
                      {ui.labelNetBonus}
                    </div>
                    <div className="mt-1 text-lg font-bold font-mono text-emerald-700 dark:text-emerald-300">
                      ¥{formatMoney(outcome.data.separate.netBonus)}
                    </div>
                  </div>
                  <div className="col-span-3 sm:col-span-1 rounded-lg bg-gray-50 dark:bg-gray-800/50 border border-gray-200/70 dark:border-gray-700/60 p-3">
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
                    <span className="text-gray-500 dark:text-gray-400">{ui.labelBracket}</span>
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
                  <div className="py-2 flex items-center justify-between gap-2">
                    <span className="text-gray-500 dark:text-gray-400">{ui.labelRegularTax}</span>
                    <span className="font-mono text-gray-700 dark:text-gray-300">
                      ¥{formatMoney(outcome.data.separate.regularAnnualTax)}
                    </span>
                  </div>
                  <div className="py-2 flex items-center justify-between gap-2 font-medium">
                    <span className="text-gray-700 dark:text-gray-300">{ui.labelTotalAnnualTax}</span>
                    <span className="font-mono text-gray-900 dark:text-gray-100">
                      ¥{formatMoney(outcome.data.separate.totalAnnualTax)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Method B: Combined */}
              <div
                className={`rounded-xl border bg-white dark:bg-gray-900 p-5 space-y-4 transition-colors ${
                  outcome.data.betterMethod === 'combined'
                    ? 'border-emerald-400 dark:border-emerald-600 ring-1 ring-emerald-500/20'
                    : 'border-gray-200 dark:border-gray-800'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-gray-900 dark:text-gray-100">
                      {ui.combinedTitle}
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      {ui.combinedSubtitle}
                    </p>
                  </div>
                  {outcome.data.betterMethod === 'combined' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex-shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {ui.recommendedBadge}
                    </span>
                  )}
                  {outcome.data.betterMethod === 'equal' && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 flex-shrink-0">
                      {ui.tieBadge}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-3 sm:col-span-1 rounded-lg bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200/70 dark:border-rose-900/50 p-3">
                    <div className="text-xs text-rose-700 dark:text-rose-400">
                      {ui.labelBonusTax}
                    </div>
                    <div className="mt-1 text-lg font-bold font-mono text-rose-700 dark:text-rose-300">
                      ¥{formatMoney(outcome.data.combined.bonusTax)}
                    </div>
                  </div>
                  <div className="col-span-3 sm:col-span-1 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/70 dark:border-emerald-900/50 p-3">
                    <div className="text-xs text-emerald-700 dark:text-emerald-400">
                      {ui.labelNetBonus}
                    </div>
                    <div className="mt-1 text-lg font-bold font-mono text-emerald-700 dark:text-emerald-300">
                      ¥{formatMoney(outcome.data.combined.netBonus)}
                    </div>
                  </div>
                  <div className="col-span-3 sm:col-span-1 rounded-lg bg-gray-50 dark:bg-gray-800/50 border border-gray-200/70 dark:border-gray-700/60 p-3">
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
                    <span className="text-gray-500 dark:text-gray-400">{ui.labelBeforeIncome}</span>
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
                    <span className="text-gray-500 dark:text-gray-400">{ui.labelAfterIncome}</span>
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
                      {ui.combinedFormula(
                        formatMoney(outcome.data.combined.totalAnnualTax),
                        formatMoney(outcome.data.combined.regularAnnualTax)
                      )}
                    </span>
                  </div>
                  <div className="py-2 flex items-center justify-between gap-2 font-medium">
                    <span className="text-gray-700 dark:text-gray-300">{ui.labelTotalAnnualTax}</span>
                    <span className="font-mono text-gray-900 dark:text-gray-100">
                      ¥{formatMoney(outcome.data.combined.totalAnnualTax)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Visual Proportion Bars */}
            {outcome.data.bonusAmount > 0 && (
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-orange-500" />
                  <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                    {ui.visualTitle}
                  </h3>
                </div>
                <div className="space-y-3 text-xs">
                  {[
                    {
                      label: ui.winnerSeparate,
                      net: outcome.data.separate.netBonus,
                      tax: outcome.data.separate.bonusTax,
                      rate: outcome.data.separate.effectiveTaxRate,
                    },
                    {
                      label: ui.winnerCombined,
                      net: outcome.data.combined.netBonus,
                      tax: outcome.data.combined.bonusTax,
                      rate: outcome.data.combined.effectiveTaxRate,
                    },
                  ].map(item => {
                    const netPct = Math.max(
                      0,
                      Math.min(100, (item.net / outcome.data.bonusAmount) * 100)
                    )
                    const taxPct = Math.max(0, 100 - netPct)
                    return (
                      <div key={item.label} className="space-y-1">
                        <div className="flex items-center justify-between font-medium text-gray-700 dark:text-gray-300">
                          <span>{item.label}</span>
                          <span className="font-mono">
                            {ui.labelNetBonus}: ¥{formatMoney(item.net)} | {ui.labelBonusTax}: ¥
                            {formatMoney(item.tax)} ({formatNumberTrim(item.rate)}%)
                          </span>
                        </div>
                        <div className="h-3 w-full rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800 flex">
                          <div
                            className="bg-emerald-500 transition-all duration-300"
                            style={{ width: `${netPct}%` }}
                          />
                          <div
                            className="bg-rose-500 transition-all duration-300"
                            style={{ width: `${taxPct}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Side-by-Side Metric Table */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-100 dark:border-gray-800 flex items-center gap-2">
                <Scale className="w-4 h-4 text-orange-500" />
                <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  {ui.compareTableTitle}
                </h3>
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
                        {ui.metricBonusTax}
                      </td>
                      <td className="px-4 py-2.5 text-right text-rose-600 dark:text-rose-400">
                        ¥{formatMoney(outcome.data.separate.bonusTax)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-rose-600 dark:text-rose-400">
                        ¥{formatMoney(outcome.data.combined.bonusTax)}
                      </td>
                      <td className="px-5 py-2.5 text-right">
                        {formatSignedDiff(outcome.data.taxDifference)}
                      </td>
                    </tr>
                    <tr className="bg-emerald-50/40 dark:bg-emerald-950/15 font-semibold">
                      <td className="px-5 py-2.5 font-sans text-emerald-800 dark:text-emerald-300">
                        {ui.metricNetBonus}
                      </td>
                      <td className="px-4 py-2.5 text-right text-emerald-700 dark:text-emerald-300">
                        ¥{formatMoney(outcome.data.separate.netBonus)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-emerald-700 dark:text-emerald-300">
                        ¥{formatMoney(outcome.data.combined.netBonus)}
                      </td>
                      <td className="px-5 py-2.5 text-right text-emerald-700 dark:text-emerald-300">
                        {formatSignedDiff(
                          outcome.data.separate.netBonus - outcome.data.combined.netBonus
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-2.5 font-sans text-gray-600 dark:text-gray-400">
                        {ui.metricEffectiveRate}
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
                    <tr>
                      <td className="px-5 py-2.5 font-sans text-gray-700 dark:text-gray-300">
                        {ui.metricTotalAnnualTax}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        ¥{formatMoney(outcome.data.separate.totalAnnualTax)}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        ¥{formatMoney(outcome.data.combined.totalAnnualTax)}
                      </td>
                      <td className="px-5 py-2.5 text-right">
                        {formatSignedDiff(
                          outcome.data.separate.totalAnnualTax -
                            outcome.data.combined.totalAnnualTax
                        )}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Key Threshold Milestone Comparison */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-100 dark:border-gray-800">
                <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  {ui.milestoneTitle}
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-gray-50 dark:bg-gray-800/60 text-gray-500 dark:text-gray-400">
                    <tr>
                      <th className="text-left font-medium px-4 py-2.5">{ui.colBonusAmount}</th>
                      <th className="text-right font-medium px-4 py-2.5">{ui.colSepTax}</th>
                      <th className="text-right font-medium px-4 py-2.5">{ui.colCombTax}</th>
                      <th className="text-right font-medium px-4 py-2.5">{ui.colTaxDiff}</th>
                      <th className="text-right font-medium px-4 py-2.5">{ui.colWinner}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800 font-mono">
                    {outcome.data.milestones.map(row => {
                      const isCurrent = row.bonusAmount === outcome.data.bonusAmount
                      return (
                        <tr
                          key={row.bonusAmount}
                          className={
                            isCurrent
                              ? 'bg-orange-50/70 dark:bg-orange-950/25 font-semibold'
                              : 'hover:bg-gray-50/70 dark:hover:bg-gray-800/30'
                          }
                        >
                          <td className="px-4 py-2 text-gray-900 dark:text-gray-100">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span>¥{row.bonusAmount.toLocaleString('en-US')}</span>
                              {isCurrent && (
                                <span className="px-1.5 py-0.5 rounded bg-orange-100 dark:bg-orange-900/60 text-orange-700 dark:text-orange-300 font-sans text-[10px]">
                                  {ui.currentTag}
                                </span>
                              )}
                              {row.inCliff && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 font-sans text-[10px]">
                                  {ui.cliffTag}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-2 text-right">¥{formatMoney(row.separateTax)}</td>
                          <td className="px-4 py-2 text-right">¥{formatMoney(row.combinedTax)}</td>
                          <td className="px-4 py-2 text-right">
                            {formatSignedDiff(row.difference)}
                          </td>
                          <td className="px-4 py-2 text-right font-sans">
                            <span
                              className={
                                row.betterMethod === 'separate'
                                  ? 'text-blue-600 dark:text-blue-400 font-medium'
                                  : row.betterMethod === 'combined'
                                    ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                                    : 'text-gray-500'
                              }
                            >
                              {row.betterMethod === 'separate'
                                ? ui.winnerSeparate
                                : row.betterMethod === 'combined'
                                  ? ui.winnerCombined
                                  : ui.winnerEqual}
                            </span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          bonusAmount.trim() === '' && (
            <div className="rounded-xl border border-dashed border-gray-300 dark:border-gray-700 p-8 text-center text-sm text-gray-500 dark:text-gray-400">
              {ui.emptyHint}
            </div>
          )
        )}

        {/* Reference Brackets & Cliff Table */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-gray-100 dark:border-gray-800">
            <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
              {ui.refTitle}
            </h3>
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
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800 font-mono">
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
                          <td className="px-4 py-2">{b.level}</td>
                          <td className="px-3 py-2 font-sans">{rangeLabel}</td>
                          <td className="px-3 py-2 text-right">
                            {formatNumberTrim(b.rate * 100)}%
                          </td>
                          <td className="px-4 py-2 text-right">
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
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800 font-mono">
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
                          <td className="px-4 py-2">{b.level}</td>
                          <td className="px-3 py-2 font-sans">{rangeLabel}</td>
                          <td className="px-3 py-2 text-right">
                            {formatNumberTrim(b.rate * 100)}%
                          </td>
                          <td className="px-4 py-2 text-right">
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

          <div className="border-t border-gray-100 dark:border-gray-800">
            <div className="px-5 py-2.5 bg-gray-50/70 dark:bg-gray-800/40 text-xs font-medium text-gray-600 dark:text-gray-300">
              {ui.cliffRefTitle}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-gray-50 dark:bg-gray-800/60 text-gray-500 dark:text-gray-400">
                  <tr>
                    <th className="text-left font-medium px-4 py-2">{ui.colCliffRange}</th>
                    <th className="text-right font-medium px-4 py-2">{ui.colRateJump}</th>
                    <th className="text-right font-medium px-4 py-2">{ui.colJumpDelta}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800 font-mono">
                  {SEPARATE_CLIFF_RANGES.map(c => (
                    <tr key={c.threshold} className="text-gray-700 dark:text-gray-300">
                      <td className="px-4 py-2">
                        ¥{formatMoney(c.threshold)} – ¥{formatMoney(c.maxInefficient)}
                      </td>
                      <td className="px-4 py-2 text-right text-amber-600 dark:text-amber-400">
                        {formatNumberTrim(c.fromRate * 100)}% → {formatNumberTrim(c.toRate * 100)}%
                      </td>
                      <td className="px-4 py-2 text-right text-rose-600 dark:text-rose-400">
                        +¥{formatMoney(c.jumpDeltaAtThreshold)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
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
