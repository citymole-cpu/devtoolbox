import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  CHILD_EDUCATION_PER_CHILD,
  CONTINUING_EDUCATION_MONTHLY,
  ELDERLY_CARE_ONLY_CHILD_MONTHLY,
  ELDERLY_CARE_SHARED_MAX_MONTHLY,
  HOUSING_LOAN_INTEREST_MONTHLY,
  HOUSING_RENT_TIER_AMOUNTS,
  INFANT_CARE_PER_CHILD,
  MAX_DEPENDENT_COUNT,
  MONTHLY_TAX_BRACKETS,
  SERIOUS_ILLNESS_MAX_ANNUAL,
  TAX_TABLE_VERSION_DATE,
  calculateSpecialDeduction,
  createDefaultSpecialDeductionSettings,
  type ElderlyCareMode,
  type HousingRentTier,
  type SpecialDeductionErrorCode,
  type SpecialDeductionItemKey,
  type SpecialDeductionSettings,
} from '../../lib/specialDeductionCalculator'
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Calculator,
  CheckSquare,
  Info,
  Layers,
  PiggyBank,
  Receipt,
  RotateCcw,
  Square,
  Trash2,
} from 'lucide-react'

const QUICK_SALARIES = [10000, 15000, 20000, 30000, 50000] as const
const RENT_TIERS: readonly HousingRentTier[] = ['tier1', 'tier2', 'tier3']
const ELDERLY_SHARED_PRESETS = [1500, 1000, 750] as const

const ITEM_BAR_COLORS: Record<SpecialDeductionItemKey, { bg: string; dot: string }> = {
  childEducation: { bg: 'bg-orange-500', dot: 'bg-orange-500' },
  infantCare: { bg: 'bg-amber-500', dot: 'bg-amber-500' },
  continuingEducation: { bg: 'bg-sky-500', dot: 'bg-sky-500' },
  housingLoanInterest: { bg: 'bg-indigo-500', dot: 'bg-indigo-500' },
  housingRent: { bg: 'bg-teal-500', dot: 'bg-teal-500' },
  elderlyCare: { bg: 'bg-emerald-500', dot: 'bg-emerald-500' },
  seriousIllness: { bg: 'bg-rose-500', dot: 'bg-rose-500' },
}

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

export default function SpecialDeductionCalculator() {
  const { language } = useI18n()

  const [monthlySalary, setMonthlySalary] = useState<string>('20000')
  const [socialSecurity, setSocialSecurity] = useState<string>('3000')
  const [deductions, setDeductions] = useState<SpecialDeductionSettings>(() =>
    createDefaultSpecialDeductionSettings()
  )

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        inputSectionTitle: 'Income & 7 Special Additional Deductions',
        resetDefaults: 'Reset Preset',
        clear: 'Clear',
        copyResult: 'Copy Result',
        salaryLabel: 'Monthly Gross Salary (CNY)',
        salaryPlaceholder: 'e.g. 20000',
        quickPresets: 'Quick Presets',
        socialLabel: 'Monthly Social Security & Housing Fund (CNY)',
        socialPlaceholder: 'e.g. 3000',
        socialHint:
          'Personal monthly contribution for pension, medical, unemployment & housing fund (optional, defaults to 0).',
        sevenItemsTitle: '7 Special Additional Deductions (Toggle & Configure)',
        monthlyDeductionBadge: (amt: string) => `Monthly Deductible: ¥${amt}`,
        perMonthUnit: 'CNY/mo',
        perYearUnit: 'CNY/yr',
        annualOnlyTag: 'Annual Settlement',
        childCountLabel: 'Children',
        infantCountLabel: 'Infants (<3 yrs)',
        fixedMonthlyLabel: 'Standard Quota',
        rentTierLabels: {
          tier1: 'Tier 1 City · ¥1,500',
          tier2: 'Tier 2 City · ¥1,100',
          tier3: 'Tier 3 City · ¥800',
        } as Record<HousingRentTier, string>,
        rentTierDesc: {
          tier1: 'Municipalities, provincial capitals & major cities',
          tier2: 'Cities with urban population > 1M',
          tier3: 'Cities with urban population ≤ 1M',
        } as Record<HousingRentTier, string>,
        elderlyModeOnlyChild: 'Only Child (¥2,000)',
        elderlyModeShared: 'Shared Split (≤¥1,500)',
        elderlySharedLabel: 'Monthly Shared Amount (CNY)',
        seriousIllnessLabel: 'Annual Qualifying Expense (CNY/yr)',
        itemMeta: {
          childEducation: {
            label: 'Child Education',
            hint: `Reference: ¥${CHILD_EDUCATION_PER_CHILD.toLocaleString('en-US')}/mo per child`,
          },
          infantCare: {
            label: 'Infant Care (Under Age 3)',
            hint: `Reference: ¥${INFANT_CARE_PER_CHILD.toLocaleString('en-US')}/mo per infant`,
          },
          continuingEducation: {
            label: 'Continuing Education',
            hint: `Reference: ¥${CONTINUING_EDUCATION_MONTHLY}/mo (degree/diploma education)`,
          },
          housingLoanInterest: {
            label: 'Housing Loan Interest',
            hint: `Reference: ¥${HOUSING_LOAN_INTEREST_MONTHLY.toLocaleString('en-US')}/mo (first-home loan; cannot combine with rent)`,
          },
          housingRent: {
            label: 'Housing Rent',
            hint: 'Reference: ¥1,500 / ¥1,100 / ¥800 per month by city tier',
          },
          elderlyCare: {
            label: 'Elderly Care',
            hint: `Reference: ¥${ELDERLY_CARE_ONLY_CHILD_MONTHLY.toLocaleString('en-US')}/mo (only child) or up to ¥${ELDERLY_CARE_SHARED_MAX_MONTHLY.toLocaleString('en-US')}/mo shared`,
          },
          seriousIllness: {
            label: 'Serious Illness Medical',
            hint: `Actual qualifying out-of-pocket expense up to ¥${SERIOUS_ILLNESS_MAX_ANNUAL.toLocaleString('en-US')}/yr (converted to monthly average)`,
          },
        } as Record<SpecialDeductionItemKey, { label: string; hint: string }>,
        loanRentOverlapTitle: 'Policy Notice: Housing Loan Interest & Housing Rent Overlap',
        loanRentOverlapBody:
          'Under current IIT rules, housing loan interest and housing rent cannot be claimed simultaneously within the same tax year. Both are summed here for estimation only.',
        excessDeductionNote:
          'Total special deductions exceed taxable income before special deductions; monthly income tax is reduced to ¥0.00.',
        emptyHint:
          'Enter a valid monthly gross salary and configure your special additional deductions to calculate monthly deductible totals and tax savings.',
        cardMonthlyDeductible: 'Monthly Deductible Total',
        cardMonthlyDeductibleSub: (annual: string) => `Annualized: ¥${annual}/yr`,
        cardMonthlySaving: 'Monthly Tax Saving',
        cardMonthlySavingSub: (pct: string) =>
          Number(pct) > 0 ? `${pct}% tax reduction` : 'No tax payable before deduction',
        cardAfterTax: 'Monthly Tax After Deduction',
        cardAfterTaxSub: (beforeTax: string) => `Before deduction: ¥${beforeTax}`,
        cardAnnualSaving: 'Estimated Annual Saving',
        cardAnnualSavingSub: (beforeAnn: string, afterAnn: string) =>
          `Annual tax ¥${beforeAnn} → ¥${afterAnn}`,
        compositionTitle: '7-Item Deduction Composition Breakdown',
        compositionEmpty: 'No special deductions enabled yet. Enable items above to view the breakdown bar.',
        colItem: 'Deduction Item',
        colStatus: 'Status',
        colMonthlyAmt: 'Monthly Eq.',
        colAnnualAmt: 'Annual',
        colShare: 'Share',
        statusEnabled: 'Enabled',
        statusDisabled: 'Off',
        comparisonTitle: 'Pre-Deduction vs. Post-Deduction Tax Comparison',
        colMetric: 'Metric',
        colBefore: 'Before Special Deductions',
        colAfter: 'After Special Deductions',
        colDiff: 'Difference / Saving',
        rowGrossSalary: 'Monthly Gross Salary',
        rowSocialSecurity: 'Social Security & Fund',
        rowBasicDeduction: 'Basic Deduction',
        rowSpecialDeduction: 'Special Additional Deductions',
        rowTaxableIncome: 'Monthly Taxable Income',
        rowTaxBracket: 'Applicable Rate & Quick Deduction',
        rowMonthlyTax: 'Monthly Income Tax',
        rowNetIncome: 'Monthly Take-Home Pay',
        rowAnnualTax: 'Annualized Income Tax',
        tierBadge: (level: number, rate: number, quick: number) =>
          level > 0
            ? `Tier ${level} · ${formatNumberTrim(rate * 100)}% (Quick −¥${formatMoney(quick)})`
            : 'Exempt (0%)',
        refTableTitle: `China 7-Tier Monthly IIT Brackets (3%–45% · Reference ${TAX_TABLE_VERSION_DATE})`,
        colTier: 'Tier',
        colTierRange: 'Monthly Taxable Range (CNY)',
        colRate: 'Rate',
        colQuick: 'Quick Deduction',
        tagBefore: 'Before',
        tagAfter: 'After',
        rangeUpTo: (max: number) => `≤ ${max.toLocaleString('en-US')}`,
        rangeBetween: (min: number, max: number) =>
          `${min.toLocaleString('en-US')} – ${max.toLocaleString('en-US')}`,
        rangeOver: (min: number) => `> ${min.toLocaleString('en-US')}`,
        disclaimer:
          'Deduction quotas and tax brackets shown above are current policy reference values for estimation only. Policy adjustments are subject to official announcements by tax authorities, and results are for reference only.',
        copySummary: (d: {
          salary: string
          social: string
          monthlyDed: string
          annualDed: string
          taxableBefore: string
          taxableAfter: string
          taxBefore: string
          taxAfter: string
          monthlySaving: string
          annualSaving: string
        }) =>
          [
            'Individual Income Tax Special Additional Deduction Estimate',
            `Monthly Gross Salary: ¥${d.salary} | Social Security & Fund: ¥${d.social}`,
            `Monthly Special Deductions: ¥${d.monthlyDed} (Annual: ¥${d.annualDed})`,
            `Monthly Taxable Income: ¥${d.taxableBefore} → ¥${d.taxableAfter}`,
            `Monthly IIT: ¥${d.taxBefore} → ¥${d.taxAfter} (Monthly Saving: ¥${d.monthlySaving})`,
            `Estimated Annual Tax Saving: ¥${d.annualSaving}`,
            'Note: Policy reference values only; subject to official announcements.',
          ].join('\n'),
        errors: {
          invalid_monthly_salary: 'Monthly gross salary must be a valid number greater than 0.',
          monthly_salary_out_of_range: 'Monthly gross salary exceeds the maximum supported limit.',
          invalid_social_security: 'Social security & housing fund must be a non-negative number.',
          social_security_out_of_range: 'Social security & housing fund exceeds the maximum supported limit.',
          social_exceeds_salary: 'Social security & housing fund cannot exceed monthly gross salary.',
          invalid_child_count: `Number of children must be an integer between 1 and ${MAX_DEPENDENT_COUNT}.`,
          invalid_infant_count: `Number of infants must be an integer between 1 and ${MAX_DEPENDENT_COUNT}.`,
          invalid_elderly_shared_amount: 'Shared elderly care deduction must be a valid number greater than 0.',
          elderly_shared_exceeds_limit: `Non-only-child shared elderly care deduction cannot exceed ¥${ELDERLY_CARE_SHARED_MAX_MONTHLY.toLocaleString('en-US')}/month.`,
          invalid_serious_illness_amount: 'Serious illness medical amount must be a valid number greater than 0.',
          serious_illness_exceeds_limit: `Serious illness medical deduction cannot exceed ¥${SERIOUS_ILLNESS_MAX_ANNUAL.toLocaleString('en-US')}/year.`,
        } as Record<SpecialDeductionErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        inputSectionTitle: '給与・7項目特別付加控除の設定',
        resetDefaults: '初期値に戻す',
        clear: 'クリア',
        copyResult: '結果をコピー',
        salaryLabel: '月収（税引前・元）',
        salaryPlaceholder: '例: 20000',
        quickPresets: 'よく使う月収',
        socialLabel: '五険一金（社保・公積金）月額（元）',
        socialPlaceholder: '例: 3000',
        socialHint: '養老・医療・失業保険および住宅公積金の個人負担月額（空欄時は 0）。',
        sevenItemsTitle: '7項目の特別付加控除（オン/オフ・人数・区分設定）',
        monthlyDeductionBadge: (amt: string) => `月間控除合計: ¥${amt}`,
        perMonthUnit: '元/月',
        perYearUnit: '元/年',
        annualOnlyTag: '年度精算',
        childCountLabel: '人数',
        infantCountLabel: '人数（3歳未満）',
        fixedMonthlyLabel: '基準月額',
        rentTierLabels: {
          tier1: '第1区分 · ¥1,500',
          tier2: '第2区分 · ¥1,100',
          tier3: '第3区分 · ¥800',
        } as Record<HousingRentTier, string>,
        rentTierDesc: {
          tier1: '直轄市・省都・計画単列市など',
          tier2: '市区人口 100 万人超の都市',
          tier3: '市区人口 100 万人以下の都市',
        } as Record<HousingRentTier, string>,
        elderlyModeOnlyChild: '一人っ子（¥2,000）',
        elderlyModeShared: '按分（上限 ¥1,500）',
        elderlySharedLabel: '月額按分控除額（元）',
        seriousIllnessLabel: '年間対象医療費（元/年）',
        itemMeta: {
          childEducation: {
            label: '子女教育',
            hint: `参考基準：子1人あたり ¥${CHILD_EDUCATION_PER_CHILD.toLocaleString('en-US')}/月`,
          },
          infantCare: {
            label: '3歳未満乳幼児養育',
            hint: `参考基準：乳幼児1人あたり ¥${INFANT_CARE_PER_CHILD.toLocaleString('en-US')}/月`,
          },
          continuingEducation: {
            label: '継続教育',
            hint: `参考基準：¥${CONTINUING_EDUCATION_MONTHLY}/月（学位・学歴教育）`,
          },
          housingLoanInterest: {
            label: '住宅ローン利息',
            hint: `参考基準：¥${HOUSING_LOAN_INTEREST_MONTHLY.toLocaleString('en-US')}/月（住宅家賃と原則併用不可）`,
          },
          housingRent: {
            label: '住宅家賃',
            hint: '参考基準：都市規模に応じ ¥1,500 / ¥1,100 / ¥800/月',
          },
          elderlyCare: {
            label: '高齢者扶養',
            hint: `参考基準：一人っ子 ¥${ELDERLY_CARE_ONLY_CHILD_MONTHLY.toLocaleString('en-US')}/月、非一人っ子按分上限 ¥${ELDERLY_CARE_SHARED_MAX_MONTHLY.toLocaleString('en-US')}/月`,
          },
          seriousIllness: {
            label: '大病医療',
            hint: `年間上限 ¥${SERIOUS_ILLNESS_MAX_ANNUAL.toLocaleString('en-US')} 内で実費控除（月平均換算で表示）`,
          },
        } as Record<SpecialDeductionItemKey, { label: string; hint: string }>,
        loanRentOverlapTitle: '注意：住宅ローン利息と住宅家賃の同時選択',
        loanRentOverlapBody:
          '現行制度では住宅ローン利息と住宅家賃の同時控除は原則認められていません。ここでは試算のため両方合算しています。',
        excessDeductionNote:
          '特別付加控除の合計が控除前の課税所得を上回っているため、控除後の月間所得税額は ¥0.00 となります。',
        emptyHint:
          '有効な月収と特別付加控除の項目を設定すると、月間控除額と節税額をリアルタイムで試算します。',
        cardMonthlyDeductible: '月間控除合計',
        cardMonthlyDeductibleSub: (annual: string) => `年間合計: ¥${annual}/年`,
        cardMonthlySaving: '月間節税額',
        cardMonthlySavingSub: (pct: string) =>
          Number(pct) > 0 ? `税額を ${pct}% 軽減` : '控除前から非課税',
        cardAfterTax: '控除後の月間所得税',
        cardAfterTaxSub: (beforeTax: string) => `控除前: ¥${beforeTax}`,
        cardAnnualSaving: '年間節税見込額',
        cardAnnualSavingSub: (beforeAnn: string, afterAnn: string) =>
          `年税額 ¥${beforeAnn} → ¥${afterAnn}`,
        compositionTitle: '7項目 控除構成比率バー',
        compositionEmpty: '有効な控除項目がありません。上の項目をオンにすると構成比が表示されます。',
        colItem: '控除項目',
        colStatus: '状態',
        colMonthlyAmt: '月換算額',
        colAnnualAmt: '年間額',
        colShare: '割合',
        statusEnabled: '適用中',
        statusDisabled: '未選択',
        comparisonTitle: '控除前後の所得税比較',
        colMetric: '項目',
        colBefore: '特別付加控除なし',
        colAfter: '特別付加控除あり',
        colDiff: '差額・節税効果',
        rowGrossSalary: '税引前月収',
        rowSocialSecurity: '五険一金控除',
        rowBasicDeduction: '基礎控除（免除額）',
        rowSpecialDeduction: '特別付加控除',
        rowTaxableIncome: '月間課税所得額',
        rowTaxBracket: '適用税率・速算控除',
        rowMonthlyTax: '月間所得税額',
        rowNetIncome: '税引後手取り月収',
        rowAnnualTax: '年換算所得税額',
        tierBadge: (level: number, rate: number, quick: number) =>
          level > 0
            ? `第${level}段階 · ${formatNumberTrim(rate * 100)}%（速算控除 −¥${formatMoney(quick)}）`
            : '非課税 (0%)',
        refTableTitle: `中国 個人所得税 7段階累進税率表（3%–45% · 参考基準 ${TAX_TABLE_VERSION_DATE}）`,
        colTier: '段階',
        colTierRange: '月間課税所得区分（元）',
        colRate: '税率',
        colQuick: '速算控除額',
        tagBefore: '控除前',
        tagAfter: '控除後',
        rangeUpTo: (max: number) => `${max.toLocaleString('en-US')} 以下`,
        rangeBetween: (min: number, max: number) =>
          `${min.toLocaleString('en-US')} 超 〜 ${max.toLocaleString('en-US')}`,
        rangeOver: (min: number) => `${min.toLocaleString('en-US')} 超`,
        disclaimer:
          '上記控除基準および税率表は現行政策の参考値です。政策改定時は公式発表に準拠してください。試算結果は参考用です。',
        copySummary: (d: {
          salary: string
          social: string
          monthlyDed: string
          annualDed: string
          taxableBefore: string
          taxableAfter: string
          taxBefore: string
          taxAfter: string
          monthlySaving: string
          annualSaving: string
        }) =>
          [
            '個人所得税 特別付加控除試算結果',
            `税引前月収: ¥${d.salary}｜五険一金: ¥${d.social}`,
            `月間特別付加控除合計: ¥${d.monthlyDed}（年額: ¥${d.annualDed}）`,
            `月間課税所得: ¥${d.taxableBefore} → ¥${d.taxableAfter}`,
            `月間所得税: ¥${d.taxBefore} → ¥${d.taxAfter}（月間節税: ¥${d.monthlySaving}）`,
            `年間節税見込額: ¥${d.annualSaving}`,
            '※現行政策の参考値に基づく試算です。最新規定は公式案内をご確認ください。',
          ].join('\n'),
        errors: {
          invalid_monthly_salary: '月収は 0 より大きい有効な数値を入力してください。',
          monthly_salary_out_of_range: '月収が対応上限を超えています。',
          invalid_social_security: '五険一金は 0 以上の有効な数値を入力してください。',
          social_security_out_of_range: '五険一金が対応上限を超えています。',
          social_exceeds_salary: '五険一金の額が月収を上回っています。',
          invalid_child_count: `子女の人数は 1〜${MAX_DEPENDENT_COUNT} の整数で入力してください。`,
          invalid_infant_count: `乳幼児の人数は 1〜${MAX_DEPENDENT_COUNT} の整数で入力してください。`,
          invalid_elderly_shared_amount: '高齢者扶養の按分金額は 0 より大きい数値を入力してください。',
          elderly_shared_exceeds_limit: `非一人っ子の高齢者扶養按分上限は ¥${ELDERLY_CARE_SHARED_MAX_MONTHLY.toLocaleString('en-US')}/月です。`,
          invalid_serious_illness_amount: '大病医療の年間控除額は 0 より大きい数値を入力してください。',
          serious_illness_exceeds_limit: `大病医療の年間控除上限は ¥${SERIOUS_ILLNESS_MAX_ANNUAL.toLocaleString('en-US')}/年です。`,
        } as Record<SpecialDeductionErrorCode, string>,
      }
    }

    return {
      inputSectionTitle: '月薪收入与七项专项附加扣除设置',
      resetDefaults: '恢复示例',
      clear: '清空',
      copyResult: '复制结果',
      salaryLabel: '月应发工资（税前・元）',
      salaryPlaceholder: '例如 20000',
      quickPresets: '常用月薪预设',
      socialLabel: '五险一金月个人缴纳额（元）',
      socialPlaceholder: '例如 3000',
      socialHint: '养老、医疗、失业保险及住房公积金个人月缴合计（留空按 0 元计算）。',
      sevenItemsTitle: '七项专项附加扣除（可逐项勾选并设置数量/档位）',
      monthlyDeductionBadge: (amt: string) => `每月可抵扣总额：¥${amt}`,
      perMonthUnit: '元/月',
      perYearUnit: '元/年',
      annualOnlyTag: '年度汇算据实',
      childCountLabel: '子女数量',
      infantCountLabel: '婴幼儿数量',
      fixedMonthlyLabel: '现行月标准',
      rentTierLabels: {
        tier1: '一档城市 · ¥1,500',
        tier2: '二档城市 · ¥1,100',
        tier3: '三档城市 · ¥800',
      } as Record<HousingRentTier, string>,
      rentTierDesc: {
        tier1: '直辖市、省会（首府）、计划单列市等',
        tier2: '市辖区户籍人口超过 100 万的城市',
        tier3: '市辖区户籍人口不超过 100 万的城市',
      } as Record<HousingRentTier, string>,
      elderlyModeOnlyChild: '独生子女（¥2,000）',
      elderlyModeShared: '非独生分摊（≤¥1,500）',
      elderlySharedLabel: '个人分摊月扣除额（元）',
      seriousIllnessLabel: '年度符合条件自付金额（元/年）',
      itemMeta: {
        childEducation: {
          label: '子女教育',
          hint: `参考标准：每个子女 ${CHILD_EDUCATION_PER_CHILD.toLocaleString('en-US')} 元/月`,
        },
        infantCare: {
          label: '3 岁以下婴幼儿照护',
          hint: `参考标准：每名婴幼儿 ${INFANT_CARE_PER_CHILD.toLocaleString('en-US')} 元/月`,
        },
        continuingEducation: {
          label: '继续教育',
          hint: `参考标准：学历（学位）继续教育 ${CONTINUING_EDUCATION_MONTHLY} 元/月`,
        },
        housingLoanInterest: {
          label: '住房贷款利息',
          hint: `参考标准：首套住房贷款 ${HOUSING_LOAN_INTEREST_MONTHLY.toLocaleString('en-US')} 元/月（与住房租金不可同享）`,
        },
        housingRent: {
          label: '住房租金',
          hint: '参考标准：按城市规模分 1,500 / 1,100 / 800 元/月三档',
        },
        elderlyCare: {
          label: '赡养老人',
          hint: `参考标准：独生子女 ${ELDERLY_CARE_ONLY_CHILD_MONTHLY.toLocaleString('en-US')} 元/月，非独生子女分摊最高 ${ELDERLY_CARE_SHARED_MAX_MONTHLY.toLocaleString('en-US')} 元/月`,
        },
        seriousIllness: {
          label: '大病医疗',
          hint: `年度 ${SERIOUS_ILLNESS_MAX_ANNUAL.toLocaleString('en-US')} 元限额内据实扣除（按月均折算计入对比）`,
        },
      } as Record<SpecialDeductionItemKey, { label: string; hint: string }>,
      loanRentOverlapTitle: '提示：同时勾选了住房贷款利息与住房租金',
      loanRentOverlapBody:
        '按现行个税政策，纳税人及其配偶在一个纳税年度内不能同时享受住房贷款利息与住房租金扣除；本工具当前将两项一并计入汇总估算，实际申报请二选一。',
      excessDeductionNote:
        '当前专项附加扣除总额已覆盖扣除前的全部月应纳税所得额，扣除后月应纳税额已降至 ¥0.00。',
      emptyHint:
        '请输入有效的月应发工资与五险一金金额，并在上方勾选专项附加扣除项目，即可实时计算可抵扣总额与节税额。',
      cardMonthlyDeductible: '每月可抵扣总额',
      cardMonthlyDeductibleSub: (annual: string) => `全年累计可抵扣 ¥${annual}`,
      cardMonthlySaving: '每月节税额',
      cardMonthlySavingSub: (pct: string) =>
        Number(pct) > 0 ? `月个税降低 ${pct}%` : '扣除前已为免税状态',
      cardAfterTax: '扣除后月应纳税额',
      cardAfterTaxSub: (beforeTax: string) => `扣除前应纳税额 ¥${beforeTax}`,
      cardAnnualSaving: '年化节税估算',
      cardAnnualSavingSub: (beforeAnn: string, afterAnn: string) =>
        `年应纳税 ¥${beforeAnn} → ¥${afterAnn}`,
      compositionTitle: '七项专项附加扣除构成占比',
      compositionEmpty: '当前未勾选任何专项附加扣除项目，勾选上方任意项目后将展示构成占比条。',
      colItem: '扣除项目',
      colStatus: '状态',
      colMonthlyAmt: '月度折算额',
      colAnnualAmt: '年度额度',
      colShare: '占比',
      statusEnabled: '已启用',
      statusDisabled: '未启用',
      comparisonTitle: '扣除前后个税与到手收入对比',
      colMetric: '对比指标',
      colBefore: '扣除前（不含专项附加）',
      colAfter: '扣除后（含专项附加）',
      colDiff: '变化 / 节税',
      rowGrossSalary: '月应发工资',
      rowSocialSecurity: '五险一金个人缴纳',
      rowBasicDeduction: '基本减除费用（起征点）',
      rowSpecialDeduction: '专项附加扣除合计',
      rowTaxableIncome: '月应纳税所得额',
      rowTaxBracket: '适用税率与速算扣除',
      rowMonthlyTax: '月应纳税额',
      rowNetIncome: '月税后到手收入',
      rowAnnualTax: '年化应纳税额估算',
      tierBadge: (level: number, rate: number, quick: number) =>
        level > 0
          ? `第 ${level} 档 · ${formatNumberTrim(rate * 100)}%（速算扣除 −¥${formatMoney(quick)}）`
          : '免征个税 (0%)',
      refTableTitle: `个人所得税七级超额累进税率表（月度换算 3%–45% · 现行参考 ${TAX_TABLE_VERSION_DATE}）`,
      colTier: '级数',
      colTierRange: '月应纳税所得额区间（元）',
      colRate: '税率',
      colQuick: '速算扣除数',
      tagBefore: '扣除前',
      tagAfter: '扣除后',
      rangeUpTo: (max: number) => `不超过 ${max.toLocaleString('en-US')}`,
      rangeBetween: (min: number, max: number) =>
        `超过 ${min.toLocaleString('en-US')} 至 ${max.toLocaleString('en-US')}`,
      rangeOver: (min: number) => `超过 ${min.toLocaleString('en-US')}`,
      disclaimer:
        '以上扣除标准与七级税率表均为现行政策参考值，政策调整请以国家税务总局官方公告为准，测算结果仅供参考。',
      copySummary: (d: {
        salary: string
        social: string
        monthlyDed: string
        annualDed: string
        taxableBefore: string
        taxableAfter: string
        taxBefore: string
        taxAfter: string
        monthlySaving: string
        annualSaving: string
      }) =>
        [
          '个税专项附加扣除测算结果',
          `月应发工资：¥${d.salary}｜五险一金：¥${d.social}`,
          `每月专项附加可抵扣总额：¥${d.monthlyDed}（全年 ¥${d.annualDed}）`,
          `月应纳税所得额：¥${d.taxableBefore} → ¥${d.taxableAfter}`,
          `月应纳税额：¥${d.taxBefore} → ¥${d.taxAfter}（每月节税 ¥${d.monthlySaving}）`,
          `年化节税估算：¥${d.annualSaving}`,
          '注：标准为现行政策参考值，政策调整以官方为准，结果仅供参考。',
        ].join('\n'),
      errors: {
        invalid_monthly_salary: '月应发工资必须是大于 0 的有效数字。',
        monthly_salary_out_of_range: '月应发工资超出支持上限（1 亿元）。',
        invalid_social_security: '五险一金月缴额必须是不小于 0 的有效数字。',
        social_security_out_of_range: '五险一金月缴额超出支持上限。',
        social_exceeds_salary: '五险一金月缴额不能超过月应发工资。',
        invalid_child_count: `子女数量必须是 1 至 ${MAX_DEPENDENT_COUNT} 的整数。`,
        invalid_infant_count: `婴幼儿数量必须是 1 至 ${MAX_DEPENDENT_COUNT} 的整数。`,
        invalid_elderly_shared_amount: '非独生子女赡养老人分摊金额必须是大于 0 的有效数字。',
        elderly_shared_exceeds_limit: `非独生子女每人每月分摊上限为 ¥${ELDERLY_CARE_SHARED_MAX_MONTHLY.toLocaleString('en-US')}。`,
        invalid_serious_illness_amount: '大病医疗年度扣除额必须是大于 0 的有效数字。',
        serious_illness_exceeds_limit: `大病医疗年度扣除额不能超过 ¥${SERIOUS_ILLNESS_MAX_ANNUAL.toLocaleString('en-US')} 限额。`,
      } as Record<SpecialDeductionErrorCode, string>,
    }
  }, [language])

  const outcome = useMemo(
    () =>
      calculateSpecialDeduction({
        monthlySalary,
        socialSecurity,
        deductions,
      }),
    [monthlySalary, socialSecurity, deductions]
  )

  const handleToggleItem = (key: SpecialDeductionItemKey) => {
    setDeductions(prev => ({
      ...prev,
      [key]: { ...prev[key], enabled: !prev[key].enabled },
    }))
  }

  const handleReset = () => {
    setMonthlySalary('20000')
    setSocialSecurity('3000')
    setDeductions(createDefaultSpecialDeductionSettings())
  }

  const handleClear = () => {
    setMonthlySalary('')
    setSocialSecurity('0')
    setDeductions({
      childEducation: { enabled: false, count: '1' },
      infantCare: { enabled: false, count: '1' },
      continuingEducation: { enabled: false },
      housingLoanInterest: { enabled: false },
      housingRent: { enabled: false, tier: 'tier1' },
      elderlyCare: { enabled: false, mode: 'only_child', sharedAmount: '1500' },
      seriousIllness: { enabled: false, annualAmount: '12000' },
    })
  }

  const salaryIsEmptyOnly =
    'errors' in outcome &&
    monthlySalary.trim() === '' &&
    outcome.errors.every(err => err === 'invalid_monthly_salary')

  const liveMonthlyTotal = useMemo(() => {
    if (outcome.ok) return outcome.data.monthlyTotalDeduction
    let sum = 0
    if (deductions.childEducation.enabled) {
      const c = Number(deductions.childEducation.count)
      if (Number.isInteger(c) && c >= 1 && c <= MAX_DEPENDENT_COUNT) {
        sum += c * CHILD_EDUCATION_PER_CHILD
      }
    }
    if (deductions.infantCare.enabled) {
      const c = Number(deductions.infantCare.count)
      if (Number.isInteger(c) && c >= 1 && c <= MAX_DEPENDENT_COUNT) {
        sum += c * INFANT_CARE_PER_CHILD
      }
    }
    if (deductions.continuingEducation.enabled) sum += CONTINUING_EDUCATION_MONTHLY
    if (deductions.housingLoanInterest.enabled) sum += HOUSING_LOAN_INTEREST_MONTHLY
    if (deductions.housingRent.enabled) sum += HOUSING_RENT_TIER_AMOUNTS[deductions.housingRent.tier]
    if (deductions.elderlyCare.enabled) {
      if (deductions.elderlyCare.mode === 'only_child') {
        sum += ELDERLY_CARE_ONLY_CHILD_MONTHLY
      } else {
        const s = Number(deductions.elderlyCare.sharedAmount)
        if (Number.isFinite(s) && s > 0 && s <= ELDERLY_CARE_SHARED_MAX_MONTHLY) sum += s
      }
    }
    if (deductions.seriousIllness.enabled) {
      const a = Number(deductions.seriousIllness.annualAmount)
      if (Number.isFinite(a) && a > 0 && a <= SERIOUS_ILLNESS_MAX_ANNUAL) sum += a / 12
    }
    return Math.round((sum + Number.EPSILON) * 100) / 100
  }, [outcome, deductions])

  const copyText = useMemo(() => {
    if (!outcome.ok) return ''
    const d = outcome.data
    return ui.copySummary({
      salary: formatMoney(d.monthlySalary),
      social: formatMoney(d.socialSecurity),
      monthlyDed: formatMoney(d.monthlyTotalDeduction),
      annualDed: formatMoney(d.annualTotalDeduction),
      taxableBefore: formatMoney(d.before.taxableIncome),
      taxableAfter: formatMoney(d.after.taxableIncome),
      taxBefore: formatMoney(d.before.tax),
      taxAfter: formatMoney(d.after.tax),
      monthlySaving: formatMoney(d.monthlyTaxSaving),
      annualSaving: formatMoney(d.annualTaxSaving),
    })
  }, [outcome, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Input & 7 Deductions Card */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
              <Calculator className="w-4 h-4 text-orange-500" />
              {ui.inputSectionTitle}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {outcome.ok && <CopyButton text={copyText} label={ui.copyResult} />}
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {ui.resetDefaults}
              </button>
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

          {/* Salary & Social Security Inputs */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="space-y-2.5">
              <label
                htmlFor="sd-salary-input"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                {ui.salaryLabel}
              </label>
              <input
                id="sd-salary-input"
                type="text"
                inputMode="decimal"
                value={monthlySalary}
                onChange={e => setMonthlySalary(e.target.value)}
                placeholder={ui.salaryPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
              />
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.quickPresets}:
                </span>
                {QUICK_SALARIES.map(amount => {
                  const active = Number(monthlySalary.trim()) === amount && monthlySalary.trim() !== ''
                  return (
                    <button
                      key={amount}
                      type="button"
                      onClick={() => setMonthlySalary(String(amount))}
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

            <div className="space-y-2.5">
              <label
                htmlFor="sd-social-input"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                {ui.socialLabel}
              </label>
              <input
                id="sd-social-input"
                type="text"
                inputMode="decimal"
                value={socialSecurity}
                onChange={e => setSocialSecurity(e.target.value)}
                placeholder={ui.socialPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400">{ui.socialHint}</p>
            </div>
          </div>

          {/* 7 Special Additional Deductions Grid */}
          <div className="pt-4 border-t border-gray-100 dark:border-gray-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                <Receipt className="w-4 h-4 text-orange-500" />
                {ui.sevenItemsTitle}
              </span>
              <span className="text-xs font-mono font-semibold px-2.5 py-1 rounded-md bg-orange-50 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400">
                {ui.monthlyDeductionBadge(formatMoney(liveMonthlyTotal))}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {/* 1. Child Education */}
              <div
                className={`rounded-lg border p-3.5 transition-colors space-y-2.5 ${
                  deductions.childEducation.enabled
                    ? 'border-orange-400 dark:border-orange-600 bg-orange-50/40 dark:bg-orange-950/20'
                    : 'border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleItem('childEducation')}
                    aria-pressed={deductions.childEducation.enabled}
                    className="flex items-center gap-2 text-left text-xs sm:text-sm font-medium text-gray-800 dark:text-gray-200"
                  >
                    {deductions.childEducation.enabled ? (
                      <CheckSquare className="w-4 h-4 text-orange-500 flex-shrink-0" />
                    ) : (
                      <Square className="w-4 h-4 text-gray-400 flex-shrink-0" />
                    )}
                    <span className={`w-2 h-2 rounded-full ${ITEM_BAR_COLORS.childEducation.dot}`} />
                    <span>{ui.itemMeta.childEducation.label}</span>
                  </button>
                  <span className="text-xs font-mono font-semibold text-orange-600 dark:text-orange-400">
                    ¥
                    {formatMoney(
                      deductions.childEducation.enabled &&
                        Number.isInteger(Number(deductions.childEducation.count)) &&
                        Number(deductions.childEducation.count) >= 1 &&
                        Number(deductions.childEducation.count) <= MAX_DEPENDENT_COUNT
                        ? Number(deductions.childEducation.count) * CHILD_EDUCATION_PER_CHILD
                        : 0
                    )}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                    {ui.childCountLabel}
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    disabled={!deductions.childEducation.enabled}
                    value={deductions.childEducation.count}
                    onChange={e =>
                      setDeductions(prev => ({
                        ...prev,
                        childEducation: { ...prev.childEducation, count: e.target.value },
                      }))
                    }
                    className={`w-full px-2.5 py-1.5 rounded-md border font-mono text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 ${
                      deductions.childEducation.enabled
                        ? 'border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-100 dark:bg-gray-800/50 text-gray-400 cursor-not-allowed'
                    }`}
                  />
                  <span className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                    × ¥2,000
                  </span>
                </div>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-snug">
                  {ui.itemMeta.childEducation.hint}
                </p>
              </div>

              {/* 2. Infant Care (<3 years) */}
              <div
                className={`rounded-lg border p-3.5 transition-colors space-y-2.5 ${
                  deductions.infantCare.enabled
                    ? 'border-orange-400 dark:border-orange-600 bg-orange-50/40 dark:bg-orange-950/20'
                    : 'border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleItem('infantCare')}
                    aria-pressed={deductions.infantCare.enabled}
                    className="flex items-center gap-2 text-left text-xs sm:text-sm font-medium text-gray-800 dark:text-gray-200"
                  >
                    {deductions.infantCare.enabled ? (
                      <CheckSquare className="w-4 h-4 text-orange-500 flex-shrink-0" />
                    ) : (
                      <Square className="w-4 h-4 text-gray-400 flex-shrink-0" />
                    )}
                    <span className={`w-2 h-2 rounded-full ${ITEM_BAR_COLORS.infantCare.dot}`} />
                    <span>{ui.itemMeta.infantCare.label}</span>
                  </button>
                  <span className="text-xs font-mono font-semibold text-orange-600 dark:text-orange-400">
                    ¥
                    {formatMoney(
                      deductions.infantCare.enabled &&
                        Number.isInteger(Number(deductions.infantCare.count)) &&
                        Number(deductions.infantCare.count) >= 1 &&
                        Number(deductions.infantCare.count) <= MAX_DEPENDENT_COUNT
                        ? Number(deductions.infantCare.count) * INFANT_CARE_PER_CHILD
                        : 0
                    )}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                    {ui.infantCountLabel}
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    disabled={!deductions.infantCare.enabled}
                    value={deductions.infantCare.count}
                    onChange={e =>
                      setDeductions(prev => ({
                        ...prev,
                        infantCare: { ...prev.infantCare, count: e.target.value },
                      }))
                    }
                    className={`w-full px-2.5 py-1.5 rounded-md border font-mono text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 ${
                      deductions.infantCare.enabled
                        ? 'border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-100 dark:bg-gray-800/50 text-gray-400 cursor-not-allowed'
                    }`}
                  />
                  <span className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                    × ¥2,000
                  </span>
                </div>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-snug">
                  {ui.itemMeta.infantCare.hint}
                </p>
              </div>

              {/* 3. Continuing Education */}
              <div
                className={`rounded-lg border p-3.5 transition-colors space-y-2.5 ${
                  deductions.continuingEducation.enabled
                    ? 'border-orange-400 dark:border-orange-600 bg-orange-50/40 dark:bg-orange-950/20'
                    : 'border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleItem('continuingEducation')}
                    aria-pressed={deductions.continuingEducation.enabled}
                    className="flex items-center gap-2 text-left text-xs sm:text-sm font-medium text-gray-800 dark:text-gray-200"
                  >
                    {deductions.continuingEducation.enabled ? (
                      <CheckSquare className="w-4 h-4 text-orange-500 flex-shrink-0" />
                    ) : (
                      <Square className="w-4 h-4 text-gray-400 flex-shrink-0" />
                    )}
                    <span className={`w-2 h-2 rounded-full ${ITEM_BAR_COLORS.continuingEducation.dot}`} />
                    <span>{ui.itemMeta.continuingEducation.label}</span>
                  </button>
                  <span className="text-xs font-mono font-semibold text-orange-600 dark:text-orange-400">
                    ¥{formatMoney(deductions.continuingEducation.enabled ? CONTINUING_EDUCATION_MONTHLY : 0)}
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-md border border-gray-200 dark:border-gray-800 bg-white/70 dark:bg-gray-950/60 text-xs">
                  <span className="text-gray-500 dark:text-gray-400">{ui.fixedMonthlyLabel}</span>
                  <span className="font-mono font-medium text-gray-800 dark:text-gray-200">
                    ¥{CONTINUING_EDUCATION_MONTHLY} {ui.perMonthUnit}
                  </span>
                </div>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-snug">
                  {ui.itemMeta.continuingEducation.hint}
                </p>
              </div>

              {/* 4. Housing Loan Interest */}
              <div
                className={`rounded-lg border p-3.5 transition-colors space-y-2.5 ${
                  deductions.housingLoanInterest.enabled
                    ? 'border-orange-400 dark:border-orange-600 bg-orange-50/40 dark:bg-orange-950/20'
                    : 'border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleItem('housingLoanInterest')}
                    aria-pressed={deductions.housingLoanInterest.enabled}
                    className="flex items-center gap-2 text-left text-xs sm:text-sm font-medium text-gray-800 dark:text-gray-200"
                  >
                    {deductions.housingLoanInterest.enabled ? (
                      <CheckSquare className="w-4 h-4 text-orange-500 flex-shrink-0" />
                    ) : (
                      <Square className="w-4 h-4 text-gray-400 flex-shrink-0" />
                    )}
                    <span className={`w-2 h-2 rounded-full ${ITEM_BAR_COLORS.housingLoanInterest.dot}`} />
                    <span>{ui.itemMeta.housingLoanInterest.label}</span>
                  </button>
                  <span className="text-xs font-mono font-semibold text-orange-600 dark:text-orange-400">
                    ¥{formatMoney(deductions.housingLoanInterest.enabled ? HOUSING_LOAN_INTEREST_MONTHLY : 0)}
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-md border border-gray-200 dark:border-gray-800 bg-white/70 dark:bg-gray-950/60 text-xs">
                  <span className="text-gray-500 dark:text-gray-400">{ui.fixedMonthlyLabel}</span>
                  <span className="font-mono font-medium text-gray-800 dark:text-gray-200">
                    ¥{HOUSING_LOAN_INTEREST_MONTHLY.toLocaleString('en-US')} {ui.perMonthUnit}
                  </span>
                </div>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-snug">
                  {ui.itemMeta.housingLoanInterest.hint}
                </p>
              </div>

              {/* 5. Housing Rent (3 city tiers) */}
              <div
                className={`rounded-lg border p-3.5 transition-colors space-y-2.5 ${
                  deductions.housingRent.enabled
                    ? 'border-orange-400 dark:border-orange-600 bg-orange-50/40 dark:bg-orange-950/20'
                    : 'border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleItem('housingRent')}
                    aria-pressed={deductions.housingRent.enabled}
                    className="flex items-center gap-2 text-left text-xs sm:text-sm font-medium text-gray-800 dark:text-gray-200"
                  >
                    {deductions.housingRent.enabled ? (
                      <CheckSquare className="w-4 h-4 text-orange-500 flex-shrink-0" />
                    ) : (
                      <Square className="w-4 h-4 text-gray-400 flex-shrink-0" />
                    )}
                    <span className={`w-2 h-2 rounded-full ${ITEM_BAR_COLORS.housingRent.dot}`} />
                    <span>{ui.itemMeta.housingRent.label}</span>
                  </button>
                  <span className="text-xs font-mono font-semibold text-orange-600 dark:text-orange-400">
                    ¥
                    {formatMoney(
                      deductions.housingRent.enabled
                        ? HOUSING_RENT_TIER_AMOUNTS[deductions.housingRent.tier]
                        : 0
                    )}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {RENT_TIERS.map(tier => {
                    const active = deductions.housingRent.tier === tier
                    return (
                      <button
                        key={tier}
                        type="button"
                        disabled={!deductions.housingRent.enabled}
                        onClick={() =>
                          setDeductions(prev => ({
                            ...prev,
                            housingRent: { ...prev.housingRent, tier },
                          }))
                        }
                        title={ui.rentTierDesc[tier]}
                        className={`px-2 py-1.5 rounded-md border text-[11px] font-medium transition-colors ${
                          !deductions.housingRent.enabled
                            ? 'border-gray-200 dark:border-gray-800 bg-gray-100 dark:bg-gray-800/50 text-gray-400 cursor-not-allowed'
                            : active
                              ? 'border-orange-500 bg-orange-500 text-white'
                              : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-700 dark:text-gray-300 hover:border-orange-300'
                        }`}
                      >
                        {ui.rentTierLabels[tier]}
                      </button>
                    )
                  })}
                </div>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-snug">
                  {deductions.housingRent.enabled
                    ? ui.rentTierDesc[deductions.housingRent.tier]
                    : ui.itemMeta.housingRent.hint}
                </p>
              </div>

              {/* 6. Elderly Care */}
              <div
                className={`rounded-lg border p-3.5 transition-colors space-y-2.5 ${
                  deductions.elderlyCare.enabled
                    ? 'border-orange-400 dark:border-orange-600 bg-orange-50/40 dark:bg-orange-950/20'
                    : 'border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleItem('elderlyCare')}
                    aria-pressed={deductions.elderlyCare.enabled}
                    className="flex items-center gap-2 text-left text-xs sm:text-sm font-medium text-gray-800 dark:text-gray-200"
                  >
                    {deductions.elderlyCare.enabled ? (
                      <CheckSquare className="w-4 h-4 text-orange-500 flex-shrink-0" />
                    ) : (
                      <Square className="w-4 h-4 text-gray-400 flex-shrink-0" />
                    )}
                    <span className={`w-2 h-2 rounded-full ${ITEM_BAR_COLORS.elderlyCare.dot}`} />
                    <span>{ui.itemMeta.elderlyCare.label}</span>
                  </button>
                  <span className="text-xs font-mono font-semibold text-orange-600 dark:text-orange-400">
                    ¥
                    {formatMoney(
                      !deductions.elderlyCare.enabled
                        ? 0
                        : deductions.elderlyCare.mode === 'only_child'
                          ? ELDERLY_CARE_ONLY_CHILD_MONTHLY
                          : Number(deductions.elderlyCare.sharedAmount) > 0 &&
                              Number(deductions.elderlyCare.sharedAmount) <=
                                ELDERLY_CARE_SHARED_MAX_MONTHLY
                            ? Number(deductions.elderlyCare.sharedAmount)
                            : 0
                    )}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['only_child', 'shared'] as ElderlyCareMode[]).map(mode => {
                    const active = deductions.elderlyCare.mode === mode
                    return (
                      <button
                        key={mode}
                        type="button"
                        disabled={!deductions.elderlyCare.enabled}
                        onClick={() =>
                          setDeductions(prev => ({
                            ...prev,
                            elderlyCare: { ...prev.elderlyCare, mode },
                          }))
                        }
                        className={`px-2 py-1.5 rounded-md border text-[11px] font-medium transition-colors ${
                          !deductions.elderlyCare.enabled
                            ? 'border-gray-200 dark:border-gray-800 bg-gray-100 dark:bg-gray-800/50 text-gray-400 cursor-not-allowed'
                            : active
                              ? 'border-orange-500 bg-orange-500 text-white'
                              : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-700 dark:text-gray-300 hover:border-orange-300'
                        }`}
                      >
                        {mode === 'only_child' ? ui.elderlyModeOnlyChild : ui.elderlyModeShared}
                      </button>
                    )
                  })}
                </div>
                {deductions.elderlyCare.mode === 'shared' && (
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-gray-500 dark:text-gray-400 whitespace-nowrap">
                        {ui.elderlySharedLabel}
                      </span>
                      <input
                        type="text"
                        inputMode="decimal"
                        disabled={!deductions.elderlyCare.enabled}
                        value={deductions.elderlyCare.sharedAmount}
                        onChange={e =>
                          setDeductions(prev => ({
                            ...prev,
                            elderlyCare: { ...prev.elderlyCare, sharedAmount: e.target.value },
                          }))
                        }
                        className={`w-full px-2.5 py-1 rounded-md border font-mono text-xs focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 ${
                          deductions.elderlyCare.enabled
                            ? 'border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100'
                            : 'border-gray-200 dark:border-gray-800 bg-gray-100 dark:bg-gray-800/50 text-gray-400 cursor-not-allowed'
                        }`}
                      />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {ELDERLY_SHARED_PRESETS.map(preset => (
                        <button
                          key={preset}
                          type="button"
                          disabled={!deductions.elderlyCare.enabled}
                          onClick={() =>
                            setDeductions(prev => ({
                              ...prev,
                              elderlyCare: { ...prev.elderlyCare, sharedAmount: String(preset) },
                            }))
                          }
                          className={`px-2 py-0.5 rounded border text-[11px] font-mono ${
                            !deductions.elderlyCare.enabled
                              ? 'border-gray-200 dark:border-gray-800 text-gray-400 cursor-not-allowed'
                              : Number(deductions.elderlyCare.sharedAmount) === preset
                                ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400'
                                : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300'
                          }`}
                        >
                          ¥{preset}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-snug">
                  {ui.itemMeta.elderlyCare.hint}
                </p>
              </div>

              {/* 7. Serious Illness Medical */}
              <div
                className={`rounded-lg border p-3.5 transition-colors space-y-2.5 md:col-span-2 xl:col-span-3 ${
                  deductions.seriousIllness.enabled
                    ? 'border-orange-400 dark:border-orange-600 bg-orange-50/40 dark:bg-orange-950/20'
                    : 'border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleItem('seriousIllness')}
                      aria-pressed={deductions.seriousIllness.enabled}
                      className="flex items-center gap-2 text-left text-xs sm:text-sm font-medium text-gray-800 dark:text-gray-200"
                    >
                      {deductions.seriousIllness.enabled ? (
                        <CheckSquare className="w-4 h-4 text-orange-500 flex-shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-gray-400 flex-shrink-0" />
                      )}
                      <span className={`w-2 h-2 rounded-full ${ITEM_BAR_COLORS.seriousIllness.dot}`} />
                      <span>{ui.itemMeta.seriousIllness.label}</span>
                    </button>
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300">
                      {ui.annualOnlyTag}
                    </span>
                  </div>
                  <span className="text-xs font-mono font-semibold text-orange-600 dark:text-orange-400">
                    ¥
                    {formatMoney(
                      deductions.seriousIllness.enabled &&
                        Number(deductions.seriousIllness.annualAmount) > 0 &&
                        Number(deductions.seriousIllness.annualAmount) <= SERIOUS_ILLNESS_MAX_ANNUAL
                        ? Number(deductions.seriousIllness.annualAmount) / 12
                        : 0
                    )}{' '}
                    {ui.perMonthUnit}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                    {ui.seriousIllnessLabel}
                  </span>
                  <input
                    type="text"
                    inputMode="decimal"
                    disabled={!deductions.seriousIllness.enabled}
                    value={deductions.seriousIllness.annualAmount}
                    onChange={e =>
                      setDeductions(prev => ({
                        ...prev,
                        seriousIllness: { ...prev.seriousIllness, annualAmount: e.target.value },
                      }))
                    }
                    className={`w-48 px-2.5 py-1.5 rounded-md border font-mono text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 ${
                      deductions.seriousIllness.enabled
                        ? 'border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-100 dark:bg-gray-800/50 text-gray-400 cursor-not-allowed'
                    }`}
                  />
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {ui.itemMeta.seriousIllness.hint}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Validation Errors */}
          {'errors' in outcome && !salaryIsEmptyOnly && (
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
            {/* Overlap Warning */}
            {outcome.data.hasLoanAndRentOverlap && (
              <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/80 dark:bg-amber-950/30 p-4 text-xs sm:text-sm text-amber-800 dark:text-amber-200 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0 text-amber-600 dark:text-amber-400" />
                <div>
                  <div className="font-semibold">{ui.loanRentOverlapTitle}</div>
                  <div className="mt-0.5">{ui.loanRentOverlapBody}</div>
                </div>
              </div>
            )}

            {/* 4 Key Summary Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-xl border border-orange-200 dark:border-orange-900/50 bg-orange-50/50 dark:bg-orange-950/20 p-4">
                <div className="text-xs text-orange-700 dark:text-orange-400">
                  {ui.cardMonthlyDeductible}
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-orange-700 dark:text-orange-300">
                  ¥{formatMoney(outcome.data.monthlyTotalDeduction)}
                </div>
                <div className="mt-1 text-xs text-orange-600/80 dark:text-orange-400/80">
                  {ui.cardMonthlyDeductibleSub(formatMoney(outcome.data.annualTotalDeduction))}
                </div>
              </div>

              <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-900/50 bg-emerald-50/70 dark:bg-emerald-950/25 p-4">
                <div className="text-xs text-emerald-700 dark:text-emerald-400">
                  {ui.cardMonthlySaving}
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-emerald-700 dark:text-emerald-300">
                  +¥{formatMoney(outcome.data.monthlyTaxSaving)}
                </div>
                <div className="mt-1 text-xs text-emerald-700/80 dark:text-emerald-400/80">
                  {ui.cardMonthlySavingSub(formatNumberTrim(outcome.data.taxSavingPercent))}
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400">{ui.cardAfterTax}</div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-rose-600 dark:text-rose-400">
                  ¥{formatMoney(outcome.data.after.tax)}
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {ui.cardAfterTaxSub(formatMoney(outcome.data.before.tax))}
                </div>
              </div>

              <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-900/50 bg-white dark:bg-gray-900 p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                  <PiggyBank className="w-3.5 h-3.5 text-emerald-500" />
                  <span>{ui.cardAnnualSaving}</span>
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                  +¥{formatMoney(outcome.data.annualTaxSaving)}
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {ui.cardAnnualSavingSub(
                    formatMoney(outcome.data.annualTaxBefore),
                    formatMoney(outcome.data.annualTaxAfter)
                  )}
                </div>
              </div>
            </div>

            {outcome.data.deductionExceedsRemainingIncome && outcome.data.before.tax > 0 && (
              <div className="rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/60 dark:bg-blue-950/25 px-4 py-3 text-xs sm:text-sm text-blue-800 dark:text-blue-200">
                {ui.excessDeductionNote}
              </div>
            )}

            {/* 7-Item Composition Proportion Bar & Table */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-orange-500" />
                  {ui.compositionTitle}
                </h2>
                <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                  ¥{formatMoney(outcome.data.monthlyTotalDeduction)} {ui.perMonthUnit}
                </span>
              </div>

              {outcome.data.monthlyTotalDeduction > 0 ? (
                <div className="space-y-3">
                  <div className="h-4 w-full rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800 flex">
                    {outcome.data.items
                      .filter(item => item.monthlyAmount > 0)
                      .map(item => (
                        <div
                          key={item.key}
                          style={{ width: `${item.sharePercent}%` }}
                          title={`${ui.itemMeta[item.key].label}: ¥${formatMoney(item.monthlyAmount)} (${formatNumberTrim(item.sharePercent)}%)`}
                          className={`${ITEM_BAR_COLORS[item.key].bg} h-full transition-all duration-300`}
                        />
                      ))}
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs">
                    {outcome.data.items
                      .filter(item => item.monthlyAmount > 0)
                      .map(item => (
                        <div key={item.key} className="inline-flex items-center gap-1.5">
                          <span className={`w-2.5 h-2.5 rounded-full ${ITEM_BAR_COLORS[item.key].dot}`} />
                          <span className="text-gray-700 dark:text-gray-300">
                            {ui.itemMeta[item.key].label}
                          </span>
                          <span className="font-mono text-gray-500 dark:text-gray-400">
                            {formatNumberTrim(item.sharePercent)}%
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              ) : (
                <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                  {ui.compositionEmpty}
                </p>
              )}

              <div className="overflow-x-auto pt-1">
                <table className="w-full text-xs sm:text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-800/60 text-xs text-gray-500 dark:text-gray-400">
                    <tr>
                      <th className="text-left font-medium px-4 py-2">{ui.colItem}</th>
                      <th className="text-left font-medium px-3 py-2">{ui.colStatus}</th>
                      <th className="text-right font-medium px-3 py-2">{ui.colMonthlyAmt}</th>
                      <th className="text-right font-medium px-3 py-2">{ui.colAnnualAmt}</th>
                      <th className="text-right font-medium px-4 py-2">{ui.colShare}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {outcome.data.items.map(item => (
                      <tr
                        key={item.key}
                        className={item.enabled ? '' : 'text-gray-400 dark:text-gray-500'}
                      >
                        <td className="px-4 py-2 flex items-center gap-2">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              item.enabled
                                ? ITEM_BAR_COLORS[item.key].dot
                                : 'bg-gray-300 dark:bg-gray-700'
                            }`}
                          />
                          <span>{ui.itemMeta[item.key].label}</span>
                        </td>
                        <td className="px-3 py-2 text-xs">
                          {item.enabled ? ui.statusEnabled : ui.statusDisabled}
                        </td>
                        <td className="px-3 py-2 text-right font-mono">
                          ¥{formatMoney(item.monthlyAmount)}
                        </td>
                        <td className="px-3 py-2 text-right font-mono">
                          ¥{formatMoney(item.annualAmount)}
                        </td>
                        <td className="px-4 py-2 text-right font-mono">
                          {formatNumberTrim(item.sharePercent)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Before vs After Tax Comparison */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-2">
                  <ArrowRight className="w-4 h-4 text-orange-500" />
                  {ui.comparisonTitle}
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-800/60 text-xs text-gray-500 dark:text-gray-400">
                    <tr>
                      <th className="text-left font-medium px-5 py-2.5">{ui.colMetric}</th>
                      <th className="text-right font-medium px-4 py-2.5">{ui.colBefore}</th>
                      <th className="text-right font-medium px-4 py-2.5">{ui.colAfter}</th>
                      <th className="text-right font-medium px-5 py-2.5">{ui.colDiff}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800 font-mono">
                    <tr>
                      <td className="px-5 py-2.5 font-sans text-gray-600 dark:text-gray-300">
                        {ui.rowGrossSalary}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        ¥{formatMoney(outcome.data.before.grossSalary)}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        ¥{formatMoney(outcome.data.after.grossSalary)}
                      </td>
                      <td className="px-5 py-2.5 text-right text-gray-400">—</td>
                    </tr>
                    <tr>
                      <td className="px-5 py-2.5 font-sans text-gray-600 dark:text-gray-300">
                        {ui.rowSocialSecurity}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        -¥{formatMoney(outcome.data.before.socialSecurity)}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        -¥{formatMoney(outcome.data.after.socialSecurity)}
                      </td>
                      <td className="px-5 py-2.5 text-right text-gray-400">—</td>
                    </tr>
                    <tr>
                      <td className="px-5 py-2.5 font-sans text-gray-600 dark:text-gray-300">
                        {ui.rowBasicDeduction}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        -¥{formatMoney(outcome.data.before.basicDeduction)}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        -¥{formatMoney(outcome.data.after.basicDeduction)}
                      </td>
                      <td className="px-5 py-2.5 text-right text-gray-400">—</td>
                    </tr>
                    <tr>
                      <td className="px-5 py-2.5 font-sans text-gray-600 dark:text-gray-300">
                        {ui.rowSpecialDeduction}
                      </td>
                      <td className="px-4 py-2.5 text-right text-gray-400">¥0.00</td>
                      <td className="px-4 py-2.5 text-right text-orange-600 dark:text-orange-400 font-semibold">
                        -¥{formatMoney(outcome.data.after.specialDeduction)}
                      </td>
                      <td className="px-5 py-2.5 text-right text-orange-600 dark:text-orange-400">
                        +¥{formatMoney(outcome.data.after.specialDeduction)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-2.5 font-sans font-medium text-gray-800 dark:text-gray-200">
                        {ui.rowTaxableIncome}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        ¥{formatMoney(outcome.data.before.taxableIncome)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold">
                        ¥{formatMoney(outcome.data.after.taxableIncome)}
                      </td>
                      <td className="px-5 py-2.5 text-right text-emerald-600 dark:text-emerald-400">
                        -¥
                        {formatMoney(
                          Math.max(
                            0,
                            outcome.data.before.taxableIncome - outcome.data.after.taxableIncome
                          )
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-2.5 font-sans text-gray-600 dark:text-gray-300">
                        {ui.rowTaxBracket}
                      </td>
                      <td className="px-4 py-2.5 text-right text-xs">
                        {ui.tierBadge(
                          outcome.data.before.bracketLevel,
                          outcome.data.before.taxRate,
                          outcome.data.before.quickDeduction
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right text-xs text-orange-600 dark:text-orange-400 font-semibold">
                        {ui.tierBadge(
                          outcome.data.after.bracketLevel,
                          outcome.data.after.taxRate,
                          outcome.data.after.quickDeduction
                        )}
                      </td>
                      <td className="px-5 py-2.5 text-right text-gray-400">—</td>
                    </tr>
                    <tr className="bg-rose-50/40 dark:bg-rose-950/15 font-semibold">
                      <td className="px-5 py-2.5 font-sans text-gray-900 dark:text-gray-100">
                        {ui.rowMonthlyTax}
                      </td>
                      <td className="px-4 py-2.5 text-right text-rose-600 dark:text-rose-400">
                        ¥{formatMoney(outcome.data.before.tax)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-rose-600 dark:text-rose-400">
                        ¥{formatMoney(outcome.data.after.tax)}
                      </td>
                      <td className="px-5 py-2.5 text-right text-emerald-600 dark:text-emerald-400">
                        -¥{formatMoney(outcome.data.monthlyTaxSaving)}
                      </td>
                    </tr>
                    <tr className="bg-emerald-50/40 dark:bg-emerald-950/15 font-semibold">
                      <td className="px-5 py-2.5 font-sans text-gray-900 dark:text-gray-100">
                        {ui.rowNetIncome}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        ¥{formatMoney(outcome.data.before.netIncome)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-emerald-600 dark:text-emerald-400">
                        ¥{formatMoney(outcome.data.after.netIncome)}
                      </td>
                      <td className="px-5 py-2.5 text-right text-emerald-600 dark:text-emerald-400">
                        +¥{formatMoney(outcome.data.monthlyTaxSaving)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-2.5 font-sans text-gray-600 dark:text-gray-300">
                        {ui.rowAnnualTax}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        ¥{formatMoney(outcome.data.annualTaxBefore)}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        ¥{formatMoney(outcome.data.annualTaxAfter)}
                      </td>
                      <td className="px-5 py-2.5 text-right text-emerald-600 dark:text-emerald-400 font-semibold">
                        -¥{formatMoney(outcome.data.annualTaxSaving)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          salaryIsEmptyOnly && (
            <div className="rounded-xl border border-dashed border-gray-300 dark:border-gray-700 p-8 text-center text-sm text-gray-500 dark:text-gray-400">
              {ui.emptyHint}
            </div>
          )
        )}

        {/* 7-Tier Reference Table */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-gray-100 dark:border-gray-800 flex items-center gap-2">
            <Layers className="w-4 h-4 text-orange-500" />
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
                  <th className="text-right font-medium px-4 py-2">{ui.colRate}</th>
                  <th className="text-right font-medium px-5 py-2">{ui.colQuick}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {MONTHLY_TAX_BRACKETS.map(b => {
                  const isBefore = outcome.ok && outcome.data.before.bracketLevel === b.level
                  const isAfter = outcome.ok && outcome.data.after.bracketLevel === b.level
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
                        isAfter
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/25 font-semibold text-emerald-700 dark:text-emerald-300'
                          : isBefore
                            ? 'bg-orange-50/70 dark:bg-orange-950/25 font-semibold text-orange-700 dark:text-orange-300'
                            : 'text-gray-700 dark:text-gray-300'
                      }
                    >
                      <td className="px-5 py-2 font-mono flex items-center gap-1.5">
                        <span>{b.level}</span>
                        {isBefore && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] bg-orange-100 dark:bg-orange-900/50 text-orange-700 dark:text-orange-300">
                            {ui.tagBefore}
                          </span>
                        )}
                        {isAfter && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300">
                            {ui.tagAfter}
                          </span>
                        )}
                      </td>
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
