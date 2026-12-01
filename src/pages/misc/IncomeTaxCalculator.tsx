import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  ANNUAL_TAX_BRACKETS,
  SPECIAL_DEDUCTION_CONFIGS,
  TAX_TABLE_VERSION_DATE,
  calculateIncomeTax,
  createDefaultSpecialDeductions,
  type IncomeInputMode,
  type IncomeTaxErrorCode,
  type SpecialDeductionKey,
  type SpecialDeductionsState,
} from '../../lib/incomeTaxCalculator'
import {
  AlertCircle,
  AlertTriangle,
  Calculator,
  CalendarDays,
  CheckSquare,
  Info,
  Layers,
  Receipt,
  Square,
  Trash2,
  Wallet,
} from 'lucide-react'

const QUICK_SALARIES = [8000, 15000, 20000, 25000, 35000]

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

export default function IncomeTaxCalculator() {
  const { language } = useI18n()

  const [incomeMode, setIncomeMode] = useState<IncomeInputMode>('pre_tax')
  const [monthlySalary, setMonthlySalary] = useState<string>('20000')
  const [socialHousingDeduction, setSocialHousingDeduction] = useState<string>('3000')
  const [specialDeductions, setSpecialDeductions] = useState<SpecialDeductionsState>(() =>
    createDefaultSpecialDeductions()
  )

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        inputSectionTitle: 'Income & Deduction Settings',
        modePreTax: 'Pre-Tax Salary',
        modePostTax: 'Post-Tax (Reverse)',
        monthlySalaryLabelPre: 'Monthly Pre-Tax Salary (CNY)',
        monthlySalaryLabelPost: 'Target Monthly Post-Tax Salary (CNY)',
        monthlySalaryHintPost:
          'Reverse-calculates equivalent monthly pre-tax salary based on annual IIT settlement.',
        monthlySalaryPlaceholder: 'e.g. 20000',
        quickPresets: 'Quick Presets',
        socialHousingLabel: 'Monthly Social Security & Housing Fund (CNY)',
        socialHousingPlaceholder: 'e.g. 3000',
        socialHousingHint: 'Employee personal contribution for pension, medical, unemployment & housing fund.',
        specialTitle: 'Special Additional Deductions (Check to Enable)',
        specialMonthlyTotalLabel: (amt: string) => `Monthly Total: ¥${amt}`,
        specialAnnualOnlyTag: 'Annual Settlement Only',
        unitPerMonth: 'CNY / mo',
        unitPerYear: 'CNY / yr',
        specialItems: {
          childEducation: {
            label: 'Child Education',
            hint: 'Reference: ¥2,000/month per child',
          },
          continuingEducation: {
            label: 'Continuing Education',
            hint: 'Reference: ¥400/month (degree) or ¥3,600/yr (vocational)',
          },
          seriousIllness: {
            label: 'Serious Illness Medical',
            hint: 'Deducted during annual settlement (out-of-pocket > ¥15,000, cap ¥80,000/yr)',
          },
          housingLoanInterest: {
            label: 'Housing Loan Interest',
            hint: 'Reference: ¥1,000/month (cannot combine with housing rent)',
          },
          housingRent: {
            label: 'Housing Rent',
            hint: 'Reference: ¥800 / ¥1,100 / ¥1,500 per month by city tier',
          },
          elderlyCare: {
            label: 'Elderly Care',
            hint: 'Reference: up to ¥3,000/month (only child) or shared quota',
          },
        } as Record<SpecialDeductionKey, { label: string; hint: string }>,
        loanRentOverlapTitle: 'Notice: Housing Loan Interest & Housing Rent Overlap',
        loanRentOverlapBody:
          'Under current IIT rules, housing loan interest and housing rent deductions generally cannot be claimed simultaneously by the same taxpayer. Both are summed here for estimation.',
        clear: 'Clear',
        copyResult: 'Copy Result',
        emptyHint:
          'Enter a valid monthly salary and deduction amounts to calculate cumulative monthly withholding and annual IIT settlement.',
        reverseBanner: (gross: string, net: string) =>
          `Estimated Monthly Pre-Tax Salary: ¥${gross} (to achieve ¥${net} average monthly take-home pay)`,
        monthlyCardTitle: 'Monthly Cumulative Withholding (12-Month Average)',
        monthlyCardSubtitle: 'Excludes annual-only serious illness medical deduction',
        annualCardTitle: 'Annual IIT Settlement (Comprehensive Income)',
        annualCardSubtitle: 'Includes ¥60,000 basic deduction & all 6 special deductions',
        labelTax: 'Income Tax',
        labelNet: 'Take-Home Income',
        labelTaxable: 'Taxable Income',
        labelBracketRate: 'Bracket & Quick Deduction',
        labelEffectiveRate: 'Effective Tax Rate',
        labelGross: 'Gross Income',
        labelSocialHousing: 'Social Security & Fund',
        labelBasicDeduction: 'Basic Deduction',
        labelSpecialDeduction: 'Special Deductions',
        labelFirstLastMonth: 'Month 1 vs Month 12 Tax',
        labelAvgMonthly: 'Monthly Average Tax / Net',
        tierBadge: (level: number, rate: number, quick: number) =>
          level > 0
            ? `Tier ${level} · ${formatNumberTrim(rate * 100)}% (Quick −¥${formatMoney(quick)})`
            : 'Exempt (0%)',
        refundBannerRefund: (amt: string) =>
          `Annual Settlement Difference: Estimated tax refund of ¥${amt} (due to annual-only deductions)`,
        refundBannerZero:
          'Annual Settlement Difference: ¥0.00 (monthly cumulative withholding matches annual settlement)',
        refundBannerPayable: (amt: string) =>
          `Annual Settlement Difference: Estimated additional tax payable of ¥${amt}`,
        tierBreakdownTitle: 'Progressive Tax Breakdown by Tier (Annual Settlement)',
        colTier: 'Tier',
        colTierRange: 'Annual Taxable Range (CNY)',
        colRate: 'Rate',
        colTaxablePart: 'Taxable Amount in Tier',
        colTierTax: 'Tax in Tier',
        tierEmptyNote: 'Taxable income is ¥0.00; no individual income tax is due.',
        totalRowLabel: 'Total',
        scheduleTitle: '12-Month Cumulative Withholding Schedule',
        colMonth: 'Month',
        colCumGross: 'Cum. Income',
        colCumDeductions: 'Cum. Deductions',
        colCumTaxable: 'Cum. Taxable',
        colRateQuick: 'Rate / Quick',
        colCumTax: 'Cum. Tax',
        colMonthTax: 'Monthly Tax',
        colMonthNet: 'Monthly Net',
        refTableTitle: `China 7-Tier Annual Comprehensive IIT Brackets (Reference · Effective ${TAX_TABLE_VERSION_DATE})`,
        colQuick: 'Quick Deduction',
        rangeUpTo: (max: number) => `≤ ${max.toLocaleString('en-US')}`,
        rangeBetween: (min: number, max: number) =>
          `${min.toLocaleString('en-US')} – ${max.toLocaleString('en-US')}`,
        rangeOver: (min: number) => `> ${min.toLocaleString('en-US')}`,
        disclaimer: `Calculated using current reference IIT rate tables (${TAX_TABLE_VERSION_DATE}) for estimation only. Please refer to the latest official regulations from the tax authorities and actual payroll/annual settlement results.`,
        copySummary: (d: {
          modeLabel: string
          monthlyGross: string
          monthlySocial: string
          monthlySpecial: string
          annualSeriousIllness: string
          mTotalTax: string
          mFirstTax: string
          mLastTax: string
          mEffRate: string
          aTaxable: string
          aTax: string
          aNet: string
          aEffRate: string
        }) =>
          [
            `Individual Income Tax Calculator (${d.modeLabel})`,
            `Monthly Gross Salary: ¥${d.monthlyGross}`,
            `Monthly Social Security & Fund: ¥${d.monthlySocial}`,
            `Special Deductions: ¥${d.monthlySpecial}/mo` +
              (Number(d.annualSeriousIllness.replace(/,/g, '')) > 0
                ? ` + ¥${d.annualSeriousIllness}/yr (Serious Illness)`
                : ''),
            `[Monthly Cumulative Withholding] Total Tax: ¥${d.mTotalTax} (Month 1: ¥${d.mFirstTax}, Month 12: ¥${d.mLastTax}, Effective Rate: ${d.mEffRate}%)`,
            `[Annual Settlement] Taxable Income: ¥${d.aTaxable} | Tax: ¥${d.aTax} | Net Income: ¥${d.aNet} (Effective Rate: ${d.aEffRate}%)`,
            'Note: Reference estimate only; subject to the latest tax authority regulations.',
          ].join('\n'),
        errors: {
          invalid_monthly_salary: 'Monthly salary must be a valid number greater than 0.',
          monthly_salary_out_of_range: 'Monthly salary exceeds the supported maximum (100,000,000).',
          invalid_social_housing: 'Social security & housing fund amount must be a non-negative number.',
          social_housing_out_of_range: 'Social security & housing fund amount exceeds the supported maximum.',
          invalid_special_deduction: 'Each enabled special deduction must be a non-negative number.',
          special_deduction_out_of_range: 'Special deduction amount exceeds the supported maximum.',
          deduction_exceeds_income:
            'Total social security & special deductions exceed gross salary income.',
        } as Record<IncomeTaxErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        inputSectionTitle: '給与・控除パラメータ設定',
        modePreTax: '税引前（額面）',
        modePostTax: '税引後（手取り逆算）',
        monthlySalaryLabelPre: '月収（税引前・元）',
        monthlySalaryLabelPost: '目標手取り月収（税引後・元）',
        monthlySalaryHintPost: '年間確定申告（匯算清繳）基準で必要な税引前月収を逆算します。',
        monthlySalaryPlaceholder: '例: 20000',
        quickPresets: 'よく使うプリセット',
        socialHousingLabel: '五険一金（社保・公積金）月額（元）',
        socialHousingPlaceholder: '例: 3000',
        socialHousingHint: '養老・医療・失業保険および住宅公積金の個人負担月額。',
        specialTitle: '特別付加控除（6項目・チェックして金額入力）',
        specialMonthlyTotalLabel: (amt: string) => `月額合計: ¥${amt}`,
        specialAnnualOnlyTag: '年度精算のみ控除',
        unitPerMonth: '元 / 月',
        unitPerYear: '元 / 年',
        specialItems: {
          childEducation: {
            label: '子女教育',
            hint: '目安：子1人あたり 2,000元/月',
          },
          continuingEducation: {
            label: '継続教育',
            hint: '目安：学位教育 400元/月、資格取得 3,600元/年',
          },
          seriousIllness: {
            label: '大病医療',
            hint: '年度精算時に控除（自己負担15,000元超、上限80,000元/年）',
          },
          housingLoanInterest: {
            label: '住宅ローン利息',
            hint: '目安：1,000元/月（家賃控除と併用不可）',
          },
          housingRent: {
            label: '住宅家賃',
            hint: '目安：都市規模に応じ 800 / 1,100 / 1,500元/月',
          },
          elderlyCare: {
            label: '高齢者扶養',
            hint: '目安：一人っ子 3,000元/月（兄弟姉妹がいる場合は按分）',
          },
        } as Record<SpecialDeductionKey, { label: string; hint: string }>,
        loanRentOverlapTitle: '注意：住宅ローン利息と住宅家賃の重複選択',
        loanRentOverlapBody:
          '現行規定では住宅ローン利息と住宅家賃の同時控除は原則不可ですが、本試算ではチェックされた両項目を合算しています。',
        clear: 'クリア',
        copyResult: '結果をコピー',
        emptyHint:
          '有効な月収と控除額を入力すると、月次累計源泉徴収と年度精算の個人所得税をリアルタイム算出します。',
        reverseBanner: (gross: string, net: string) =>
          `逆算された税引前月収：¥${gross}（月平均手取り ¥${net} に相当）`,
        monthlyCardTitle: '月次累計源泉徴収（年間12ヶ月合計・平均）',
        monthlyCardSubtitle: '年度精算限定の大病医療控除は含みません',
        annualCardTitle: '年度確定申告・匯算清繳（総合所得）',
        annualCardSubtitle: '年間基礎控除 60,000元と全6項目の特別付加控除を反映',
        labelTax: '個人所得税額',
        labelNet: '税引後手取り',
        labelTaxable: '課税所得額',
        labelBracketRate: '適用税率・速算控除',
        labelEffectiveRate: '実質税負担率',
        labelGross: '税引前収入',
        labelSocialHousing: '五険一金控除',
        labelBasicDeduction: '基礎控除（免除額）',
        labelSpecialDeduction: '特別付加控除',
        labelFirstLastMonth: '1月目 vs 12月目 税額',
        labelAvgMonthly: '月平均 税額 / 手取り',
        tierBadge: (level: number, rate: number, quick: number) =>
          level > 0
            ? `第${level}段階 · ${formatNumberTrim(rate * 100)}%（速算控除 −¥${formatMoney(quick)}）`
            : '非課税（0%）',
        refundBannerRefund: (amt: string) =>
          `年度精算差額：還付見込額 ¥${amt}（大病医療等の年度控除による還付）`,
        refundBannerZero: '年度精算差額：¥0.00（月次累計徴収額と年度確定税額が一致）',
        refundBannerPayable: (amt: string) => `年度精算差額：追加納付見込額 ¥${amt}`,
        tierBreakdownTitle: '超過累進税率の段階別税額内訳（年度精算）',
        colTier: '段階',
        colTierRange: '年間課税所得区分（元）',
        colRate: '税率',
        colTaxablePart: '各段階の課税所得',
        colTierTax: '各段階の税額',
        tierEmptyNote: '課税所得が ¥0.00 のため、個人所得税は発生しません。',
        totalRowLabel: '合計',
        scheduleTitle: '年間12ヶ月 累計源泉徴収明細表',
        colMonth: '月',
        colCumGross: '累計収入',
        colCumDeductions: '累計控除',
        colCumTaxable: '累計課税所得',
        colRateQuick: '税率 / 速算控除',
        colCumTax: '累計税額',
        colMonthTax: '当月税額',
        colMonthNet: '当月手取り',
        refTableTitle: `中国 個人所得税 7段階累進税率表（現行参考値・${TAX_TABLE_VERSION_DATE} 施行）`,
        colQuick: '速算控除額',
        rangeUpTo: (max: number) => `${max.toLocaleString('en-US')} 以下`,
        rangeBetween: (min: number, max: number) =>
          `${min.toLocaleString('en-US')} 超 〜 ${max.toLocaleString('en-US')}`,
        rangeOver: (min: number) => `${min.toLocaleString('en-US')} 超`,
        disclaimer: `現行の参考税率表（${TAX_TABLE_VERSION_DATE} 施行）に基づく試算結果です。実際の申告・納付は税務当局の最新規定および勤務先の計算に準拠してください。`,
        copySummary: (d: {
          modeLabel: string
          monthlyGross: string
          monthlySocial: string
          monthlySpecial: string
          annualSeriousIllness: string
          mTotalTax: string
          mFirstTax: string
          mLastTax: string
          mEffRate: string
          aTaxable: string
          aTax: string
          aNet: string
          aEffRate: string
        }) =>
          [
            `個人所得税計算結果（${d.modeLabel}）`,
            `税引前月収：¥${d.monthlyGross}`,
            `五険一金控除（月額）：¥${d.monthlySocial}`,
            `特別付加控除：¥${d.monthlySpecial}/月` +
              (Number(d.annualSeriousIllness.replace(/,/g, '')) > 0
                ? ` + ¥${d.annualSeriousIllness}/年（大病医療）`
                : ''),
            `【月次累計源泉徴収】年間徴収合計 ¥${d.mTotalTax}（1月 ¥${d.mFirstTax}、12月 ¥${d.mLastTax}、実質税率 ${d.mEffRate}%）`,
            `【年度精算】課税所得 ¥${d.aTaxable}｜所得税 ¥${d.aTax}｜手取り年収 ¥${d.aNet}（実質税率 ${d.aEffRate}%）`,
            '※参考試算です。最新規定は税務当局の案内をご確認ください。',
          ].join('\n'),
        errors: {
          invalid_monthly_salary: '月収は 0 より大きい有効な数値を入力してください。',
          monthly_salary_out_of_range: '月収が対応上限（1億元）を超えています。',
          invalid_social_housing: '五険一金の金額は 0 以上の有効な数値を入力してください。',
          social_housing_out_of_range: '五険一金の金額が対応上限を超えています。',
          invalid_special_deduction: '選択した特別付加控除額は 0 以上の有効な数値を入力してください。',
          special_deduction_out_of_range: '特別付加控除額が対応上限を超えています。',
          deduction_exceeds_income: '五険一金と特別付加控除の合計が給与収入を上回っています。',
        } as Record<IncomeTaxErrorCode, string>,
      }
    }

    return {
      inputSectionTitle: '工资收入与扣除项设置',
      modePreTax: '税前工资',
      modePostTax: '税后工资反推',
      monthlySalaryLabelPre: '税前月工资收入（元）',
      monthlySalaryLabelPost: '目标税后月收入（元）',
      monthlySalaryHintPost: '按年度汇算清缴口径反推对应的税前月工资收入。',
      monthlySalaryPlaceholder: '例如 20000',
      quickPresets: '常用月薪预设',
      socialHousingLabel: '五险一金个人缴纳额（元/月）',
      socialHousingPlaceholder: '例如 3000',
      socialHousingHint: '养老、医疗、失业保险与住房公积金的个人月缴存合计。',
      specialTitle: '专项附加扣除（六项可逐项勾选填写）',
      specialMonthlyTotalLabel: (amt: string) => `月度扣除合计：¥${amt}`,
      specialAnnualOnlyTag: '仅年度汇算扣除',
      unitPerMonth: '元/月',
      unitPerYear: '元/年',
      specialItems: {
        childEducation: {
          label: '子女教育',
          hint: '参考标准：每个子女 2,000 元/月',
        },
        continuingEducation: {
          label: '继续教育',
          hint: '参考标准：学历教育 400 元/月，职业资格 3,600 元/年',
        },
        seriousIllness: {
          label: '大病医疗',
          hint: '仅在年度汇算清缴时扣除（自付超 15,000 元部分，上限 80,000 元/年）',
        },
        housingLoanInterest: {
          label: '住房贷款利息',
          hint: '参考标准：1,000 元/月（与住房租金不可同时享受）',
        },
        housingRent: {
          label: '住房租金',
          hint: '参考标准：按城市分 1,500 / 1,100 / 800 元/月',
        },
        elderlyCare: {
          label: '赡养老人',
          hint: '参考标准：独生子女 3,000 元/月，非独生子女分摊',
        },
      } as Record<SpecialDeductionKey, { label: string; hint: string }>,
      loanRentOverlapTitle: '提示：同时勾选了住房贷款利息与住房租金',
      loanRentOverlapBody:
        '按现行个税政策，纳税人及其配偶在一个纳税年度内不能同时享受住房贷款利息和住房租金专项附加扣除；本工具当前按勾选数值一并计入试算。',
      clear: '清空',
      copyResult: '复制结果',
      emptyHint:
        '请输入有效的月工资收入与扣除项，实时计算月度累计预扣与年度汇算清缴应缴个税。',
      reverseBanner: (gross: string, net: string) =>
        `税后反推税前月薪：¥${gross}（对应月均税后收入 ¥${net}）`,
      monthlyCardTitle: '月度预扣预缴口径（累计预扣法）',
      monthlyCardSubtitle: '按 5,000 元/月累计减除，不含仅年度汇算扣除的大病医疗',
      annualCardTitle: '年度汇算清缴口径（综合所得）',
      annualCardSubtitle: '含全年 60,000 元基本减除费用及全部六项专项附加扣除',
      labelTax: '应缴个人所得税',
      labelNet: '税后收入',
      labelTaxable: '应纳税所得额',
      labelBracketRate: '适用税率与速算扣除数',
      labelEffectiveRate: '实际税负率',
      labelGross: '税前收入',
      labelSocialHousing: '五险一金缴纳',
      labelBasicDeduction: '基本减除费用',
      labelSpecialDeduction: '专项附加扣除',
      labelFirstLastMonth: '首月 vs 末月预扣个税',
      labelAvgMonthly: '月均预扣个税 / 税后',
      tierBadge: (level: number, rate: number, quick: number) =>
        level > 0
          ? `第 ${level} 档 · ${formatNumberTrim(rate * 100)}%（速算扣除 −¥${formatMoney(quick)}）`
          : '免征个税 (0%)',
      refundBannerRefund: (amt: string) =>
        `年度汇算与累计预扣差额：预计可退税 ¥${amt}（大病医疗等年度扣除带来退税）`,
      refundBannerZero: '年度汇算与累计预扣差额：¥0.00（全年预扣税额与年度汇算一致）',
      refundBannerPayable: (amt: string) => `年度汇算与累计预扣差额：预计需补税 ¥${amt}`,
      tierBreakdownTitle: '各级超额累进税额明细（年度汇算）',
      colTier: '级数',
      colTierRange: '全年应纳税所得额区间（元）',
      colRate: '税率',
      colTaxablePart: '本级应纳税所得额',
      colTierTax: '本级应缴税额',
      tierEmptyNote: '全年应纳税所得额为 ¥0.00，无需缴纳个人所得税。',
      totalRowLabel: '合计',
      scheduleTitle: '全年 12 个月累计预扣明细表',
      colMonth: '月份',
      colCumGross: '累计税前收入',
      colCumDeductions: '累计扣除总额',
      colCumTaxable: '累计应纳税所得额',
      colRateQuick: '适用税率 / 速算扣除',
      colCumTax: '累计应纳税额',
      colMonthTax: '当月应纳税额',
      colMonthNet: '当月税后收入',
      refTableTitle: `中国个人所得税七级超额累进税率表（现行参考 · ${TAX_TABLE_VERSION_DATE} 起施行）`,
      colQuick: '速算扣除数',
      rangeUpTo: (max: number) => `不超过 ${max.toLocaleString('en-US')}`,
      rangeBetween: (min: number, max: number) =>
        `超过 ${min.toLocaleString('en-US')} 至 ${max.toLocaleString('en-US')}`,
      rangeOver: (min: number) => `超过 ${min.toLocaleString('en-US')}`,
      disclaimer: `本工具按现行个人所得税参考税率表（${TAX_TABLE_VERSION_DATE} 起施行）计算，结果仅供参考，具体计税规则、扣除限额及汇算清缴请以税务部门最新规定为准。`,
      copySummary: (d: {
        modeLabel: string
        monthlyGross: string
        monthlySocial: string
        monthlySpecial: string
        annualSeriousIllness: string
        mTotalTax: string
        mFirstTax: string
        mLastTax: string
        mEffRate: string
        aTaxable: string
        aTax: string
        aNet: string
        aEffRate: string
      }) =>
        [
          `个人所得税计算结果（${d.modeLabel}）`,
          `税前月工资：¥${d.monthlyGross}`,
          `五险一金个人缴纳：¥${d.monthlySocial}/月`,
          `专项附加扣除：¥${d.monthlySpecial}/月` +
            (Number(d.annualSeriousIllness.replace(/,/g, '')) > 0
              ? ` + ¥${d.annualSeriousIllness}/年（大病医疗）`
              : ''),
          `【月度累计预扣】全年累计预扣个税 ¥${d.mTotalTax}（首月 ¥${d.mFirstTax}，第12月 ¥${d.mLastTax}，实际税负率 ${d.mEffRate}%）`,
          `【年度汇算清缴】应纳税所得额 ¥${d.aTaxable}｜应缴个税 ¥${d.aTax}｜税后年收入 ¥${d.aNet}（实际税负率 ${d.aEffRate}%）`,
          '注：仅供参考，请以税务部门最新规定为准。',
        ].join('\n'),
      errors: {
        invalid_monthly_salary: '月工资收入必须是大于 0 的有效数字。',
        monthly_salary_out_of_range: '月工资收入超出支持上限（1 亿元）。',
        invalid_social_housing: '五险一金缴纳额必须是不小于 0 的有效数字。',
        social_housing_out_of_range: '五险一金缴纳额超出支持上限。',
        invalid_special_deduction: '已勾选的专项附加扣除额必须是不小于 0 的有效数字。',
        special_deduction_out_of_range: '专项附加扣除额超出支持上限。',
        deduction_exceeds_income: '五险一金与专项附加扣除总额超过工资收入，请核对输入金额。',
      } as Record<IncomeTaxErrorCode, string>,
    }
  }, [language])

  const handleToggleSpecial = (key: SpecialDeductionKey) => {
    setSpecialDeductions(prev => ({
      ...prev,
      [key]: { ...prev[key], enabled: !prev[key].enabled },
    }))
  }

  const handleSpecialAmountChange = (key: SpecialDeductionKey, amount: string) => {
    setSpecialDeductions(prev => ({
      ...prev,
      [key]: { ...prev[key], amount },
    }))
  }

  const handleClear = () => {
    setMonthlySalary('')
    setSocialHousingDeduction('0')
    setSpecialDeductions(createDefaultSpecialDeductions())
  }

  const hasAnyInput = monthlySalary.trim() !== ''

  const outcome = useMemo(
    () =>
      calculateIncomeTax({
        incomeMode,
        monthlySalary,
        socialHousingDeduction,
        specialDeductions,
      }),
    [incomeMode, monthlySalary, socialHousingDeduction, specialDeductions]
  )

  const enabledMonthlySpecialSum = useMemo(() => {
    let total = 0
    for (const cfg of SPECIAL_DEDUCTION_CONFIGS) {
      if (cfg.annualOnly) continue
      const entry = specialDeductions[cfg.key]
      if (!entry.enabled) continue
      const val = Number(entry.amount.trim() === '' ? '0' : entry.amount)
      if (Number.isFinite(val) && val >= 0) total += val
    }
    return total
  }, [specialDeductions])

  const copyText = useMemo(() => {
    if (!outcome.ok) return ''
    const d = outcome.data
    return ui.copySummary({
      modeLabel: d.incomeMode === 'pre_tax' ? ui.modePreTax : ui.modePostTax,
      monthlyGross: formatMoney(d.monthlyGrossSalary),
      monthlySocial: formatMoney(d.monthlySocialHousing),
      monthlySpecial: formatMoney(d.monthlySpecialDeduction),
      annualSeriousIllness: formatMoney(d.seriousIllnessAnnualDeduction),
      mTotalTax: formatMoney(d.monthlyWithholding.totalWithheldTax),
      mFirstTax: formatMoney(d.monthlyWithholding.firstMonthTax),
      mLastTax: formatMoney(d.monthlyWithholding.lastMonthTax),
      mEffRate: formatNumberTrim(d.monthlyWithholding.effectiveTaxRate),
      aTaxable: formatMoney(d.annualSettlement.taxableIncome),
      aTax: formatMoney(d.annualSettlement.tax),
      aNet: formatMoney(d.annualSettlement.netIncome),
      aEffRate: formatNumberTrim(d.annualSettlement.effectiveTaxRate),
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
              <Calculator className="w-4 h-4 text-orange-500" />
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

          {/* Salary & Mode Switch + Social Housing */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  {incomeMode === 'pre_tax' ? ui.monthlySalaryLabelPre : ui.monthlySalaryLabelPost}
                </label>
                <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden text-xs">
                  <button
                    type="button"
                    onClick={() => setIncomeMode('pre_tax')}
                    className={`px-3 py-1 font-medium transition-colors ${
                      incomeMode === 'pre_tax'
                        ? 'bg-orange-500 text-white'
                        : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                    }`}
                  >
                    {ui.modePreTax}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIncomeMode('post_tax')}
                    className={`px-3 py-1 font-medium transition-colors ${
                      incomeMode === 'post_tax'
                        ? 'bg-orange-500 text-white'
                        : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                    }`}
                  >
                    {ui.modePostTax}
                  </button>
                </div>
              </div>
              <input
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                value={monthlySalary}
                onChange={e => setMonthlySalary(e.target.value)}
                placeholder={ui.monthlySalaryPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
              />
              {incomeMode === 'post_tax' && (
                <p className="text-xs text-orange-600 dark:text-orange-400">{ui.monthlySalaryHintPost}</p>
              )}
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.quickPresets}:
                </span>
                {QUICK_SALARIES.map(amount => {
                  const active = Number(monthlySalary) === amount && monthlySalary.trim() !== ''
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
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                {ui.socialHousingLabel}
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                value={socialHousingDeduction}
                onChange={e => setSocialHousingDeduction(e.target.value)}
                placeholder={ui.socialHousingPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400">{ui.socialHousingHint}</p>
            </div>
          </div>

          {/* 6 Special Additional Deductions */}
          <div className="pt-4 border-t border-gray-100 dark:border-gray-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                <Receipt className="w-4 h-4 text-orange-500" />
                {ui.specialTitle}
              </span>
              <span className="text-xs font-mono font-medium px-2.5 py-1 rounded-md bg-orange-50 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400">
                {ui.specialMonthlyTotalLabel(formatMoney(enabledMonthlySpecialSum))}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {SPECIAL_DEDUCTION_CONFIGS.map(cfg => {
                const entry = specialDeductions[cfg.key]
                const textMeta = ui.specialItems[cfg.key]
                return (
                  <div
                    key={cfg.key}
                    className={`rounded-lg border p-3 transition-colors space-y-2 ${
                      entry.enabled
                        ? 'border-orange-400 dark:border-orange-600 bg-orange-50/40 dark:bg-orange-950/20'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleSpecial(cfg.key)}
                        className="flex items-center gap-2 text-left text-xs sm:text-sm font-medium text-gray-800 dark:text-gray-200"
                        aria-pressed={entry.enabled}
                      >
                        {entry.enabled ? (
                          <CheckSquare className="w-4 h-4 text-orange-500 flex-shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-gray-400 flex-shrink-0" />
                        )}
                        <span>{textMeta.label}</span>
                      </button>
                      {cfg.annualOnly && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 flex-shrink-0">
                          {ui.specialAnnualOnlyTag}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        inputMode="decimal"
                        step="any"
                        min="0"
                        disabled={!entry.enabled}
                        value={entry.amount}
                        onChange={e => handleSpecialAmountChange(cfg.key, e.target.value)}
                        className={`w-full px-2.5 py-1.5 rounded-md border font-mono text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 ${
                          entry.enabled
                            ? 'border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100'
                            : 'border-gray-200 dark:border-gray-800 bg-gray-100 dark:bg-gray-800/50 text-gray-400 cursor-not-allowed'
                        }`}
                      />
                      <span className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                        {cfg.annualOnly ? ui.unitPerYear : ui.unitPerMonth}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-snug">
                      {textMeta.hint}
                    </p>
                  </div>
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
            {/* Reverse mode estimated gross banner */}
            {outcome.data.incomeMode === 'post_tax' && (
              <div className="rounded-xl border border-orange-200 dark:border-orange-900/60 bg-orange-50/70 dark:bg-orange-950/30 px-4 py-3 text-xs sm:text-sm text-orange-800 dark:text-orange-200 flex items-center gap-2 font-medium">
                <Wallet className="w-4 h-4 text-orange-500 flex-shrink-0" />
                <span>
                  {ui.reverseBanner(
                    formatMoney(outcome.data.monthlyGrossSalary),
                    formatMoney(outcome.data.annualSettlement.netIncome / 12)
                  )}
                </span>
              </div>
            )}

            {/* Loan & Rent overlap warning */}
            {outcome.data.hasLoanAndRentOverlap && (
              <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/80 dark:bg-amber-950/30 p-4 text-xs sm:text-sm text-amber-800 dark:text-amber-200 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0 text-amber-600 dark:text-amber-400" />
                <div>
                  <div className="font-semibold">{ui.loanRentOverlapTitle}</div>
                  <div className="mt-0.5">{ui.loanRentOverlapBody}</div>
                </div>
              </div>
            )}

            {/* Two-Caliber Comparison Cards: Monthly Cumulative vs Annual Settlement */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Monthly Cumulative Withholding Card */}
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
                <div>
                  <h2 className="text-base font-bold text-gray-900 dark:text-gray-100">
                    {ui.monthlyCardTitle}
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.monthlyCardSubtitle}
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="rounded-lg bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200/70 dark:border-rose-900/50 p-3">
                    <div className="text-xs text-rose-700 dark:text-rose-400">{ui.labelTax}</div>
                    <div className="mt-1 text-lg font-bold font-mono text-rose-700 dark:text-rose-300">
                      -¥{formatMoney(outcome.data.monthlyWithholding.totalWithheldTax)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/70 dark:border-emerald-900/50 p-3">
                    <div className="text-xs text-emerald-700 dark:text-emerald-400">
                      {ui.labelNet}
                    </div>
                    <div className="mt-1 text-lg font-bold font-mono text-emerald-700 dark:text-emerald-300">
                      ¥{formatMoney(outcome.data.monthlyWithholding.averageMonthlyNet)}
                    </div>
                  </div>
                  <div className="col-span-2 sm:col-span-1 rounded-lg bg-gray-50 dark:bg-gray-800/50 border border-gray-200/70 dark:border-gray-700/60 p-3">
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {ui.labelEffectiveRate}
                    </div>
                    <div className="mt-1 text-lg font-bold font-mono text-gray-900 dark:text-gray-100">
                      {formatNumberTrim(outcome.data.monthlyWithholding.effectiveTaxRate)}%
                    </div>
                  </div>
                </div>

                <div className="divide-y divide-gray-100 dark:divide-gray-800 text-xs sm:text-sm">
                  <div className="py-2 flex items-center justify-between gap-2">
                    <span className="text-gray-500 dark:text-gray-400">{ui.labelGross}</span>
                    <span className="font-mono font-medium text-gray-900 dark:text-gray-100">
                      ¥{formatMoney(outcome.data.monthlyGrossSalary)} / mo
                    </span>
                  </div>
                  <div className="py-2 flex items-center justify-between gap-2">
                    <span className="text-gray-500 dark:text-gray-400">{ui.labelFirstLastMonth}</span>
                    <span className="font-mono text-gray-900 dark:text-gray-100">
                      ¥{formatMoney(outcome.data.monthlyWithholding.firstMonthTax)} / ¥
                      {formatMoney(outcome.data.monthlyWithholding.lastMonthTax)}
                    </span>
                  </div>
                  <div className="py-2 flex items-center justify-between gap-2">
                    <span className="text-gray-500 dark:text-gray-400">{ui.labelAvgMonthly}</span>
                    <span className="font-mono text-gray-900 dark:text-gray-100">
                      ¥{formatMoney(outcome.data.monthlyWithholding.averageMonthlyTax)} / ¥
                      {formatMoney(outcome.data.monthlyWithholding.averageMonthlyNet)}
                    </span>
                  </div>
                  <div className="py-2 flex items-center justify-between gap-2">
                    <span className="text-gray-500 dark:text-gray-400">{ui.labelBracketRate}</span>
                    <span className="font-mono font-medium text-orange-600 dark:text-orange-400">
                      {ui.tierBadge(
                        outcome.data.monthlyWithholding.latestBracketLevel,
                        outcome.data.monthlyWithholding.latestTaxRate,
                        outcome.data.monthlyWithholding.latestQuickDeduction
                      )}
                    </span>
                  </div>
                </div>
              </div>

              {/* Annual Settlement Card */}
              <div className="rounded-xl border border-orange-200 dark:border-orange-900/50 bg-white dark:bg-gray-900 p-5 space-y-4">
                <div>
                  <h2 className="text-base font-bold text-gray-900 dark:text-gray-100">
                    {ui.annualCardTitle}
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.annualCardSubtitle}
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="rounded-lg bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200/70 dark:border-rose-900/50 p-3">
                    <div className="text-xs text-rose-700 dark:text-rose-400">{ui.labelTax}</div>
                    <div className="mt-1 text-lg font-bold font-mono text-rose-700 dark:text-rose-300">
                      -¥{formatMoney(outcome.data.annualSettlement.tax)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/70 dark:border-emerald-900/50 p-3">
                    <div className="text-xs text-emerald-700 dark:text-emerald-400">
                      {ui.labelNet}
                    </div>
                    <div className="mt-1 text-lg font-bold font-mono text-emerald-700 dark:text-emerald-300">
                      ¥{formatMoney(outcome.data.annualSettlement.netIncome)}
                    </div>
                  </div>
                  <div className="col-span-2 sm:col-span-1 rounded-lg bg-gray-50 dark:bg-gray-800/50 border border-gray-200/70 dark:border-gray-700/60 p-3">
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {ui.labelEffectiveRate}
                    </div>
                    <div className="mt-1 text-lg font-bold font-mono text-gray-900 dark:text-gray-100">
                      {formatNumberTrim(outcome.data.annualSettlement.effectiveTaxRate)}%
                    </div>
                  </div>
                </div>

                <div className="divide-y divide-gray-100 dark:divide-gray-800 text-xs sm:text-sm">
                  <div className="py-2 flex items-center justify-between gap-2">
                    <span className="text-gray-500 dark:text-gray-400">{ui.labelGross}</span>
                    <span className="font-mono text-gray-900 dark:text-gray-100">
                      ¥{formatMoney(outcome.data.annualSettlement.grossAmount)}
                    </span>
                  </div>
                  <div className="py-2 flex items-center justify-between gap-2">
                    <span className="text-gray-500 dark:text-gray-400">
                      {ui.labelSocialHousing} / {ui.labelBasicDeduction} / {ui.labelSpecialDeduction}
                    </span>
                    <span className="font-mono text-gray-700 dark:text-gray-300">
                      -¥{formatMoney(outcome.data.annualSettlement.socialHousingDeduction)} / -¥
                      {formatMoney(outcome.data.annualSettlement.basicDeduction)} / -¥
                      {formatMoney(outcome.data.annualSettlement.specialDeduction)}
                    </span>
                  </div>
                  <div className="py-2 flex items-center justify-between gap-2">
                    <span className="text-gray-500 dark:text-gray-400">{ui.labelTaxable}</span>
                    <span className="font-mono font-semibold text-gray-900 dark:text-gray-100">
                      ¥{formatMoney(outcome.data.annualSettlement.taxableIncome)}
                    </span>
                  </div>
                  <div className="py-2 flex items-center justify-between gap-2">
                    <span className="text-gray-500 dark:text-gray-400">{ui.labelBracketRate}</span>
                    <span className="font-mono font-medium text-orange-600 dark:text-orange-400">
                      {ui.tierBadge(
                        outcome.data.annualSettlement.bracketLevel,
                        outcome.data.annualSettlement.taxRate,
                        outcome.data.annualSettlement.quickDeduction
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Refund / Payable Difference Banner */}
            <div
              className={`rounded-xl border px-4 py-3 text-xs sm:text-sm font-medium ${
                outcome.data.annualRefundOrPayable > 0
                  ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200'
                  : outcome.data.annualRefundOrPayable < 0
                    ? 'border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 text-rose-800 dark:text-rose-200'
                    : 'border-blue-200 dark:border-blue-900/60 bg-blue-50/60 dark:bg-blue-950/25 text-blue-800 dark:text-blue-200'
              }`}
            >
              {outcome.data.annualRefundOrPayable > 0
                ? ui.refundBannerRefund(formatMoney(outcome.data.annualRefundOrPayable))
                : outcome.data.annualRefundOrPayable < 0
                  ? ui.refundBannerPayable(formatMoney(Math.abs(outcome.data.annualRefundOrPayable)))
                  : ui.refundBannerZero}
            </div>

            {/* Tier-by-Tier Tax Breakdown */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-100 dark:border-gray-800 flex items-center gap-2">
                <Layers className="w-4 h-4 text-orange-500" />
                <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  {ui.tierBreakdownTitle}
                </h2>
              </div>
              {outcome.data.annualSettlement.tierBreakdown.length === 0 ? (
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
                        <th className="text-right font-medium px-4 py-2.5">{ui.colRate}</th>
                        <th className="text-right font-medium px-4 py-2.5">{ui.colTaxablePart}</th>
                        <th className="text-right font-medium px-5 py-2.5">{ui.colTierTax}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800 font-mono">
                      {outcome.data.annualSettlement.tierBreakdown.map(item => {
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
                        <td colSpan={3} className="px-5 py-2.5 font-sans text-gray-800 dark:text-gray-200">
                          {ui.totalRowLabel}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          ¥{formatMoney(outcome.data.annualSettlement.taxableIncome)}
                        </td>
                        <td className="px-5 py-2.5 text-right text-rose-600 dark:text-rose-400">
                          ¥{formatMoney(outcome.data.annualSettlement.tax)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* 12-Month Cumulative Withholding Schedule */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-100 dark:border-gray-800 flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-orange-500" />
                <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  {ui.scheduleTitle}
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-gray-50 dark:bg-gray-800/60 text-gray-500 dark:text-gray-400">
                    <tr>
                      <th className="text-left font-medium px-4 py-2.5">{ui.colMonth}</th>
                      <th className="text-right font-medium px-3 py-2.5">{ui.colCumGross}</th>
                      <th className="text-right font-medium px-3 py-2.5">{ui.colCumDeductions}</th>
                      <th className="text-right font-medium px-3 py-2.5">{ui.colCumTaxable}</th>
                      <th className="text-right font-medium px-3 py-2.5">{ui.colRateQuick}</th>
                      <th className="text-right font-medium px-3 py-2.5">{ui.colCumTax}</th>
                      <th className="text-right font-medium px-3 py-2.5">{ui.colMonthTax}</th>
                      <th className="text-right font-medium px-4 py-2.5">{ui.colMonthNet}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800 font-mono">
                    {outcome.data.monthlyWithholding.schedule.map(row => {
                      const cumDeductions =
                        row.cumulativeBasicDeduction +
                        row.cumulativeSocialHousing +
                        row.cumulativeSpecialDeduction
                      return (
                        <tr
                          key={row.month}
                          className="hover:bg-gray-50/70 dark:hover:bg-gray-800/30 transition-colors"
                        >
                          <td className="px-4 py-2 font-semibold text-gray-700 dark:text-gray-300">
                            {row.month}
                          </td>
                          <td className="px-3 py-2 text-right">
                            ¥{formatMoney(row.cumulativeGross)}
                          </td>
                          <td className="px-3 py-2 text-right text-gray-500 dark:text-gray-400">
                            ¥{formatMoney(cumDeductions)}
                          </td>
                          <td className="px-3 py-2 text-right">
                            ¥{formatMoney(row.cumulativeTaxableIncome)}
                          </td>
                          <td className="px-3 py-2 text-right text-orange-600 dark:text-orange-400">
                            {row.bracketLevel > 0
                              ? `${formatNumberTrim(row.taxRate * 100)}% / ¥${row.quickDeduction.toLocaleString('en-US')}`
                              : '0% / ¥0'}
                          </td>
                          <td className="px-3 py-2 text-right">
                            ¥{formatMoney(row.cumulativeTax)}
                          </td>
                          <td className="px-3 py-2 text-right text-rose-600 dark:text-rose-400 font-medium">
                            -¥{formatMoney(row.monthlyTax)}
                          </td>
                          <td className="px-4 py-2 text-right text-emerald-600 dark:text-emerald-400 font-semibold">
                            ¥{formatMoney(row.monthlyNet)}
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
          !hasAnyInput && (
            <div className="rounded-xl border border-dashed border-gray-300 dark:border-gray-700 p-8 text-center text-sm text-gray-500 dark:text-gray-400">
              {ui.emptyHint}
            </div>
          )
        )}

        {/* Reference Tax Bracket Table */}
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
                  <th className="text-right font-medium px-4 py-2">{ui.colRate}</th>
                  <th className="text-right font-medium px-5 py-2">{ui.colQuick}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {ANNUAL_TAX_BRACKETS.map(b => {
                  const isActive =
                    outcome.ok && outcome.data.annualSettlement.bracketLevel === b.level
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
