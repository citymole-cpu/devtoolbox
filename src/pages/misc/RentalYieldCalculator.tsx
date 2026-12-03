import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  DEPOSIT_BENCHMARK_PERCENT,
  LONG_PAYBACK_THRESHOLD_YEARS,
  MAX_GROWTH_PERCENT,
  MAX_HOUSE_PRICE_WAN,
  MAX_MONTHLY_COST_YUAN,
  MAX_MONTHLY_MORTGAGE_YUAN,
  MAX_MONTHLY_RENT_YUAN,
  MAX_PURCHASE_EXTRA_WAN,
  MIN_GROWTH_PERCENT,
  PROJECTION_YEARS,
  RENTAL_SCENARIO_PRESETS,
  WEALTH_BENCHMARK_PERCENT,
  parseAndCalculateRentalYield,
  type RentalScenarioPreset,
  type RentalYieldErrorCode,
  type VacancyInputMode,
  type YearlyRentalProjection,
} from '../../lib/rentalYieldCalculator'
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  Calculator,
  CheckCircle2,
  Coins,
  Info,
  LineChart,
  Percent,
  RotateCcw,
  Sparkles,
  Trash2,
  TrendingUp,
} from 'lucide-react'

const DEFAULT_PRESET = RENTAL_SCENARIO_PRESETS[0]

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatCompactMoney(value: number): string {
  return Math.round(value).toLocaleString('en-US')
}

function formatWan(yuan: number): string {
  return (yuan / 10_000).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatPercent(value: number): string {
  return `${value.toFixed(2)}%`
}

interface UiCopy {
  presetsTitle: string
  presetLabels: Record<string, string>
  resetBtn: string
  clearBtn: string
  copyReport: string
  assetSectionTitle: string
  housePriceLabel: string
  housePriceHint: string
  purchaseExtraLabel: string
  purchaseExtraHint: string
  wanUnit: string
  yuanUnit: string
  perMonthUnit: string
  perYearUnit: string
  yearsUnit: string
  monthsUnit: string
  rentSectionTitle: string
  monthlyRentLabel: string
  monthlyPropertyFeeLabel: string
  monthlyMaintenanceLabel: string
  vacancyLabel: string
  vacancyModeMonths: string
  vacancyModePercent: string
  vacancyMonthsHint: (pct: string) => string
  vacancyPercentHint: (months: string) => string
  financeSectionTitle: string
  monthlyMortgageLabel: string
  monthlyMortgageHint: string
  rentGrowthLabel: string
  priceGrowthLabel: string
  growthHint: string
  kpiGrossYield: string
  kpiGrossSub: (annual: string) => string
  kpiNetYield: string
  kpiNetSub: (drag: string) => string
  kpiAnnualNetRental: string
  kpiAnnualNetSub: (effRent: string, holdCost: string) => string
  kpiMonthlyNetCashFlow: string
  kpiCashFlowSubNoMortgage: (annualCf: string) => string
  kpiCashFlowSubWithMortgage: (mortgage: string, annualCf: string) => string
  kpiStaticPayback: string
  kpiUnrecoverable: string
  kpiStaticPaybackSub: (totalAcq: string) => string
  kpiUnrecoverableSub: string
  kpiTenYearTotal: string
  kpiTenYearSub: (annualized: string, capGain: string) => string
  cashFlowNegativeBadge: string
  conclusionTitle: string
  benchmarkBeatsWealth: (netYield: string, wealthRate: string) => string
  benchmarkBeatsDeposit: (netYield: string, depRate: string, wealthRate: string) => string
  benchmarkBelowDeposit: (netYield: string, depRate: string) => string
  benchmarkNegative: string
  sensitivityTip: (drag: string, vacLoss: string, holdCost: string, extraYield: string, drop: string) => string
  longPaybackTip: (yearsText: string, threshold: number) => string
  negativeCashFlowTip: (monthlyGap: string) => string
  disclaimer: string
  breakdownTitle: string
  itemTotalAcq: string
  itemGrossRent: string
  itemVacancyLoss: string
  itemEffectiveRent: string
  itemPropertyFee: string
  itemMaintenance: string
  itemNetRental: string
  itemMortgageAnnual: string
  itemNetCashFlow: string
  itemTenYearGrossRent: string
  itemTenYearNetRental: string
  itemTenYearPropertyValue: string
  itemTenYearNetCashFlow: string
  chartTitle: string
  chartLegendNetRent: string
  chartLegendCapGain: string
  chartLegendTotalReturn: string
  chartUnitLabel: string
  yearTick: (y: number) => string
  rentCompTitle: string
  rentCompSubtitle: string
  colRentScenario: string
  colMonthlyRent: string
  colGrossYield: string
  colNetYield: string
  colMonthlyCashFlow: string
  colPayback: string
  colTenYearReturn: string
  currentBadge: string
  yearlyTableTitle: string
  colYear: string
  colYearMonthlyRent: string
  colEffectiveRent: string
  colNetRental: string
  colNetCashFlow: string
  colCumNetRental: string
  colEstValue: string
  colTotalReturn: string
  errorTitle: string
  errors: Record<RentalYieldErrorCode, string>
  reportTitle: string
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    presetsTitle: '常用场景预设',
    presetLabels: {
      'baseline-300w': '300万房 月租6000',
      'with-mortgage-neg-cf': '带房贷月供（负现金流）',
      'high-vacancy-2m': '年空置2个月（含持有成本）',
      'growth-3pct-10y': '租金涨3% 10年回报测算',
    },
    resetBtn: '重置示例',
    clearBtn: '清空',
    copyReport: '复制测算摘要',
    assetSectionTitle: '房产购入成本',
    housePriceLabel: '房屋总价',
    housePriceHint: '不含税费装修的房产成交总价（须 > 0）',
    purchaseExtraLabel: '税费 / 装修等额外购入成本（可选）',
    purchaseExtraHint: '契税、中介费、硬装软装等一次性投入',
    wanUnit: '万元',
    yuanUnit: '元',
    perMonthUnit: '元/月',
    perYearUnit: '元/年',
    yearsUnit: '年',
    monthsUnit: '个月/年',
    rentSectionTitle: '租金与持有成本',
    monthlyRentLabel: '月租金',
    monthlyPropertyFeeLabel: '物业费（月）',
    monthlyMaintenanceLabel: '月均维修与杂费预留',
    vacancyLabel: '空置损失设置',
    vacancyModeMonths: '按空置月数',
    vacancyModePercent: '按空置率 %',
    vacancyMonthsHint: pct => `相当于年空置率 ${pct}%`,
    vacancyPercentHint: months => `相当于每年空置约 ${months} 个月`,
    financeSectionTitle: '房贷与涨幅假设',
    monthlyMortgageLabel: '房贷月供（可选，无贷款填 0）',
    monthlyMortgageHint: '用于计算实际月均净现金流；资产毛/净租金回报率按总购入成本口径计算',
    rentGrowthLabel: '租金年涨幅 (%)',
    priceGrowthLabel: '房价年涨幅 (%)',
    growthHint: `支持 ${MIN_GROWTH_PERCENT}% 到 +${MAX_GROWTH_PERCENT}%，用于 ${PROJECTION_YEARS} 年总回报推算`,
    kpiGrossYield: '毛租金回报率',
    kpiGrossSub: annual => `名义年租金 ${annual} 元`,
    kpiNetYield: '净租金回报率',
    kpiNetSub: drag => `空置与维护损耗 -${drag}`,
    kpiAnnualNetRental: '年净租金收入',
    kpiAnnualNetSub: (effRent, holdCost) => `有效租金 ${effRent} - 持有 ${holdCost}`,
    kpiMonthlyNetCashFlow: '月均净现金流',
    kpiCashFlowSubNoMortgage: annualCf => `未计房贷，年净现金流 ${annualCf} 元`,
    kpiCashFlowSubWithMortgage: (mortgage, annualCf) =>
      `已扣月供 ${mortgage} 元，年净现金流 ${annualCf} 元`,
    kpiStaticPayback: '静态回本年限',
    kpiUnrecoverable: '无法回本',
    kpiStaticPaybackSub: totalAcq => `按总购入成本 ${totalAcq} 万元 / 年净租金`,
    kpiUnrecoverableSub: '当前年净租金收入 ≤ 0，无法靠租金回本',
    kpiTenYearTotal: `${PROJECTION_YEARS} 年累计总回报率`,
    kpiTenYearSub: (annualized, capGain) => `年化 ${annualized} · 含净增值 ${capGain} 万`,
    cashFlowNegativeBadge: '现金流为负',
    conclusionTitle: '收益诊断与敏感度提示',
    benchmarkBeatsWealth: (netYield, wealthRate) =>
      `当前净租金回报率 ${netYield}，跑赢银行定期（${DEPOSIT_BENCHMARK_PERCENT}%）及常见稳健理财参考线（${wealthRate}%），具备较强现金回报支撑。`,
    benchmarkBeatsDeposit: (netYield, depRate, wealthRate) =>
      `当前净租金回报率 ${netYield}，高于银行定期参考线（${depRate}%），但低于稳健理财参考线（${wealthRate}%），长期收益仍部分依赖房价或租金增长。`,
    benchmarkBelowDeposit: (netYield, depRate) =>
      `当前净租金回报率 ${netYield}，低于银行定期存款参考水平（${depRate}%），纯租金收益偏低，需重点关注空置风险与未来增值空间。`,
    benchmarkNegative:
      '当前净租金回报率 ≤ 0%，扣除空置、物业与维修成本后已出现净亏损，请复核租金定价或持有成本。',
    sensitivityTip: (drag, vacLoss, holdCost, extraYield, drop) =>
      `空置与运维敏感度：毛/净回报率相差 ${drag}（年空置损失 ${vacLoss} 元 + 年持有成本 ${holdCost} 元）。若每年多空置 1 个月，净回报率将降至 ${extraYield}（下降 ${drop}）。`,
    longPaybackTip: (yearsText, threshold) =>
      `回本周期偏长提示：静态回本需 ${yearsText}（超过 ${threshold} 年警戒线），仅靠租金收回本金周期较长，投资安全垫主要取决于地段保值与租金成长性。`,
    negativeCashFlowTip: monthlyGap =>
      `月现金流承压提示：计入房贷月供后，每月需额外贴补约 ${monthlyGap} 元现金流，请确保家庭日常现金流足以覆盖还贷与空置期波动。`,
    disclaimer:
      '免责声明：测算结果基于静态成本与固定年涨幅假设，未计入所得税、大额翻新、贷款本金摊还差异与交易税费变化，仅供参考，不构成任何房产投资或金融建议。',
    breakdownTitle: '年度收支与 10 年回报明细',
    itemTotalAcq: '购入总成本（房价 + 税费装修）',
    itemGrossRent: '名义年租金收入',
    itemVacancyLoss: '年空置租金损失',
    itemEffectiveRent: '年有效租金收入',
    itemPropertyFee: '年物业费支出',
    itemMaintenance: '年均维修与杂费',
    itemNetRental: '年净租金收入（不计房贷）',
    itemMortgageAnnual: '年房贷月供支出',
    itemNetCashFlow: '年实际净现金流（含房贷）',
    itemTenYearGrossRent: '10 年累计名义租金',
    itemTenYearNetRental: '10 年累计净租金收入',
    itemTenYearPropertyValue: '第 10 年末预估房产市值',
    itemTenYearNetCashFlow: '10 年累计净现金流（含房贷）',
    chartTitle: `${PROJECTION_YEARS} 年累计收益构成曲线（单位：万元）`,
    chartLegendNetRent: '累计净租金收入',
    chartLegendCapGain: '房产净增值（扣额外购入成本）',
    chartLegendTotalReturn: '累计总回报',
    chartUnitLabel: '累计收益 (万元)',
    yearTick: y => `第${y}年`,
    rentCompTitle: '不同租金水平下的回报对比',
    rentCompSubtitle: '保持房价、空置率与持有成本不变，观察租金波动 ±20% / +30% 对回报率与现金流的影响',
    colRentScenario: '租金水平',
    colMonthlyRent: '月租金',
    colGrossYield: '毛回报率',
    colNetYield: '净回报率',
    colMonthlyCashFlow: '月均净现金流',
    colPayback: '静态回本',
    colTenYearReturn: '10年总回报 / 年化',
    currentBadge: '当前',
    yearlyTableTitle: `第 1–${PROJECTION_YEARS} 年逐年回报推算明细`,
    colYear: '年份',
    colYearMonthlyRent: '当年月租',
    colEffectiveRent: '年有效租金',
    colNetRental: '年净租金',
    colNetCashFlow: '年净现金流',
    colCumNetRental: '累计净租金',
    colEstValue: '预估市值',
    colTotalReturn: '累计总回报',
    errorTitle: '输入参数有误，请检查后重试',
    errors: {
      invalid_house_price: '请输入有效的房屋总价（万元）。',
      house_price_zero_or_negative: '房屋总价必须大于 0 万元，无法计算回报率。',
      house_price_out_of_range: `房屋总价不能超过 ${MAX_HOUSE_PRICE_WAN.toLocaleString('en-US')} 万元。`,
      invalid_purchase_extra_cost: '请输入有效的税费/装修等额外购入成本。',
      purchase_extra_cost_out_of_range: `额外购入成本需在 0–${MAX_PURCHASE_EXTRA_WAN.toLocaleString('en-US')} 万元之间。`,
      invalid_monthly_rent: '请输入有效的月租金。',
      monthly_rent_out_of_range: `月租金需在 0–${MAX_MONTHLY_RENT_YUAN.toLocaleString('en-US')} 元之间。`,
      invalid_monthly_property_fee: '请输入有效的月物业费。',
      monthly_property_fee_out_of_range: `月物业费需在 0–${MAX_MONTHLY_COST_YUAN.toLocaleString('en-US')} 元之间。`,
      invalid_monthly_maintenance: '请输入有效的月均维修与杂费。',
      monthly_maintenance_out_of_range: `月均维修费需在 0–${MAX_MONTHLY_COST_YUAN.toLocaleString('en-US')} 元之间。`,
      invalid_vacancy_months: '请输入有效的年空置月数。',
      vacancy_months_out_of_range: '年空置月数必须在 0–12 个月之间。',
      invalid_vacancy_rate: '请输入有效的空置率百分比。',
      vacancy_rate_out_of_range: '空置率必须在 0%–100% 之间。',
      invalid_monthly_mortgage: '请输入有效的房贷月供金额。',
      monthly_mortgage_out_of_range: `房贷月供需在 0–${MAX_MONTHLY_MORTGAGE_YUAN.toLocaleString('en-US')} 元之间。`,
      invalid_rent_growth: '请输入有效的租金年涨幅。',
      rent_growth_out_of_range: `租金年涨幅需在 ${MIN_GROWTH_PERCENT}% 至 ${MAX_GROWTH_PERCENT}% 之间。`,
      invalid_price_growth: '请输入有效的房价年涨幅。',
      price_growth_out_of_range: `房价年涨幅需在 ${MIN_GROWTH_PERCENT}% 至 ${MAX_GROWTH_PERCENT}% 之间。`,
    },
    reportTitle: '租金回报率测算报告',
  },
  'en-US': {
    presetsTitle: 'Scenario Presets',
    presetLabels: {
      'baseline-300w': '3M Property, 6k/mo Rent',
      'with-mortgage-neg-cf': 'With Mortgage (Neg. Cash Flow)',
      'high-vacancy-2m': '2 Months Vacancy / Year',
      'growth-3pct-10y': '3% Rent Growth (10Y Return)',
    },
    resetBtn: 'Reset',
    clearBtn: 'Clear',
    copyReport: 'Copy Summary',
    assetSectionTitle: 'Property Acquisition Cost',
    housePriceLabel: 'Property Price',
    housePriceHint: 'Base property purchase price before taxes & renovation (must be > 0)',
    purchaseExtraLabel: 'Taxes, Renovation & Extra Costs (Optional)',
    purchaseExtraHint: 'One-time deed tax, agency commission, and fit-out expenses',
    wanUnit: '10k CNY',
    yuanUnit: 'CNY',
    perMonthUnit: '/ mo',
    perYearUnit: '/ yr',
    yearsUnit: 'yrs',
    monthsUnit: 'mo / yr',
    rentSectionTitle: 'Rental Income & Holding Costs',
    monthlyRentLabel: 'Monthly Rent',
    monthlyPropertyFeeLabel: 'Monthly Property / HOA Fee',
    monthlyMaintenanceLabel: 'Avg. Monthly Maintenance Reserve',
    vacancyLabel: 'Vacancy Allowance',
    vacancyModeMonths: 'Vacant Months',
    vacancyModePercent: 'Vacancy Rate %',
    vacancyMonthsHint: pct => `Equivalent to ${pct}% annual vacancy rate`,
    vacancyPercentHint: months => `Equivalent to ~${months} vacant months per year`,
    financeSectionTitle: 'Mortgage & Growth Assumptions',
    monthlyMortgageLabel: 'Monthly Mortgage Payment (Optional, 0 if none)',
    monthlyMortgageHint:
      'Used to compute net monthly cash flow; gross/net yields are measured on total acquisition cost',
    rentGrowthLabel: 'Annual Rent Growth (%)',
    priceGrowthLabel: 'Annual Property Appreciation (%)',
    growthHint: `Accepts ${MIN_GROWTH_PERCENT}% to +${MAX_GROWTH_PERCENT}% for the ${PROJECTION_YEARS}-year projection`,
    kpiGrossYield: 'Gross Rental Yield',
    kpiGrossSub: annual => `Nominal annual rent: ${annual}`,
    kpiNetYield: 'Net Rental Yield',
    kpiNetSub: drag => `Vacancy & opex drag: -${drag}`,
    kpiAnnualNetRental: 'Annual Net Rental Income',
    kpiAnnualNetSub: (effRent, holdCost) => `Effective ${effRent} − Holding ${holdCost}`,
    kpiMonthlyNetCashFlow: 'Monthly Net Cash Flow',
    kpiCashFlowSubNoMortgage: annualCf => `No mortgage · Annual cash flow ${annualCf}`,
    kpiCashFlowSubWithMortgage: (mortgage, annualCf) =>
      `After ${mortgage}/mo mortgage · Annual ${annualCf}`,
    kpiStaticPayback: 'Static Payback Period',
    kpiUnrecoverable: 'Unrecoverable',
    kpiStaticPaybackSub: totalAcq => `Total cost ${totalAcq} × 10k / annual net rent`,
    kpiUnrecoverableSub: 'Annual net rental income ≤ 0; cannot recover principal from rent',
    kpiTenYearTotal: `${PROJECTION_YEARS}-Year Total Return`,
    kpiTenYearSub: (annualized, capGain) => `Annualized ${annualized} · Net gain ${capGain} ×10k`,
    cashFlowNegativeBadge: 'Negative Cash Flow',
    conclusionTitle: 'Yield Diagnosis & Sensitivity',
    benchmarkBeatsWealth: (netYield, wealthRate) =>
      `Net rental yield (${netYield}) beats both time deposits (${DEPOSIT_BENCHMARK_PERCENT}%) and typical low-risk wealth products (${wealthRate}%), offering solid cash-yield support.`,
    benchmarkBeatsDeposit: (netYield, depRate, wealthRate) =>
      `Net rental yield (${netYield}) exceeds bank time deposits (${depRate}%), though below conservative wealth benchmarks (${wealthRate}%). Long-term performance still relies partly on rent or price growth.`,
    benchmarkBelowDeposit: (netYield, depRate) =>
      `Net rental yield (${netYield}) trails standard time deposits (${depRate}%). Pure rental return is thin—watch vacancy risk and capital appreciation potential closely.`,
    benchmarkNegative:
      'Net rental yield is ≤ 0%. Vacancy and holding costs wipe out gross rent; verify rent pricing or reduce expenses.',
    sensitivityTip: (drag, vacLoss, holdCost, extraYield, drop) =>
      `Vacancy & Opex Sensitivity: Gross-to-net spread is ${drag} (${vacLoss} vacancy loss + ${holdCost} holding costs/yr). One extra vacant month/yr lowers net yield to ${extraYield} (−${drop}).`,
    longPaybackTip: (yearsText, threshold) =>
      `Long Payback Notice: Static payback takes ${yearsText} (above the ${threshold}-year threshold). Recovering cost via rent alone is slow; asset quality and rent growth matter most.`,
    negativeCashFlowTip: monthlyGap =>
      `Negative Cash Flow Notice: Including the mortgage payment creates a monthly cash shortfall of ${monthlyGap}. Ensure liquid cash flow covers debt service and vacant periods.`,
    disclaimer:
      'Disclaimer: Estimates use static holding costs and constant annual growth rates without modeling income taxes, major capex, or mortgage principal amortization differences. For reference only, not investment advice.',
    breakdownTitle: 'Annual Cash Flow & 10-Year Summary',
    itemTotalAcq: 'Total Acquisition Cost (Price + Extras)',
    itemGrossRent: 'Gross Annual Rent',
    itemVacancyLoss: 'Annual Vacancy Loss',
    itemEffectiveRent: 'Effective Annual Rent',
    itemPropertyFee: 'Annual Property / HOA Fee',
    itemMaintenance: 'Annual Maintenance Reserve',
    itemNetRental: 'Annual Net Rental Income (Pre-Debt)',
    itemMortgageAnnual: 'Annual Mortgage Payments',
    itemNetCashFlow: 'Annual Net Cash Flow (Post-Debt)',
    itemTenYearGrossRent: '10-Year Cumulative Gross Rent',
    itemTenYearNetRental: '10-Year Cumulative Net Rental Income',
    itemTenYearPropertyValue: 'Estimated Property Value (End of Year 10)',
    itemTenYearNetCashFlow: '10-Year Cumulative Net Cash Flow (Post-Debt)',
    chartTitle: `${PROJECTION_YEARS}-Year Cumulative Return Breakdown (10k CNY)`,
    chartLegendNetRent: 'Cum. Net Rental',
    chartLegendCapGain: 'Net Price Appreciation',
    chartLegendTotalReturn: 'Cum. Total Return',
    chartUnitLabel: 'Cumulative Return (10k)',
    yearTick: y => `Y${y}`,
    rentCompTitle: 'Yield Comparison Across Rent Levels',
    rentCompSubtitle:
      'Holding property price, vacancy, and expenses constant while varying monthly rent from −20% to +30%',
    colRentScenario: 'Rent Level',
    colMonthlyRent: 'Monthly Rent',
    colGrossYield: 'Gross Yield',
    colNetYield: 'Net Yield',
    colMonthlyCashFlow: 'Monthly Cash Flow',
    colPayback: 'Static Payback',
    colTenYearReturn: '10Y Total / Annualized',
    currentBadge: 'Current',
    yearlyTableTitle: `Year 1–${PROJECTION_YEARS} Projection Schedule`,
    colYear: 'Year',
    colYearMonthlyRent: 'Monthly Rent',
    colEffectiveRent: 'Effective Rent',
    colNetRental: 'Net Rental',
    colNetCashFlow: 'Net Cash Flow',
    colCumNetRental: 'Cum. Net Rental',
    colEstValue: 'Est. Value',
    colTotalReturn: 'Cum. Total Return',
    errorTitle: 'Invalid input parameters',
    errors: {
      invalid_house_price: 'Please enter a valid property price.',
      house_price_zero_or_negative: 'Property price must be greater than 0 to calculate yields.',
      house_price_out_of_range: `Property price cannot exceed ${MAX_HOUSE_PRICE_WAN.toLocaleString('en-US')} (10k).`,
      invalid_purchase_extra_cost: 'Please enter valid extra acquisition costs.',
      purchase_extra_cost_out_of_range: `Extra costs must be between 0 and ${MAX_PURCHASE_EXTRA_WAN.toLocaleString('en-US')} (10k).`,
      invalid_monthly_rent: 'Please enter a valid monthly rent.',
      monthly_rent_out_of_range: `Monthly rent must be between 0 and ${MAX_MONTHLY_RENT_YUAN.toLocaleString('en-US')}.`,
      invalid_monthly_property_fee: 'Please enter a valid monthly property fee.',
      monthly_property_fee_out_of_range: `Monthly property fee must be between 0 and ${MAX_MONTHLY_COST_YUAN.toLocaleString('en-US')}.`,
      invalid_monthly_maintenance: 'Please enter a valid monthly maintenance reserve.',
      monthly_maintenance_out_of_range: `Monthly maintenance must be between 0 and ${MAX_MONTHLY_COST_YUAN.toLocaleString('en-US')}.`,
      invalid_vacancy_months: 'Please enter valid vacant months per year.',
      vacancy_months_out_of_range: 'Vacant months must be between 0 and 12.',
      invalid_vacancy_rate: 'Please enter a valid vacancy rate percentage.',
      vacancy_rate_out_of_range: 'Vacancy rate must be between 0% and 100%.',
      invalid_monthly_mortgage: 'Please enter a valid monthly mortgage payment.',
      monthly_mortgage_out_of_range: `Monthly mortgage must be between 0 and ${MAX_MONTHLY_MORTGAGE_YUAN.toLocaleString('en-US')}.`,
      invalid_rent_growth: 'Please enter a valid annual rent growth rate.',
      rent_growth_out_of_range: `Annual rent growth must be between ${MIN_GROWTH_PERCENT}% and ${MAX_GROWTH_PERCENT}%.`,
      invalid_price_growth: 'Please enter a valid annual appreciation rate.',
      price_growth_out_of_range: `Annual appreciation must be between ${MIN_GROWTH_PERCENT}% and ${MAX_GROWTH_PERCENT}%.`,
    },
    reportTitle: 'Rental Yield Calculation Report',
  },
  'ja-JP': {
    presetsTitle: 'シナリオプリセット',
    presetLabels: {
      'baseline-300w': '300万物件・家賃6,000',
      'with-mortgage-neg-cf': 'ローン返済あり（赤字CF）',
      'high-vacancy-2m': '年間空室2ヶ月・維持費込み',
      'growth-3pct-10y': '家賃年3%上昇・10年リターン',
    },
    resetBtn: 'リセット',
    clearBtn: 'クリア',
    copyReport: '試算結果をコピー',
    assetSectionTitle: '物件取得コスト',
    housePriceLabel: '物件価格',
    housePriceHint: '諸費用・リフォーム前の物件本体価格（0より大きい値）',
    purchaseExtraLabel: '諸費用・リフォーム等（任意）',
    purchaseExtraHint: '取得税、仲介手数料、内装費などの初期投資',
    wanUnit: '万元',
    yuanUnit: '元',
    perMonthUnit: '/ 月',
    perYearUnit: '/ 年',
    yearsUnit: '年',
    monthsUnit: 'ヶ月 / 年',
    rentSectionTitle: '家賃・維持費・空室',
    monthlyRentLabel: '月額家賃',
    monthlyPropertyFeeLabel: '月額管理費・共益費',
    monthlyMaintenanceLabel: '月平均修繕・雑費引当',
    vacancyLabel: '空室損失の設定',
    vacancyModeMonths: '空室月数で指定',
    vacancyModePercent: '空室率 % で指定',
    vacancyMonthsHint: pct => `年間空室率 ${pct}% に相当`,
    vacancyPercentHint: months => `年間約 ${months} ヶ月の空室に相当`,
    financeSectionTitle: 'ローン返済・上昇率仮定',
    monthlyMortgageLabel: 'ローン月額返済（任意・なしは0）',
    monthlyMortgageHint:
      '月間純キャッシュフロー算出用。表面・実質利回りは総取得コスト基準で算出します',
    rentGrowthLabel: '家賃年間上昇率 (%)',
    priceGrowthLabel: '物件価格年間上昇率 (%)',
    growthHint: `${MIN_GROWTH_PERCENT}%〜+${MAX_GROWTH_PERCENT}% に対応（${PROJECTION_YEARS}年総リターン試算用）`,
    kpiGrossYield: '表面利回り（グロス）',
    kpiGrossSub: annual => `満室想定年間家賃 ${annual}`,
    kpiNetYield: '実質利回り（ネット）',
    kpiNetSub: drag => `空室・維持費による低下 -${drag}`,
    kpiAnnualNetRental: '年間純家賃収入',
    kpiAnnualNetSub: (effRent, holdCost) => `実効家賃 ${effRent} − 維持費 ${holdCost}`,
    kpiMonthlyNetCashFlow: '月平均純キャッシュフロー',
    kpiCashFlowSubNoMortgage: annualCf => `ローンなし・年間純CF ${annualCf}`,
    kpiCashFlowSubWithMortgage: (mortgage, annualCf) =>
      `ローン ${mortgage}/月 控除後・年間CF ${annualCf}`,
    kpiStaticPayback: '単純回収年数',
    kpiUnrecoverable: '回収不可',
    kpiStaticPaybackSub: totalAcq => `総取得コスト ${totalAcq}万 ÷ 年間純家賃収入`,
    kpiUnrecoverableSub: '年間純家賃収入が 0 以下のため家賃のみでの回収は不可',
    kpiTenYearTotal: `${PROJECTION_YEARS}年累計総リターン`,
    kpiTenYearSub: (annualized, capGain) => `年率 ${annualized}・純値上がり ${capGain}万`,
    cashFlowNegativeBadge: 'CFマイナス',
    conclusionTitle: '収益診断と感度アドバイス',
    benchmarkBeatsWealth: (netYield, wealthRate) =>
      `実質利回り ${netYield} は定期預金目安（${DEPOSIT_BENCHMARK_PERCENT}%）および安定運用目安（${wealthRate}%）を上回り、安定したインカムゲインが期待できます。`,
    benchmarkBeatsDeposit: (netYield, depRate, wealthRate) =>
      `実質利回り ${netYield} は定期預金目安（${depRate}%）を上回りますが、安定運用目安（${wealthRate}%）未満です。長期リターンは家賃や物件価格の上昇にも依存します。`,
    benchmarkBelowDeposit: (netYield, depRate) =>
      `実質利回り ${netYield} は定期預金目安（${depRate}%）を下回っています。純粋な家賃収益が薄いため、空室リスクや値上がり余地を慎重に評価してください。`,
    benchmarkNegative:
      '実質利回りが 0% 以下です。空室損失と維持費が家賃収入を上回っているため、賃料設定またはコストの見直しが必要です。',
    sensitivityTip: (drag, vacLoss, holdCost, extraYield, drop) =>
      `空室・維持費の感度：表面と実質の差は ${drag}（年間空室損 ${vacLoss} ＋ 維持費 ${holdCost}）。年間空室がさらに 1 ヶ月増えると実質利回りは ${extraYield}（-${drop}）へ低下します。`,
    longPaybackTip: (yearsText, threshold) =>
      `長期回収に関する注意：単純回収年数は ${yearsText}（目安 ${threshold} 年超）と長めです。家賃だけでの元本回収には時間がかかるため、資産価値の維持が重要になります。`,
    negativeCashFlowTip: monthlyGap =>
      `キャッシュフロー不足の注意：ローン返済を含めると毎月約 ${monthlyGap} の持ち出しが発生します。空室期間も含めて手元資金に余裕があるかご確認ください。`,
    disclaimer:
      '免責事項：本試算は固定の維持費および一定の年間成長率を仮定した参考値であり、所得税・大規模修繕・元本返済構成や売却諸費用は考慮していません。投資判断の助言ではありません。',
    breakdownTitle: '年間収支・10年リターン内訳',
    itemTotalAcq: '総取得コスト（価格＋諸費用）',
    itemGrossRent: '満室想定年間家賃',
    itemVacancyLoss: '年間空室損失',
    itemEffectiveRent: '実効年間家賃収入',
    itemPropertyFee: '年間管理費・共益費',
    itemMaintenance: '年間修繕・雑費引当',
    itemNetRental: '年間純家賃収入（ローン前）',
    itemMortgageAnnual: '年間ローン返済額',
    itemNetCashFlow: '年間純キャッシュフロー（ローン後）',
    itemTenYearGrossRent: '10年累計想定家賃',
    itemTenYearNetRental: '10年累計純家賃収入',
    itemTenYearPropertyValue: '10年末推定物件価格',
    itemTenYearNetCashFlow: '10年累計純CF（ローン後）',
    chartTitle: `${PROJECTION_YEARS}年累計リターン推移（単位：万元）`,
    chartLegendNetRent: '累計純家賃収入',
    chartLegendCapGain: '物件純値上がり益',
    chartLegendTotalReturn: '累計総リターン',
    chartUnitLabel: '累計リターン (万元)',
    yearTick: y => `${y}年目`,
    rentCompTitle: '家賃水準別の利回り比較',
    rentCompSubtitle: '物件価格・空室率・維持費を固定し、家賃が −20%〜+30% 変動した場合の比較',
    colRentScenario: '家賃水準',
    colMonthlyRent: '月額家賃',
    colGrossYield: '表面利回り',
    colNetYield: '実質利回り',
    colMonthlyCashFlow: '月平均純CF',
    colPayback: '単純回収',
    colTenYearReturn: '10年総リターン / 年率',
    currentBadge: '現在',
    yearlyTableTitle: `1〜${PROJECTION_YEARS}年目 年別リターン推移表`,
    colYear: '年次',
    colYearMonthlyRent: '月額家賃',
    colEffectiveRent: '実効家賃',
    colNetRental: '純家賃収入',
    colNetCashFlow: '年間純CF',
    colCumNetRental: '累計純家賃',
    colEstValue: '推定価格',
    colTotalReturn: '累計総リターン',
    errorTitle: '入力内容に誤りがあります',
    errors: {
      invalid_house_price: '有効な物件価格（万元）を入力してください。',
      house_price_zero_or_negative: '物件価格は 0 より大きい値を入力してください。',
      house_price_out_of_range: `物件価格は ${MAX_HOUSE_PRICE_WAN.toLocaleString('en-US')} 万元以下にしてください。`,
      invalid_purchase_extra_cost: '有効な諸費用・リフォーム費を入力してください。',
      purchase_extra_cost_out_of_range: `諸費用は 0〜${MAX_PURCHASE_EXTRA_WAN.toLocaleString('en-US')} 万元の範囲で入力してください。`,
      invalid_monthly_rent: '有効な月額家賃を入力してください。',
      monthly_rent_out_of_range: `月額家賃は 0〜${MAX_MONTHLY_RENT_YUAN.toLocaleString('en-US')} の範囲で入力してください。`,
      invalid_monthly_property_fee: '有効な月額管理費を入力してください。',
      monthly_property_fee_out_of_range: `月額管理費は 0〜${MAX_MONTHLY_COST_YUAN.toLocaleString('en-US')} の範囲で入力してください。`,
      invalid_monthly_maintenance: '有効な月平均修繕費を入力してください。',
      monthly_maintenance_out_of_range: `月平均修繕費は 0〜${MAX_MONTHLY_COST_YUAN.toLocaleString('en-US')} の範囲で入力してください。`,
      invalid_vacancy_months: '有効な年間空室月数を入力してください。',
      vacancy_months_out_of_range: '年間空室月数は 0〜12 ヶ月の範囲で入力してください。',
      invalid_vacancy_rate: '有効な空室率（%）を入力してください。',
      vacancy_rate_out_of_range: '空室率は 0%〜100% の範囲で入力してください。',
      invalid_monthly_mortgage: '有効なローン月額返済額を入力してください。',
      monthly_mortgage_out_of_range: `ローン月額返済額は 0〜${MAX_MONTHLY_MORTGAGE_YUAN.toLocaleString('en-US')} の範囲で入力してください。`,
      invalid_rent_growth: '有効な家賃年間上昇率を入力してください。',
      rent_growth_out_of_range: `家賃年間上昇率は ${MIN_GROWTH_PERCENT}%〜${MAX_GROWTH_PERCENT}% の範囲で入力してください。`,
      invalid_price_growth: '有効な物件価格上昇率を入力してください。',
      price_growth_out_of_range: `物件価格上昇率は ${MIN_GROWTH_PERCENT}%〜${MAX_GROWTH_PERCENT}% の範囲で入力してください。`,
    },
    reportTitle: '家賃利回り試算レポート',
  },
}

export default function RentalYieldCalculator() {
  const { language } = useI18n()
  const ui = UI_COPY[language] ?? UI_COPY['zh-CN']

  const [housePriceWan, setHousePriceWan] = useState(DEFAULT_PRESET.housePriceWan)
  const [purchaseExtraCostWan, setPurchaseExtraCostWan] = useState(DEFAULT_PRESET.purchaseExtraCostWan)
  const [monthlyRent, setMonthlyRent] = useState(DEFAULT_PRESET.monthlyRent)
  const [monthlyPropertyFee, setMonthlyPropertyFee] = useState(DEFAULT_PRESET.monthlyPropertyFee)
  const [monthlyMaintenance, setMonthlyMaintenance] = useState(DEFAULT_PRESET.monthlyMaintenance)
  const [vacancyMode, setVacancyMode] = useState<VacancyInputMode>(DEFAULT_PRESET.vacancyMode)
  const [vacancyMonths, setVacancyMonths] = useState(DEFAULT_PRESET.vacancyMonths)
  const [vacancyRate, setVacancyRate] = useState(DEFAULT_PRESET.vacancyRate)
  const [monthlyMortgage, setMonthlyMortgage] = useState(DEFAULT_PRESET.monthlyMortgage)
  const [rentGrowth, setRentGrowth] = useState(DEFAULT_PRESET.rentGrowth)
  const [priceGrowth, setPriceGrowth] = useState(DEFAULT_PRESET.priceGrowth)

  const applyPreset = (preset: RentalScenarioPreset) => {
    setHousePriceWan(preset.housePriceWan)
    setPurchaseExtraCostWan(preset.purchaseExtraCostWan)
    setMonthlyRent(preset.monthlyRent)
    setMonthlyPropertyFee(preset.monthlyPropertyFee)
    setMonthlyMaintenance(preset.monthlyMaintenance)
    setVacancyMode(preset.vacancyMode)
    setVacancyMonths(preset.vacancyMonths)
    setVacancyRate(preset.vacancyRate)
    setMonthlyMortgage(preset.monthlyMortgage)
    setRentGrowth(preset.rentGrowth)
    setPriceGrowth(preset.priceGrowth)
  }

  const clearAll = () => {
    setHousePriceWan('')
    setPurchaseExtraCostWan('0')
    setMonthlyRent('')
    setMonthlyPropertyFee('0')
    setMonthlyMaintenance('0')
    setVacancyMonths('0')
    setVacancyRate('0')
    setMonthlyMortgage('0')
    setRentGrowth('0')
    setPriceGrowth('0')
  }

  const handleVacancyModeSwitch = (nextMode: VacancyInputMode) => {
    if (nextMode === vacancyMode) return
    if (nextMode === 'percent') {
      const m = Number(vacancyMonths)
      if (Number.isFinite(m) && m >= 0 && m <= 12) {
        setVacancyRate(((m / 12) * 100).toFixed(2).replace(/\.00$/, ''))
      }
    } else {
      const r = Number(vacancyRate)
      if (Number.isFinite(r) && r >= 0 && r <= 100) {
        setVacancyMonths(((r / 100) * 12).toFixed(2).replace(/\.00$/, ''))
      }
    }
    setVacancyMode(nextMode)
  }

  const outcome = useMemo(
    () =>
      parseAndCalculateRentalYield({
        housePriceWan,
        purchaseExtraCostWan,
        monthlyRent,
        monthlyPropertyFee,
        monthlyMaintenance,
        vacancyMode,
        vacancyMonths,
        vacancyRate,
        monthlyMortgage,
        rentGrowth,
        priceGrowth,
      }),
    [
      housePriceWan,
      purchaseExtraCostWan,
      monthlyRent,
      monthlyPropertyFee,
      monthlyMaintenance,
      vacancyMode,
      vacancyMonths,
      vacancyRate,
      monthlyMortgage,
      rentGrowth,
      priceGrowth,
    ]
  )

  const derivedVacancyHint = useMemo(() => {
    if (vacancyMode === 'months') {
      const m = Number(vacancyMonths)
      const pct = Number.isFinite(m) && m >= 0 && m <= 12 ? ((m / 12) * 100).toFixed(1) : '—'
      return ui.vacancyMonthsHint(pct)
    }
    const r = Number(vacancyRate)
    const months = Number.isFinite(r) && r >= 0 && r <= 100 ? ((r / 100) * 12).toFixed(1) : '—'
    return ui.vacancyPercentHint(months)
  }, [vacancyMode, vacancyMonths, vacancyRate, ui])

  const reportText = useMemo(() => {
    if (!outcome.ok) return ''
    const d = outcome.data
    const paybackStr =
      d.staticPaybackYears !== null
        ? `${d.staticPaybackYears.toFixed(1)} ${ui.yearsUnit}`
        : ui.kpiUnrecoverable
    const annStr =
      d.tenYearAnnualizedReturnPercent !== null
        ? formatPercent(d.tenYearAnnualizedReturnPercent)
        : '—'
    return [
      ui.reportTitle,
      `• ${ui.itemTotalAcq}: ${formatWan(d.totalAcquisitionCostYuan)} ${ui.wanUnit}`,
      `• ${ui.monthlyRentLabel}: ${formatMoney(d.monthlyRentYuan)} ${ui.perMonthUnit}`,
      `• ${ui.kpiGrossYield}: ${formatPercent(d.grossYieldPercent)}`,
      `• ${ui.kpiNetYield}: ${formatPercent(d.netYieldPercent)}`,
      `• ${ui.kpiAnnualNetRental}: ${formatMoney(d.annualNetRentalIncomeYuan)} ${ui.perYearUnit}`,
      `• ${ui.kpiMonthlyNetCashFlow}: ${formatMoney(d.monthlyNetCashFlowYuan)} ${ui.perMonthUnit}`,
      `• ${ui.kpiStaticPayback}: ${paybackStr}`,
      `• ${ui.kpiTenYearTotal}: ${formatPercent(d.tenYearTotalReturnPercent)} (${annStr})`,
    ].join('\n')
  }, [outcome, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Presets & Actions */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-200">
              <Sparkles className="w-4 h-4 text-orange-500" />
              <span>{ui.presetsTitle}</span>
            </div>
            <div className="flex items-center gap-2">
              {outcome.ok && <CopyButton text={reportText} label={ui.copyReport} />}
              <button
                type="button"
                onClick={() => applyPreset(DEFAULT_PRESET)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {ui.resetBtn}
              </button>
              <button
                type="button"
                onClick={clearAll}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-600 dark:text-gray-300 hover:text-red-600 dark:hover:text-red-400 hover:border-red-300 dark:hover:border-red-800 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {ui.clearBtn}
              </button>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {RENTAL_SCENARIO_PRESETS.map(p => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-800/60 text-gray-700 dark:text-gray-200 hover:border-orange-400 hover:text-orange-600 dark:hover:text-orange-400 transition-colors"
              >
                {ui.presetLabels[p.id]}
              </button>
            ))}
          </div>
        </div>

        {/* Input Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Card 1: Property Acquisition */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
            <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
              <Building2 className="w-4 h-4 text-orange-500" />
              <h2>{ui.assetSectionTitle}</h2>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {ui.housePriceLabel}
              </label>
              <div className="relative">
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="1"
                  value={housePriceWan}
                  onChange={e => setHousePriceWan(e.target.value)}
                  className="w-full px-3 py-2 pr-16 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                  {ui.wanUnit}
                </span>
              </div>
              <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">{ui.housePriceHint}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {ui.purchaseExtraLabel}
              </label>
              <div className="relative">
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.5"
                  value={purchaseExtraCostWan}
                  onChange={e => setPurchaseExtraCostWan(e.target.value)}
                  className="w-full px-3 py-2 pr-16 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                  {ui.wanUnit}
                </span>
              </div>
              <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">{ui.purchaseExtraHint}</p>
            </div>
          </div>

          {/* Card 2: Rent & Holding Costs */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
            <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
              <Coins className="w-4 h-4 text-emerald-500" />
              <h2>{ui.rentSectionTitle}</h2>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {ui.monthlyRentLabel}
              </label>
              <div className="relative">
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="100"
                  value={monthlyRent}
                  onChange={e => setMonthlyRent(e.target.value)}
                  className="w-full px-3 py-2 pr-14 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                  {ui.perMonthUnit}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {ui.monthlyPropertyFeeLabel}
                </label>
                <div className="relative">
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="50"
                    value={monthlyPropertyFee}
                    onChange={e => setMonthlyPropertyFee(e.target.value)}
                    className="w-full px-3 py-2 pr-12 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] text-gray-400">
                    {ui.yuanUnit}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {ui.monthlyMaintenanceLabel}
                </label>
                <div className="relative">
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="50"
                    value={monthlyMaintenance}
                    onChange={e => setMonthlyMaintenance(e.target.value)}
                    className="w-full px-3 py-2 pr-12 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] text-gray-400">
                    {ui.yuanUnit}
                  </span>
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  {ui.vacancyLabel}
                </label>
                <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden text-xs">
                  <button
                    type="button"
                    onClick={() => handleVacancyModeSwitch('months')}
                    className={`px-2 py-1 transition-colors ${
                      vacancyMode === 'months'
                        ? 'bg-orange-500 text-white font-medium'
                        : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300'
                    }`}
                  >
                    {ui.vacancyModeMonths}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleVacancyModeSwitch('percent')}
                    className={`px-2 py-1 transition-colors ${
                      vacancyMode === 'percent'
                        ? 'bg-orange-500 text-white font-medium'
                        : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300'
                    }`}
                  >
                    {ui.vacancyModePercent}
                  </button>
                </div>
              </div>
              {vacancyMode === 'months' ? (
                <div className="relative">
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    max="12"
                    step="0.5"
                    value={vacancyMonths}
                    onChange={e => setVacancyMonths(e.target.value)}
                    className="w-full px-3 py-2 pr-20 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                    {ui.monthsUnit}
                  </span>
                </div>
              ) : (
                <div className="relative">
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    max="100"
                    step="0.5"
                    value={vacancyRate}
                    onChange={e => setVacancyRate(e.target.value)}
                    className="w-full px-3 py-2 pr-10 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">%</span>
                </div>
              )}
              <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">{derivedVacancyHint}</p>
            </div>
          </div>

          {/* Card 3: Mortgage & Growth */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
            <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
              <TrendingUp className="w-4 h-4 text-blue-500" />
              <h2>{ui.financeSectionTitle}</h2>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {ui.monthlyMortgageLabel}
              </label>
              <div className="relative">
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="100"
                  value={monthlyMortgage}
                  onChange={e => setMonthlyMortgage(e.target.value)}
                  className="w-full px-3 py-2 pr-14 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                  {ui.perMonthUnit}
                </span>
              </div>
              <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">{ui.monthlyMortgageHint}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {ui.rentGrowthLabel}
                </label>
                <div className="relative">
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.5"
                    value={rentGrowth}
                    onChange={e => setRentGrowth(e.target.value)}
                    className="w-full px-3 py-2 pr-8 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">%</span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {ui.priceGrowthLabel}
                </label>
                <div className="relative">
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.5"
                    value={priceGrowth}
                    onChange={e => setPriceGrowth(e.target.value)}
                    className="w-full px-3 py-2 pr-8 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">%</span>
                </div>
              </div>
            </div>
            <p className="text-xs text-gray-400 dark:text-gray-500">{ui.growthHint}</p>
          </div>
        </div>

        {/* Error Display */}
        {!outcome.ok && 'error' in outcome && (
          <div
            role="alert"
            className="rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 p-4 flex items-start gap-3"
          >
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-semibold text-red-800 dark:text-red-300">
                {ui.errorTitle}
              </div>
              <div className="text-sm text-red-700 dark:text-red-400 mt-0.5">
                {ui.errors[outcome.error]}
              </div>
            </div>
          </div>
        )}

        {/* Results */}
        {outcome.ok && 'data' in outcome && (() => {
          const d = outcome.data
          const paybackLabel =
            d.staticPaybackYears !== null
              ? `${d.staticPaybackYears.toFixed(1)} ${ui.yearsUnit}`
              : ui.kpiUnrecoverable
          const annualizedStr =
            d.tenYearAnnualizedReturnPercent !== null
              ? formatPercent(d.tenYearAnnualizedReturnPercent)
              : '—'

          return (
            <>
              {/* KPI Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                  <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                    <span>{ui.kpiGrossYield}</span>
                    <Percent className="w-3.5 h-3.5 text-orange-500" />
                  </div>
                  <div className="mt-2 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                    {formatPercent(d.grossYieldPercent)}
                  </div>
                  <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {ui.kpiGrossSub(formatCompactMoney(d.grossAnnualRentYuan))}
                  </div>
                </div>

                <div className="rounded-xl border border-orange-200 dark:border-orange-900/60 bg-orange-50/50 dark:bg-orange-950/20 p-4">
                  <div className="flex items-center justify-between text-xs text-orange-700 dark:text-orange-300 font-medium">
                    <span>{ui.kpiNetYield}</span>
                    <Calculator className="w-3.5 h-3.5 text-orange-500" />
                  </div>
                  <div
                    className={`mt-2 text-2xl font-bold font-mono ${
                      d.netYieldPercent > 0
                        ? 'text-orange-600 dark:text-orange-400'
                        : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {formatPercent(d.netYieldPercent)}
                  </div>
                  <div className="mt-1 text-xs text-gray-600 dark:text-gray-400">
                    {ui.kpiNetSub(formatPercent(d.yieldDragPercent))}
                  </div>
                </div>

                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {ui.kpiAnnualNetRental}
                  </div>
                  <div
                    className={`mt-2 text-2xl font-bold font-mono ${
                      d.annualNetRentalIncomeYuan >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {formatCompactMoney(d.annualNetRentalIncomeYuan)} {ui.yuanUnit}
                  </div>
                  <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {ui.kpiAnnualNetSub(
                      formatCompactMoney(d.effectiveAnnualRentYuan),
                      formatCompactMoney(d.annualHoldingCostYuan)
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {ui.kpiMonthlyNetCashFlow}
                    </span>
                    {d.isNegativeCashFlow && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300">
                        {ui.cashFlowNegativeBadge}
                      </span>
                    )}
                  </div>
                  <div
                    className={`mt-2 text-2xl font-bold font-mono ${
                      d.monthlyNetCashFlowYuan >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {formatMoney(d.monthlyNetCashFlowYuan)} {ui.yuanUnit}
                  </div>
                  <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {d.monthlyMortgageYuan > 0
                      ? ui.kpiCashFlowSubWithMortgage(
                          formatCompactMoney(d.monthlyMortgageYuan),
                          formatCompactMoney(d.annualNetCashFlowYuan)
                        )
                      : ui.kpiCashFlowSubNoMortgage(formatCompactMoney(d.annualNetCashFlowYuan))}
                  </div>
                </div>

                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {ui.kpiStaticPayback}
                  </div>
                  <div
                    className={`mt-2 text-2xl font-bold font-mono ${
                      d.isLongPayback
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-gray-900 dark:text-gray-100'
                    }`}
                  >
                    {paybackLabel}
                  </div>
                  <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {d.staticPaybackYears !== null
                      ? ui.kpiStaticPaybackSub(formatWan(d.totalAcquisitionCostYuan))
                      : ui.kpiUnrecoverableSub}
                  </div>
                </div>

                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {ui.kpiTenYearTotal}
                  </div>
                  <div
                    className={`mt-2 text-2xl font-bold font-mono ${
                      d.tenYearTotalReturnPercent >= 0
                        ? 'text-blue-600 dark:text-blue-400'
                        : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {formatPercent(d.tenYearTotalReturnPercent)}
                  </div>
                  <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {ui.kpiTenYearSub(annualizedStr, formatWan(d.tenYearCapitalGainNetYuan))}
                  </div>
                </div>
              </div>

              {/* Conclusion & Advice */}
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-3">
                <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                  {d.benchmarkLevel === 'beats_wealth' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  ) : d.benchmarkLevel === 'beats_deposit' ? (
                    <Info className="w-4 h-4 text-blue-500" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                  )}
                  <h2>{ui.conclusionTitle}</h2>
                </div>

                <ul className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                  <li className="flex items-start gap-2">
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-orange-500 flex-shrink-0" />
                    <span>
                      {d.benchmarkLevel === 'beats_wealth'
                        ? ui.benchmarkBeatsWealth(
                            formatPercent(d.netYieldPercent),
                            WEALTH_BENCHMARK_PERCENT.toFixed(1)
                          )
                        : d.benchmarkLevel === 'beats_deposit'
                        ? ui.benchmarkBeatsDeposit(
                            formatPercent(d.netYieldPercent),
                            DEPOSIT_BENCHMARK_PERCENT.toFixed(2),
                            WEALTH_BENCHMARK_PERCENT.toFixed(1)
                          )
                        : d.benchmarkLevel === 'below_deposit'
                        ? ui.benchmarkBelowDeposit(
                            formatPercent(d.netYieldPercent),
                            DEPOSIT_BENCHMARK_PERCENT.toFixed(2)
                          )
                        : ui.benchmarkNegative}
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-blue-500 flex-shrink-0" />
                    <span>
                      {ui.sensitivityTip(
                        formatPercent(d.yieldDragPercent),
                        formatCompactMoney(d.annualVacancyLossYuan),
                        formatCompactMoney(d.annualHoldingCostYuan),
                        formatPercent(d.oneExtraVacancyMonthNetYieldPercent),
                        formatPercent(d.oneExtraVacancyMonthYieldDropPercent)
                      )}
                    </span>
                  </li>
                  {d.isLongPayback && (
                    <li className="flex items-start gap-2 text-amber-700 dark:text-amber-300">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-amber-500 flex-shrink-0" />
                      <span>
                        {ui.longPaybackTip(paybackLabel, LONG_PAYBACK_THRESHOLD_YEARS)}
                      </span>
                    </li>
                  )}
                  {d.isNegativeCashFlow && (
                    <li className="flex items-start gap-2 text-red-700 dark:text-red-300">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-red-500 flex-shrink-0" />
                      <span>
                        {ui.negativeCashFlowTip(
                          formatMoney(Math.abs(d.monthlyNetCashFlowYuan))
                        )}
                      </span>
                    </li>
                  )}
                </ul>

                <p className="pt-2 border-t border-gray-100 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                  {ui.disclaimer}
                </p>
              </div>

              {/* Breakdown & Chart */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-5 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5">
                  <h2 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                    {ui.breakdownTitle}
                  </h2>
                  <dl className="divide-y divide-gray-100 dark:divide-gray-800 text-sm">
                    {[
                      {
                        label: ui.itemTotalAcq,
                        val: `${formatWan(d.totalAcquisitionCostYuan)} ${ui.wanUnit}`,
                      },
                      {
                        label: ui.itemGrossRent,
                        val: `${formatMoney(d.grossAnnualRentYuan)} ${ui.yuanUnit}`,
                      },
                      {
                        label: ui.itemVacancyLoss,
                        val: `−${formatMoney(d.annualVacancyLossYuan)} ${ui.yuanUnit}`,
                      },
                      {
                        label: ui.itemEffectiveRent,
                        val: `${formatMoney(d.effectiveAnnualRentYuan)} ${ui.yuanUnit}`,
                      },
                      {
                        label: ui.itemPropertyFee,
                        val: `−${formatMoney(d.annualPropertyFeeYuan)} ${ui.yuanUnit}`,
                      },
                      {
                        label: ui.itemMaintenance,
                        val: `−${formatMoney(d.annualMaintenanceYuan)} ${ui.yuanUnit}`,
                      },
                      {
                        label: ui.itemNetRental,
                        val: `${formatMoney(d.annualNetRentalIncomeYuan)} ${ui.yuanUnit}`,
                        strong: true,
                      },
                      ...(d.monthlyMortgageYuan > 0
                        ? [
                            {
                              label: ui.itemMortgageAnnual,
                              val: `−${formatMoney(d.annualMortgageYuan)} ${ui.yuanUnit}`,
                            },
                            {
                              label: ui.itemNetCashFlow,
                              val: `${formatMoney(d.annualNetCashFlowYuan)} ${ui.yuanUnit}`,
                              strong: true,
                            },
                          ]
                        : []),
                      {
                        label: ui.itemTenYearGrossRent,
                        val: `${formatWan(d.tenYearCumulativeGrossRentYuan)} ${ui.wanUnit}`,
                      },
                      {
                        label: ui.itemTenYearNetRental,
                        val: `${formatWan(d.tenYearCumulativeNetRentalYuan)} ${ui.wanUnit}`,
                      },
                      {
                        label: ui.itemTenYearPropertyValue,
                        val: `${formatWan(d.tenYearPropertyValueYuan)} ${ui.wanUnit}`,
                      },
                      ...(d.monthlyMortgageYuan > 0
                        ? [
                            {
                              label: ui.itemTenYearNetCashFlow,
                              val: `${formatWan(d.tenYearCumulativeNetCashFlowYuan)} ${ui.wanUnit}`,
                            },
                          ]
                        : []),
                    ].map(row => (
                      <div key={row.label} className="py-2 flex items-center justify-between gap-2">
                        <dt className="text-gray-600 dark:text-gray-400">{row.label}</dt>
                        <dd
                          className={`font-mono text-right ${
                            row.strong
                              ? 'font-semibold text-gray-900 dark:text-gray-100'
                              : 'text-gray-800 dark:text-gray-200'
                          }`}
                        >
                          {row.val}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>

                <div className="lg:col-span-7 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                        <LineChart className="w-4 h-4 text-orange-500" />
                        <h2>{ui.chartTitle}</h2>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
                        <span className="inline-flex items-center gap-1">
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                          {ui.chartLegendNetRent}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                          {ui.chartLegendCapGain}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                          {ui.chartLegendTotalReturn}
                        </span>
                      </div>
                    </div>
                    <TenYearReturnChart
                      series={d.yearlySeries}
                      ariaLabel={ui.chartUnitLabel}
                      yearTick={ui.yearTick}
                    />
                  </div>
                </div>
              </div>

              {/* Rent Level Comparison Table */}
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5">
                <div className="mb-3">
                  <h2 className="font-semibold text-gray-900 dark:text-gray-100">
                    {ui.rentCompTitle}
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.rentCompSubtitle}
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left border-collapse">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                        <th className="py-2 pr-3 font-medium">{ui.colRentScenario}</th>
                        <th className="py-2 px-3 font-medium text-right">{ui.colMonthlyRent}</th>
                        <th className="py-2 px-3 font-medium text-right">{ui.colGrossYield}</th>
                        <th className="py-2 px-3 font-medium text-right">{ui.colNetYield}</th>
                        <th className="py-2 px-3 font-medium text-right">{ui.colMonthlyCashFlow}</th>
                        <th className="py-2 px-3 font-medium text-right">{ui.colPayback}</th>
                        <th className="py-2 pl-3 font-medium text-right">{ui.colTenYearReturn}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                      {d.rentComparisons.map(row => (
                        <tr
                          key={row.factor}
                          className={
                            row.isCurrent
                              ? 'bg-orange-50/70 dark:bg-orange-950/25 font-medium'
                              : 'hover:bg-gray-50 dark:hover:bg-gray-800/40'
                          }
                        >
                          <td className="py-2.5 pr-3 whitespace-nowrap">
                            {row.isCurrent ? (
                              <span className="inline-flex items-center gap-1.5 text-orange-600 dark:text-orange-400">
                                <span>{ui.currentBadge}</span>
                              </span>
                            ) : (
                              <span className="font-mono text-gray-600 dark:text-gray-300">
                                {row.labelPercent > 0 ? `+${row.labelPercent}%` : `${row.labelPercent}%`}
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono">
                            {formatCompactMoney(row.monthlyRentYuan)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono">
                            {formatPercent(row.grossYieldPercent)}
                          </td>
                          <td
                            className={`py-2.5 px-3 text-right font-mono ${
                              row.netYieldPercent > 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-red-600 dark:text-red-400'
                            }`}
                          >
                            {formatPercent(row.netYieldPercent)}
                          </td>
                          <td
                            className={`py-2.5 px-3 text-right font-mono ${
                              row.monthlyNetCashFlow >= 0
                                ? 'text-gray-800 dark:text-gray-200'
                                : 'text-red-600 dark:text-red-400'
                            }`}
                          >
                            {formatCompactMoney(row.monthlyNetCashFlow)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono">
                            {row.staticPaybackYears !== null
                              ? `${row.staticPaybackYears.toFixed(1)} ${ui.yearsUnit}`
                              : ui.kpiUnrecoverable}
                          </td>
                          <td className="py-2.5 pl-3 text-right font-mono">
                            {formatPercent(row.tenYearTotalReturnPercent)} /{' '}
                            {row.tenYearAnnualizedReturnPercent !== null
                              ? formatPercent(row.tenYearAnnualizedReturnPercent)
                              : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 10-Year Schedule */}
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5">
                <h2 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                  {ui.yearlyTableTitle}
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left border-collapse">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                        <th className="py-2 pr-3 font-medium">{ui.colYear}</th>
                        <th className="py-2 px-3 font-medium text-right">{ui.colYearMonthlyRent}</th>
                        <th className="py-2 px-3 font-medium text-right">{ui.colEffectiveRent}</th>
                        <th className="py-2 px-3 font-medium text-right">{ui.colNetRental}</th>
                        {d.monthlyMortgageYuan > 0 && (
                          <th className="py-2 px-3 font-medium text-right">{ui.colNetCashFlow}</th>
                        )}
                        <th className="py-2 px-3 font-medium text-right">{ui.colCumNetRental}</th>
                        <th className="py-2 px-3 font-medium text-right">{ui.colEstValue}</th>
                        <th className="py-2 pl-3 font-medium text-right">{ui.colTotalReturn}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                      {d.yearlySeries.map(row => (
                        <tr key={row.year} className="hover:bg-gray-50 dark:hover:bg-gray-800/40">
                          <td className="py-2 pr-3 font-mono whitespace-nowrap">
                            {ui.yearTick(row.year)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono">
                            {formatCompactMoney(row.monthlyRent)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono">
                            {formatCompactMoney(row.effectiveAnnualRent)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono">
                            {formatCompactMoney(row.annualNetRentalIncome)}
                          </td>
                          {d.monthlyMortgageYuan > 0 && (
                            <td
                              className={`py-2 px-3 text-right font-mono ${
                                row.annualNetCashFlow >= 0
                                  ? 'text-gray-800 dark:text-gray-200'
                                  : 'text-red-600 dark:text-red-400'
                              }`}
                            >
                              {formatCompactMoney(row.annualNetCashFlow)}
                            </td>
                          )}
                          <td className="py-2 px-3 text-right font-mono">
                            {formatWan(row.cumulativeNetRentalIncome)} {ui.wanUnit}
                          </td>
                          <td className="py-2 px-3 text-right font-mono">
                            {formatWan(row.estimatedPropertyValue)} {ui.wanUnit}
                          </td>
                          <td className="py-2 pl-3 text-right font-mono font-medium text-blue-600 dark:text-blue-400">
                            {formatWan(row.cumulativeTotalReturn)} {ui.wanUnit} (
                            {formatPercent(row.cumulativeTotalReturnPercent)})
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )
        })()}
      </div>
    </ToolPage>
  )
}

function TenYearReturnChart({
  series,
  ariaLabel,
  yearTick,
}: {
  series: YearlyRentalProjection[]
  ariaLabel: string
  yearTick: (y: number) => string
}) {
  const width = 640
  const height = 250
  const padLeft = 58
  const padRight = 20
  const padTop = 18
  const padBottom = 32
  const innerW = width - padLeft - padRight
  const innerH = height - padTop - padBottom

  const valuesWan = series.flatMap(s => [
    s.cumulativeNetRentalIncome / 10_000,
    s.capitalAppreciationNet / 10_000,
    s.cumulativeTotalReturn / 10_000,
  ])
  const rawMax = Math.max(...valuesWan, 1)
  const rawMin = Math.min(...valuesWan, 0)
  const yMin = rawMin < 0 ? Math.floor(rawMin / 5) * 5 : 0
  const yMax = Math.max(yMin + 5, Math.ceil((rawMax * 1.1) / 5) * 5)
  const span = Math.max(1, yMax - yMin)

  const count = series.length
  const toY = (valWan: number) => padTop + ((yMax - valWan) / span) * innerH
  const toX = (idx: number) =>
    count <= 1 ? padLeft + innerW / 2 : padLeft + (idx / (count - 1)) * innerW

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map(ratio =>
    Math.round((yMin + ratio * span) * 10) / 10
  )

  const rentPts = series
    .map((s, idx) => `${toX(idx).toFixed(1)},${toY(s.cumulativeNetRentalIncome / 10_000).toFixed(1)}`)
    .join(' ')
  const capPts = series
    .map((s, idx) => `${toX(idx).toFixed(1)},${toY(s.capitalAppreciationNet / 10_000).toFixed(1)}`)
    .join(' ')
  const totalPts = series
    .map((s, idx) => `${toX(idx).toFixed(1)},${toY(s.cumulativeTotalReturn / 10_000).toFixed(1)}`)
    .join(' ')

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[320px] h-auto select-none"
        role="img"
        aria-label={ariaLabel}
      >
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

        {yMin < 0 && (
          <line
            x1={padLeft}
            y1={toY(0)}
            x2={width - padRight}
            y2={toY(0)}
            stroke="currentColor"
            className="text-gray-300 dark:text-gray-700"
            strokeWidth="1"
          />
        )}

        {series.map((s, idx) => (
          <text
            key={s.year}
            x={toX(idx)}
            y={height - 10}
            textAnchor="middle"
            className="fill-gray-400 dark:fill-gray-500 text-[10px] font-mono"
          >
            {yearTick(s.year)}
          </text>
        ))}

        <polyline
          fill="none"
          stroke="#10b981"
          strokeWidth="2.2"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={rentPts}
        />
        <polyline
          fill="none"
          stroke="#f59e0b"
          strokeWidth="2.2"
          strokeDasharray="5 3"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={capPts}
        />
        <polyline
          fill="none"
          stroke="#3b82f6"
          strokeWidth="2.6"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={totalPts}
        />

        {series.map((s, idx) => (
          <g key={s.year}>
            <circle cx={toX(idx)} cy={toY(s.cumulativeNetRentalIncome / 10_000)} r={2.8} fill="#10b981" />
            <circle cx={toX(idx)} cy={toY(s.capitalAppreciationNet / 10_000)} r={2.5} fill="#f59e0b" />
            <circle cx={toX(idx)} cy={toY(s.cumulativeTotalReturn / 10_000)} r={3.2} fill="#3b82f6" />
          </g>
        ))}
      </svg>
    </div>
  )
}
