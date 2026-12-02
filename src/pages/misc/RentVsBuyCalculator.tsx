import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  BREAKEVEN_SEARCH_HORIZON_YEARS,
  calculateRentVsBuy,
  DEED_TAX_PRESET_RATES,
  MAX_ANNUAL_HOLDING_COST_YUAN,
  MAX_DOWN_PAYMENT_PERCENT,
  MAX_GROWTH_PERCENT,
  MAX_HOLDING_YEARS,
  MAX_HOUSE_PRICE_WAN,
  MAX_LOAN_YEARS,
  MAX_MONTHLY_RENT_YUAN,
  MAX_ONE_TIME_COST_YUAN,
  MAX_RATE_PERCENT,
  MIN_DOWN_PAYMENT_PERCENT,
  MIN_GROWTH_PERCENT,
  MIN_HOLDING_YEARS,
  MIN_LOAN_YEARS,
  type DeedTaxPreset,
  type RentVsBuyErrorCode,
  type YearlyRentVsBuyPoint,
} from '../../lib/rentVsBuyCalculator'
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Home,
  Info,
  KeyRound,
  LineChart,
  RotateCcw,
  Scale,
  Sparkles,
  Trash2,
} from 'lucide-react'

interface ScenarioPreset {
  id: string
  monthlyRent: string
  rentGrowth: string
  housePriceWan: string
  downPaymentPercent: string
  loanYears: string
  mortgageRate: string
  holdingYears: string
  annualHoldingCost: string
  homeAppreciation: string
  opportunityRate: string
  rentDeposit: string
  rentOneTimeCost: string
  deedTaxPreset: DeedTaxPreset
  deedTaxRate: string
  extraBuyingCost: string
  label: Record<Language, string>
}

const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'baseline-10y',
    monthlyRent: '3000',
    rentGrowth: '3',
    housePriceWan: '300',
    downPaymentPercent: '30',
    loanYears: '30',
    mortgageRate: '3.3',
    holdingYears: '10',
    annualHoldingCost: '4800',
    homeAppreciation: '2',
    opportunityRate: '2',
    rentDeposit: '3000',
    rentOneTimeCost: '1500',
    deedTaxPreset: 'first_gt_90',
    deedTaxRate: '1.5',
    extraBuyingCost: '0',
    label: {
      'zh-CN': '基准 10年 (租3千 vs 300万首付三成)',
      'en-US': 'Baseline 10y (3k rent vs 3M, 30% down)',
      'ja-JP': '基準 10年 (家賃3千 vs 300万・頭金3割)',
    },
  },
  {
    id: 'short-3y',
    monthlyRent: '3000',
    rentGrowth: '3',
    housePriceWan: '300',
    downPaymentPercent: '30',
    loanYears: '30',
    mortgageRate: '3.3',
    holdingYears: '3',
    annualHoldingCost: '4800',
    homeAppreciation: '1.5',
    opportunityRate: '2',
    rentDeposit: '3000',
    rentOneTimeCost: '1500',
    deedTaxPreset: 'first_gt_90',
    deedTaxRate: '1.5',
    extraBuyingCost: '0',
    label: {
      'zh-CN': '短期持有 3年 (租房更划算)',
      'en-US': 'Short Hold 3y (Renting wins)',
      'ja-JP': '短期 3年 (賃貸が有利)',
    },
  },
  {
    id: 'long-30y',
    monthlyRent: '3000',
    rentGrowth: '3',
    housePriceWan: '300',
    downPaymentPercent: '30',
    loanYears: '30',
    mortgageRate: '3.3',
    holdingYears: '30',
    annualHoldingCost: '4800',
    homeAppreciation: '2',
    opportunityRate: '2',
    rentDeposit: '3000',
    rentOneTimeCost: '1500',
    deedTaxPreset: 'first_gt_90',
    deedTaxRate: '1.5',
    extraBuyingCost: '0',
    label: {
      'zh-CN': '长期自住 30年 (买房更划算)',
      'en-US': 'Long Hold 30y (Buying wins)',
      'ja-JP': '長期 30年 (購入が有利)',
    },
  },
  {
    id: 'zero-growth',
    monthlyRent: '3000',
    rentGrowth: '0',
    housePriceWan: '300',
    downPaymentPercent: '30',
    loanYears: '30',
    mortgageRate: '3.3',
    holdingYears: '10',
    annualHoldingCost: '4800',
    homeAppreciation: '0',
    opportunityRate: '2',
    rentDeposit: '3000',
    rentOneTimeCost: '1500',
    deedTaxPreset: 'first_gt_90',
    deedTaxRate: '1.5',
    extraBuyingCost: '0',
    label: {
      'zh-CN': '零涨幅假设 (房价/租金 0% 增长)',
      'en-US': 'Zero Growth (0% rent & price growth)',
      'ja-JP': 'ゼロ成長 (家賃・住宅価格 0%)',
    },
  },
  {
    id: 'full-cash',
    monthlyRent: '5000',
    rentGrowth: '3',
    housePriceWan: '300',
    downPaymentPercent: '100',
    loanYears: '30',
    mortgageRate: '3.3',
    holdingYears: '10',
    annualHoldingCost: '4800',
    homeAppreciation: '2',
    opportunityRate: '2',
    rentDeposit: '5000',
    rentOneTimeCost: '2500',
    deedTaxPreset: 'first_gt_90',
    deedTaxRate: '1.5',
    extraBuyingCost: '0',
    label: {
      'zh-CN': '首付 100% 全款买房',
      'en-US': '100% All-Cash Purchase',
      'ja-JP': '頭金 100% 一括購入',
    },
  },
]

interface UiText {
  presetsLabel: string
  resetBtn: string
  clearBtn: string
  rentSectionTitle: string
  monthlyRentLabel: string
  monthlyRentHint: string
  rentGrowthLabel: string
  rentDepositLabel: string
  rentDepositHint: string
  rentOneTimeCostLabel: string
  rentOneTimeCostHint: string
  buySectionTitle: string
  housePriceLabel: string
  housePriceUnit: string
  downPaymentLabel: string
  fullCashBadge: string
  loanYearsLabel: string
  yearsUnit: string
  mortgageRateLabel: string
  commercialRateBtn: string
  fundRateBtn: string
  holdingYearsLabel: string
  assumptionsSectionTitle: string
  deedTaxLabel: string
  deedTaxNote: string
  deedPresets: Record<DeedTaxPreset, string>
  deedTaxRateLabel: string
  extraBuyingCostLabel: string
  annualHoldingCostLabel: string
  annualHoldingCostHint: string
  homeAppreciationLabel: string
  opportunityRateLabel: string
  opportunityRateHint: string
  validationTitle: string
  errors: Record<RentVsBuyErrorCode, string>
  verdictTitle: string
  verdictRentWins: (years: number, diff: string) => string
  verdictBuyWins: (years: number, diff: string) => string
  verdictTie: (years: number) => string
  breakevenImmediate: string
  breakevenAtYear: (year: number, rentBetterUntil: number, inHolding: boolean, holding: number) => string
  breakevenNever: (horizon: number) => string
  kpiRentTotal: string
  kpiBuyTotal: string
  kpiDifference: string
  kpiBreakeven: string
  kpiBuyCheaperSub: string
  kpiRentCheaperSub: string
  kpiTieSub: string
  kpiBreakevenYearValue: (y: number) => string
  kpiBreakevenNoneValue: string
  kpiBreakevenSubWithin: string
  kpiBreakevenSubBeyond: (holding: number) => string
  kpiBreakevenSubNone: (horizon: number) => string
  yuanUnit: string
  wanUnit: (v: string) => string
  rentBreakdownTitle: string
  buyBreakdownTitle: string
  copySummaryBtn: string
  copiedLabel: string
  rentItemCumulative: string
  rentItemOneTime: string
  rentItemDepositOpp: string
  rentItemFinalMonthly: string
  buyItemOneTime: string
  buyItemInterest: string
  buyItemHoldingCost: string
  buyItemDownPaymentOpp: string
  buyItemAppreciation: string
  buyItemMetaDownPayment: string
  buyItemMetaLoan: string
  buyItemMetaMonthly: string
  buyItemMetaRemaining: string
  buyItemMetaHomeValue: string
  chartTitle: string
  chartSubtitle: string
  chartLegendRent: string
  chartLegendBuy: string
  chartLegendBreakeven: (y: number) => string
  chartYAxisLabel: string
  chartYearTick: (y: number) => string
  tableTitle: string
  tableShowAll: string
  tableCollapse: string
  colYear: string
  colMonthlyRent: string
  colRentTotal: string
  colBuyTotal: string
  colDiff: string
  colHomeValue: string
  disclaimerTitle: string
  disclaimerBody: string
}

const UI_TEXT: Record<Language, UiText> = {
  'zh-CN': {
    presetsLabel: '典型场景预设',
    resetBtn: '恢复默认',
    clearBtn: '清空输入',
    rentSectionTitle: '租房参数',
    monthlyRentLabel: '初始月租金（元/月）',
    monthlyRentHint: '参考口径：1–1,000,000 元/月',
    rentGrowthLabel: '租金年涨幅假设（%/年）',
    rentDepositLabel: '租房押金（元）',
    rentDepositHint: '退租可退回，仅按定存利率计算资金占用机会成本',
    rentOneTimeCostLabel: '租房中介费/搬家杂费（元）',
    rentOneTimeCostHint: '一次性不可退成本',
    buySectionTitle: '买房与贷款参数',
    housePriceLabel: '房屋总价（万元）',
    housePriceUnit: '万元',
    downPaymentLabel: '首付比例（%）',
    fullCashBadge: '全款买房（无贷款）',
    loanYearsLabel: '贷款年限（年）',
    yearsUnit: '年',
    mortgageRateLabel: '房贷年利率（%）',
    commercialRateBtn: '商贷 3.3%',
    fundRateBtn: '公积金 2.85%',
    holdingYearsLabel: '计划持有/对比年限（年）',
    assumptionsSectionTitle: '税费、持有成本与假设',
    deedTaxLabel: '买房契税预设（参考 051 购房税费口径）',
    deedTaxNote: '简化采用契税比例估算一次性买房税费；如需测算二手房个税/增值税，可配合「购房税费计算器」使用。',
    deedPresets: {
      first_le_90: '首套 ≤90㎡ (1%)',
      first_gt_90: '首套 >90㎡ (1.5%)',
      second: '二套/非普通 (3%)',
      custom: '自定义比例',
    },
    deedTaxRateLabel: '契税税率（%）',
    extraBuyingCostLabel: '其他买房一次性费用（元）',
    annualHoldingCostLabel: '房产税/物业/维修年均成本（元/年）',
    annualHoldingCostHint: '例如物业费 + 维修基金 + 税费等年度持有支出',
    homeAppreciationLabel: '房价年涨幅假设（%/年）',
    opportunityRateLabel: '定存机会成本年利率（%/年）',
    opportunityRateHint: '用于按复利折算首付及押金的资金机会成本',
    validationTitle: '请检查以下输入参数',
    errors: {
      invalid_monthly_rent: '请输入有效的月租金（需大于 0）。',
      monthly_rent_out_of_range: `月租金不能超过 ${MAX_MONTHLY_RENT_YUAN.toLocaleString('en-US')} 元。`,
      invalid_rent_growth: '请输入有效的租金年涨幅（%）。',
      rent_growth_out_of_range: `租金年涨幅需在 ${MIN_GROWTH_PERCENT}% 至 ${MAX_GROWTH_PERCENT}% 之间。`,
      invalid_house_price: '请输入有效的房屋总价（需大于 0 万元）。',
      house_price_out_of_range: `房屋总价不能超过 ${MAX_HOUSE_PRICE_WAN.toLocaleString('en-US')} 万元。`,
      invalid_down_payment_percent: '请输入有效的首付比例（%）。',
      down_payment_percent_out_of_range: `首付比例需在 ${MIN_DOWN_PAYMENT_PERCENT}% 至 ${MAX_DOWN_PAYMENT_PERCENT}% 之间。`,
      invalid_loan_years: '请输入有效的贷款年限（正整数）。',
      loan_years_out_of_range: `贷款年限需在 ${MIN_LOAN_YEARS} 至 ${MAX_LOAN_YEARS} 年之间。`,
      invalid_mortgage_rate: '请输入有效的房贷年利率（有贷款时需大于 0%）。',
      mortgage_rate_out_of_range: `房贷年利率不能超过 ${MAX_RATE_PERCENT}%。`,
      invalid_holding_years: '请输入有效的持有年限（正整数）。',
      holding_years_out_of_range: `持有年限需在 ${MIN_HOLDING_YEARS} 至 ${MAX_HOLDING_YEARS} 年之间。`,
      invalid_annual_holding_cost: '请输入有效的年均持有成本（不能为负数）。',
      annual_holding_cost_out_of_range: `年均持有成本不能超过 ${MAX_ANNUAL_HOLDING_COST_YUAN.toLocaleString('en-US')} 元。`,
      invalid_home_appreciation: '请输入有效的房价年涨幅（%）。',
      home_appreciation_out_of_range: `房价年涨幅需在 ${MIN_GROWTH_PERCENT}% 至 ${MAX_GROWTH_PERCENT}% 之间。`,
      invalid_opportunity_rate: '请输入有效的定存机会成本利率（不能为负数）。',
      opportunity_rate_out_of_range: `定存机会成本利率不能超过 ${MAX_RATE_PERCENT}%。`,
      invalid_rent_deposit: '请输入有效的租房押金（不能为负数）。',
      rent_deposit_out_of_range: `租房押金不能超过 ${MAX_ONE_TIME_COST_YUAN.toLocaleString('en-US')} 元。`,
      invalid_rent_one_time_cost: '请输入有效的租房一次性费用（不能为负数）。',
      rent_one_time_cost_out_of_range: `租房一次性费用不能超过 ${MAX_ONE_TIME_COST_YUAN.toLocaleString('en-US')} 元。`,
      invalid_deed_tax_rate: '请输入有效的契税比例（不能为负数）。',
      deed_tax_rate_out_of_range: `契税比例不能超过 ${MAX_RATE_PERCENT}%。`,
      invalid_extra_buying_cost: '请输入有效的其他买房一次性费用（不能为负数）。',
      extra_buying_cost_out_of_range: `其他买房一次性费用不能超过 ${MAX_ONE_TIME_COST_YUAN.toLocaleString('en-US')} 元。`,
    },
    verdictTitle: '综合结论与建议',
    verdictRentWins: (years, diff) => `按当前参数持有 ${years} 年，租房更划算，预计比买房少花 ${diff} 元。`,
    verdictBuyWins: (years, diff) => `按当前参数持有 ${years} 年，买房更划算，预计比租房少花 ${diff} 元。`,
    verdictTie: (years) => `按当前参数持有 ${years} 年，租房与买房净成本基本持平。`,
    breakevenImmediate: '盈亏平衡点：第 1 年起买房即比租房划算（1 年及以上持有均偏向买房）。',
    breakevenAtYear: (year, rentBetterUntil, inHolding, holding) =>
      inHolding
        ? `盈亏平衡建议：${rentBetterUntil} 年内租房更划算；第 ${year} 年起（超过 ${rentBetterUntil} 年）买房开始比租房划算。`
        : `盈亏平衡建议：在当前 ${holding} 年持有期内租房更划算；按同参数延伸测算，约 ${rentBetterUntil} 年内租房更划算，第 ${year} 年起买房开始反超划算。`,
    breakevenNever: (horizon) =>
      `盈亏平衡建议：在 ${horizon} 年测算周期内，租房始终比买房划算（未出现买房盈亏平衡点）。`,
    kpiRentTotal: '持有期租房净总成本',
    kpiBuyTotal: '持有期买房净总成本',
    kpiDifference: '成本差额（租 − 买）',
    kpiBreakeven: '盈亏平衡年限',
    kpiBuyCheaperSub: '买房更省钱',
    kpiRentCheaperSub: '租房更省钱',
    kpiTieSub: '两者基本持平',
    kpiBreakevenYearValue: y => `第 ${y} 年`,
    kpiBreakevenNoneValue: '未达到',
    kpiBreakevenSubWithin: '持有期内已达平衡',
    kpiBreakevenSubBeyond: holding => `超出当前 ${holding} 年持有期`,
    kpiBreakevenSubNone: horizon => `${horizon} 年内租房始终更低`,
    yuanUnit: '元',
    wanUnit: v => `约 ${v} 万元`,
    rentBreakdownTitle: '租房成本构成明细',
    buyBreakdownTitle: '买房净成本构成明细',
    copySummaryBtn: '复制对比报告',
    copiedLabel: '已复制',
    rentItemCumulative: '持有期累计租金',
    rentItemOneTime: '一次性中介/搬家费',
    rentItemDepositOpp: '押金资金机会成本',
    rentItemFinalMonthly: '期末月租金（第 N 年）',
    buyItemOneTime: '买房一次性成本（契税等）',
    buyItemInterest: '累计已付房贷利息',
    buyItemHoldingCost: '累计物业/房产税/维修',
    buyItemDownPaymentOpp: '首付机会成本（定存复利）',
    buyItemAppreciation: '减：期末房屋增值收益',
    buyItemMetaDownPayment: '首付金额',
    buyItemMetaLoan: '贷款本金',
    buyItemMetaMonthly: '等额本息月供',
    buyItemMetaRemaining: '期末剩余本金',
    buyItemMetaHomeValue: '期末房屋估值',
    chartTitle: '逐年累计净成本对比折线图',
    chartSubtitle: '对比第 1 年至持有期末的租房累计成本与买房净总成本走势（单位：万元）',
    chartLegendRent: '租房累计成本',
    chartLegendBuy: '买房累计净成本',
    chartLegendBreakeven: y => `盈亏平衡点 (第 ${y} 年)`,
    chartYAxisLabel: '累计净成本（万元）',
    chartYearTick: y => `${y}年`,
    tableTitle: '逐年成本对比明细表',
    tableShowAll: '展开全部年份',
    tableCollapse: '仅看关键年份',
    colYear: '年份',
    colMonthlyRent: '当年月租',
    colRentTotal: '租房累计成本',
    colBuyTotal: '买房累计净成本',
    colDiff: '差额 (租−买)',
    colHomeValue: '期末房屋估值',
    disclaimerTitle: '假设说明与免责声明',
    disclaimerBody:
      '本测算中的房价年涨幅、租金年涨幅、定存机会成本利率、物业维修费及契税简化口径（参考 051 购房税费计算器）均为模型假设，未包含卖房交易税费、房贷利率重定价波动、空置风险及通货膨胀差异。结果仅供参考，不构成任何购房或投资建议。',
  },
  'en-US': {
    presetsLabel: 'Scenario Presets',
    resetBtn: 'Reset Defaults',
    clearBtn: 'Clear Inputs',
    rentSectionTitle: 'Renting Parameters',
    monthlyRentLabel: 'Initial Monthly Rent (¥/mo)',
    monthlyRentHint: 'Valid range: 1–1,000,000 ¥/mo',
    rentGrowthLabel: 'Annual Rent Growth (%/yr)',
    rentDepositLabel: 'Rental Deposit (¥)',
    rentDepositHint: 'Refundable at lease end; only opportunity cost is counted',
    rentOneTimeCostLabel: 'One-time Agent & Moving Fee (¥)',
    rentOneTimeCostHint: 'Non-refundable upfront renting cost',
    buySectionTitle: 'Buying & Mortgage Parameters',
    housePriceLabel: 'Home Purchase Price (10k ¥)',
    housePriceUnit: '10k ¥',
    downPaymentLabel: 'Down Payment Ratio (%)',
    fullCashBadge: 'All-Cash (No Mortgage)',
    loanYearsLabel: 'Mortgage Term (Years)',
    yearsUnit: 'yrs',
    mortgageRateLabel: 'Mortgage Annual Rate (%)',
    commercialRateBtn: 'Comm. 3.3%',
    fundRateBtn: 'Fund 2.85%',
    holdingYearsLabel: 'Holding / Comparison Horizon (Years)',
    assumptionsSectionTitle: 'Taxes, Holding Costs & Assumptions',
    deedTaxLabel: 'Deed Tax Tier (Simplified from #051 Tax Tool)',
    deedTaxNote: 'Uses simplified deed tax rates for upfront purchase taxes; use House Purchase Tax Calculator for full VAT/IIT details.',
    deedPresets: {
      first_le_90: '1st Home ≤90m² (1%)',
      first_gt_90: '1st Home >90m² (1.5%)',
      second: '2nd / Non-Ord (3%)',
      custom: 'Custom Rate',
    },
    deedTaxRateLabel: 'Deed Tax Rate (%)',
    extraBuyingCostLabel: 'Other Upfront Buying Costs (¥)',
    annualHoldingCostLabel: 'Annual Property Tax / HOA / Maintenance (¥/yr)',
    annualHoldingCostHint: 'Combined annual ownership & maintenance expenses',
    homeAppreciationLabel: 'Annual Home Appreciation (%/yr)',
    opportunityRateLabel: 'Deposit Opportunity Cost Rate (%/yr)',
    opportunityRateHint: 'Compounded deposit rate applied to down payment & rental deposit',
    validationTitle: 'Please check the following inputs',
    errors: {
      invalid_monthly_rent: 'Enter a valid monthly rent (> 0).',
      monthly_rent_out_of_range: `Monthly rent cannot exceed ${MAX_MONTHLY_RENT_YUAN.toLocaleString('en-US')}.`,
      invalid_rent_growth: 'Enter a valid annual rent growth rate (%).',
      rent_growth_out_of_range: `Rent growth must be between ${MIN_GROWTH_PERCENT}% and ${MAX_GROWTH_PERCENT}%.`,
      invalid_house_price: 'Enter a valid home price (> 0).',
      house_price_out_of_range: `Home price cannot exceed ${MAX_HOUSE_PRICE_WAN.toLocaleString('en-US')} (10k ¥).`,
      invalid_down_payment_percent: 'Enter a valid down payment percentage.',
      down_payment_percent_out_of_range: `Down payment must be between ${MIN_DOWN_PAYMENT_PERCENT}% and ${MAX_DOWN_PAYMENT_PERCENT}%.`,
      invalid_loan_years: 'Enter a valid integer mortgage term.',
      loan_years_out_of_range: `Mortgage term must be between ${MIN_LOAN_YEARS} and ${MAX_LOAN_YEARS} years.`,
      invalid_mortgage_rate: 'Enter a valid mortgage rate (> 0% when financed).',
      mortgage_rate_out_of_range: `Mortgage rate cannot exceed ${MAX_RATE_PERCENT}%.`,
      invalid_holding_years: 'Enter a valid integer holding period.',
      holding_years_out_of_range: `Holding period must be between ${MIN_HOLDING_YEARS} and ${MAX_HOLDING_YEARS} years.`,
      invalid_annual_holding_cost: 'Enter a valid non-negative annual holding cost.',
      annual_holding_cost_out_of_range: `Annual holding cost cannot exceed ${MAX_ANNUAL_HOLDING_COST_YUAN.toLocaleString('en-US')}.`,
      invalid_home_appreciation: 'Enter a valid home price appreciation rate (%).',
      home_appreciation_out_of_range: `Home appreciation must be between ${MIN_GROWTH_PERCENT}% and ${MAX_GROWTH_PERCENT}%.`,
      invalid_opportunity_rate: 'Enter a valid non-negative deposit opportunity rate.',
      opportunity_rate_out_of_range: `Opportunity rate cannot exceed ${MAX_RATE_PERCENT}%.`,
      invalid_rent_deposit: 'Enter a valid non-negative rental deposit.',
      rent_deposit_out_of_range: `Rental deposit cannot exceed ${MAX_ONE_TIME_COST_YUAN.toLocaleString('en-US')}.`,
      invalid_rent_one_time_cost: 'Enter a valid non-negative upfront rental fee.',
      rent_one_time_cost_out_of_range: `Upfront rental fee cannot exceed ${MAX_ONE_TIME_COST_YUAN.toLocaleString('en-US')}.`,
      invalid_deed_tax_rate: 'Enter a valid non-negative deed tax rate.',
      deed_tax_rate_out_of_range: `Deed tax rate cannot exceed ${MAX_RATE_PERCENT}%.`,
      invalid_extra_buying_cost: 'Enter a valid non-negative extra buying cost.',
      extra_buying_cost_out_of_range: `Extra buying cost cannot exceed ${MAX_ONE_TIME_COST_YUAN.toLocaleString('en-US')}.`,
    },
    verdictTitle: 'Summary & Recommendation',
    verdictRentWins: (years, diff) => `Over ${years} years, renting is cheaper by ¥${diff}.`,
    verdictBuyWins: (years, diff) => `Over ${years} years, buying is cheaper by ¥${diff}.`,
    verdictTie: years => `Over ${years} years, renting and buying net costs are roughly equal.`,
    breakevenImmediate: 'Breakeven: Buying becomes cheaper starting from Year 1.',
    breakevenAtYear: (year, rentBetterUntil, inHolding, holding) =>
      inHolding
        ? `Guidance: Renting is cheaper within ${rentBetterUntil} years; buying becomes more cost-effective from Year ${year} onward.`
        : `Guidance: Within your ${holding}-year horizon renting wins; extending the same assumptions, renting is cheaper up to Year ${rentBetterUntil} and buying breaks even at Year ${year}.`,
    breakevenNever: horizon =>
      `Guidance: Under current assumptions, renting stays cheaper across the entire ${horizon}-year horizon (no breakeven reached).`,
    kpiRentTotal: 'Total Renting Net Cost',
    kpiBuyTotal: 'Total Buying Net Cost',
    kpiDifference: 'Cost Difference (Rent − Buy)',
    kpiBreakeven: 'Breakeven Year',
    kpiBuyCheaperSub: 'Buying saves money',
    kpiRentCheaperSub: 'Renting saves money',
    kpiTieSub: 'Roughly break-even',
    kpiBreakevenYearValue: y => `Year ${y}`,
    kpiBreakevenNoneValue: 'Not Reached',
    kpiBreakevenSubWithin: 'Within holding horizon',
    kpiBreakevenSubBeyond: holding => `Beyond ${holding}-yr horizon`,
    kpiBreakevenSubNone: horizon => `Rent stays lower over ${horizon} yrs`,
    yuanUnit: '¥',
    wanUnit: v => `~${v} ×10k ¥`,
    rentBreakdownTitle: 'Renting Cost Breakdown',
    buyBreakdownTitle: 'Buying Net Cost Breakdown',
    copySummaryBtn: 'Copy Summary',
    copiedLabel: 'Copied',
    rentItemCumulative: 'Cumulative Rent Paid',
    rentItemOneTime: 'One-time Agent & Moving Fee',
    rentItemDepositOpp: 'Deposit Opportunity Cost',
    rentItemFinalMonthly: 'Final-Year Monthly Rent',
    buyItemOneTime: 'Upfront Buying Costs (Deed Tax, etc.)',
    buyItemInterest: 'Cumulative Mortgage Interest',
    buyItemHoldingCost: 'Cumulative Tax / HOA / Maintenance',
    buyItemDownPaymentOpp: 'Down Payment Opportunity Cost',
    buyItemAppreciation: 'Less: Home Appreciation Gain',
    buyItemMetaDownPayment: 'Down Payment',
    buyItemMetaLoan: 'Loan Principal',
    buyItemMetaMonthly: 'Monthly Mortgage Payment',
    buyItemMetaRemaining: 'Remaining Loan Principal',
    buyItemMetaHomeValue: 'Estimated Final Home Value',
    chartTitle: 'Cumulative Net Cost Comparison Chart',
    chartSubtitle: 'Year-by-year cumulative renting cost vs. net buying cost (Unit: 10k ¥)',
    chartLegendRent: 'Cumulative Renting Cost',
    chartLegendBuy: 'Cumulative Buying Net Cost',
    chartLegendBreakeven: y => `Breakeven (Yr ${y})`,
    chartYAxisLabel: 'Cumulative Net Cost (10k ¥)',
    chartYearTick: y => `Y${y}`,
    tableTitle: 'Year-by-Year Cost Comparison Table',
    tableShowAll: 'Show All Years',
    tableCollapse: 'Show Key Years',
    colYear: 'Year',
    colMonthlyRent: 'Monthly Rent',
    colRentTotal: 'Rent Total Cost',
    colBuyTotal: 'Buy Net Cost',
    colDiff: 'Diff (Rent − Buy)',
    colHomeValue: 'Est. Home Value',
    disclaimerTitle: 'Assumptions & Disclaimer',
    disclaimerBody:
      'Home appreciation, rent growth, deposit interest rate, annual ownership expenses, and simplified deed tax tiers (referenced from tool #051) are model assumptions. Resale transaction taxes, rate resets, vacancy, and inflation differences are excluded. Results are for reference only and do not constitute financial or real-estate advice.',
  },
  'ja-JP': {
    presetsLabel: '代表シナリオ',
    resetBtn: '初期値に戻す',
    clearBtn: 'クリア',
    rentSectionTitle: '賃貸パラメータ',
    monthlyRentLabel: '初期月額家賃（元/月）',
    monthlyRentHint: '有効範囲：1〜1,000,000 元/月',
    rentGrowthLabel: '家賃の年間上昇率仮定（%/年）',
    rentDepositLabel: '賃貸敷金・保証金（元）',
    rentDepositHint: '退去時返還前提のため預金機会費用のみ算入',
    rentOneTimeCostLabel: '仲介手数料・引越費用等（元）',
    rentOneTimeCostHint: '返還されない初期費用',
    buySectionTitle: '購入・住宅ローンパラメータ',
    housePriceLabel: '物件価格（万元）',
    housePriceUnit: '万元',
    downPaymentLabel: '頭金割合（%）',
    fullCashBadge: '一括購入（ローンなし）',
    loanYearsLabel: 'ローン年数（年）',
    yearsUnit: '年',
    mortgageRateLabel: '住宅ローン年利（%）',
    commercialRateBtn: '民間 3.3%',
    fundRateBtn: '積立金 2.85%',
    holdingYearsLabel: '保有・比較年数（年）',
    assumptionsSectionTitle: '税金・維持費・前提仮定',
    deedTaxLabel: '契税プリセット（#051 購入税金ツール準拠の簡易計算）',
    deedTaxNote: '初期購入税は契税割合で簡易推計します。中古物件の増値税・所得税の詳細は「住宅購入税費計算機」をご利用ください。',
    deedPresets: {
      first_le_90: '1軒目 ≤90㎡ (1%)',
      first_gt_90: '1軒目 >90㎡ (1.5%)',
      second: '2軒目・非普通 (3%)',
      custom: 'カスタム税率',
    },
    deedTaxRateLabel: '契税税率（%）',
    extraBuyingCostLabel: 'その他購入時初期費用（元）',
    annualHoldingCostLabel: '固定資産税・管理費・修繕費（元/年）',
    annualHoldingCostHint: '年間の管理費・修繕・保有税等の合計',
    homeAppreciationLabel: '住宅価格の年間上昇率仮定（%/年）',
    opportunityRateLabel: '定期預金機会費用利率（%/年）',
    opportunityRateHint: '頭金・敷金の機会費用を複利換算するために使用',
    validationTitle: '入力値を確認してください',
    errors: {
      invalid_monthly_rent: '有効な月額家賃（0超）を入力してください。',
      monthly_rent_out_of_range: `月額家賃は ${MAX_MONTHLY_RENT_YUAN.toLocaleString('en-US')} 以下にしてください。`,
      invalid_rent_growth: '有効な家賃上昇率（%）を入力してください。',
      rent_growth_out_of_range: `家賃上昇率は ${MIN_GROWTH_PERCENT}% 〜 ${MAX_GROWTH_PERCENT}% の範囲で入力してください。`,
      invalid_house_price: '有効な物件価格（0超）を入力してください。',
      house_price_out_of_range: `物件価格は ${MAX_HOUSE_PRICE_WAN.toLocaleString('en-US')} 万元以下にしてください。`,
      invalid_down_payment_percent: '有効な頭金割合（%）を入力してください。',
      down_payment_percent_out_of_range: `頭金割合は ${MIN_DOWN_PAYMENT_PERCENT}% 〜 ${MAX_DOWN_PAYMENT_PERCENT}% の範囲で入力してください。`,
      invalid_loan_years: '有効なローン年数（正の整数）を入力してください。',
      loan_years_out_of_range: `ローン年数は ${MIN_LOAN_YEARS} 〜 ${MAX_LOAN_YEARS} 年の範囲で入力してください。`,
      invalid_mortgage_rate: '有効なローン金利（借入時は 0% 超）を入力してください。',
      mortgage_rate_out_of_range: `ローン金利は ${MAX_RATE_PERCENT}% 以下にしてください。`,
      invalid_holding_years: '有効な保有年数（正の整数）を入力してください。',
      holding_years_out_of_range: `保有年数は ${MIN_HOLDING_YEARS} 〜 ${MAX_HOLDING_YEARS} 年の範囲で入力してください。`,
      invalid_annual_holding_cost: '有効な年間保有コスト（0以上）を入力してください。',
      annual_holding_cost_out_of_range: `年間保有コストは ${MAX_ANNUAL_HOLDING_COST_YUAN.toLocaleString('en-US')} 以下にしてください。`,
      invalid_home_appreciation: '有効な住宅価格上昇率（%）を入力してください。',
      home_appreciation_out_of_range: `住宅価格上昇率は ${MIN_GROWTH_PERCENT}% 〜 ${MAX_GROWTH_PERCENT}% の範囲で入力してください。`,
      invalid_opportunity_rate: '有効な機会費用利率（0以上）を入力してください。',
      opportunity_rate_out_of_range: `機会費用利率は ${MAX_RATE_PERCENT}% 以下にしてください。`,
      invalid_rent_deposit: '有効な敷金（0以上）を入力してください。',
      rent_deposit_out_of_range: `敷金は ${MAX_ONE_TIME_COST_YUAN.toLocaleString('en-US')} 以下にしてください。`,
      invalid_rent_one_time_cost: '有効な初期賃貸費用（0以上）を入力してください。',
      rent_one_time_cost_out_of_range: `初期賃貸費用は ${MAX_ONE_TIME_COST_YUAN.toLocaleString('en-US')} 以下にしてください。`,
      invalid_deed_tax_rate: '有効な契税税率（0以上）を入力してください。',
      deed_tax_rate_out_of_range: `契税税率は ${MAX_RATE_PERCENT}% 以下にしてください。`,
      invalid_extra_buying_cost: '有効なその他購入初期費用（0以上）を入力してください。',
      extra_buying_cost_out_of_range: `その他購入初期費用は ${MAX_ONE_TIME_COST_YUAN.toLocaleString('en-US')} 以下にしてください。`,
    },
    verdictTitle: '総合判定とアドバイス',
    verdictRentWins: (years, diff) => `現在の条件で ${years} 年保有する場合、賃貸の方が ${diff} 元お得です。`,
    verdictBuyWins: (years, diff) => `現在の条件で ${years} 年保有する場合、購入の方が ${diff} 元お得です。`,
    verdictTie: years => `現在の条件で ${years} 年保有する場合、賃貸と購入の純コストはほぼ同等です。`,
    breakevenImmediate: '損益分岐点：1年目から購入の方が賃貸よりお得になります。',
    breakevenAtYear: (year, rentBetterUntil, inHolding, holding) =>
      inHolding
        ? `判定目安：${rentBetterUntil} 年以内は賃貸が有利、${year} 年目以降（${rentBetterUntil} 年超）は購入の方が有利になります。`
        : `判定目安：指定の ${holding} 年間では賃貸が有利ですが、同条件を延長すると ${rentBetterUntil} 年以内は賃貸有利、${year} 年目以降に購入が逆転します。`,
    breakevenNever: horizon =>
      `判定目安：現在の前提条件では ${horizon} 年の試算期間を通じて賃貸の方が有利です（損益分岐点なし）。`,
    kpiRentTotal: '保有期間の賃貸純総コスト',
    kpiBuyTotal: '保有期間の購入純総コスト',
    kpiDifference: 'コスト差額（賃貸 − 購入）',
    kpiBreakeven: '損益分岐年数',
    kpiBuyCheaperSub: '購入の方が割安',
    kpiRentCheaperSub: '賃貸の方が割安',
    kpiTieSub: 'ほぼ同等',
    kpiBreakevenYearValue: y => `${y} 年目`,
    kpiBreakevenNoneValue: '到達せず',
    kpiBreakevenSubWithin: '保有期間内に分岐',
    kpiBreakevenSubBeyond: holding => `${holding} 年保有期間外`,
    kpiBreakevenSubNone: horizon => `${horizon} 年間は常に賃貸が低コスト`,
    yuanUnit: '元',
    wanUnit: v => `約 ${v} 万元`,
    rentBreakdownTitle: '賃貸コスト内訳',
    buyBreakdownTitle: '購入純コスト内訳',
    copySummaryBtn: '比較レポートをコピー',
    copiedLabel: 'コピー済み',
    rentItemCumulative: '保有期間累計家賃',
    rentItemOneTime: '仲介手数料・引越費用',
    rentItemDepositOpp: '敷金の預金機会費用',
    rentItemFinalMonthly: '最終年の月額家賃',
    buyItemOneTime: '購入時初期費用（契税等）',
    buyItemInterest: '累計支払ローン利息',
    buyItemHoldingCost: '累計管理費・保有税・修繕費',
    buyItemDownPaymentOpp: '頭金の機会費用（定期複利）',
    buyItemAppreciation: '控除：期末物件値上がり益',
    buyItemMetaDownPayment: '頭金額',
    buyItemMetaLoan: '借入元本',
    buyItemMetaMonthly: '元利均等月額返済',
    buyItemMetaRemaining: '期末ローン残高',
    buyItemMetaHomeValue: '期末推定物件価値',
    chartTitle: '年別累計純コスト比較チャート',
    chartSubtitle: '1年目から保有期末までの賃貸累計コストと購入純コスト推移（単位：万元）',
    chartLegendRent: '賃貸累計コスト',
    chartLegendBuy: '購入累計純コスト',
    chartLegendBreakeven: y => `損益分岐点 (${y}年目)`,
    chartYAxisLabel: '累計純コスト（万元）',
    chartYearTick: y => `${y}年`,
    tableTitle: '年別コスト比較一覧',
    tableShowAll: '全期間を表示',
    tableCollapse: '主要年のみ表示',
    colYear: '年',
    colMonthlyRent: '当年月額家賃',
    colRentTotal: '賃貸累計コスト',
    colBuyTotal: '購入累計純コスト',
    colDiff: '差額 (貸−買)',
    colHomeValue: '期末物件価値',
    disclaimerTitle: '前提条件と免責事項',
    disclaimerBody:
      '物件価格上昇率・家賃上昇率・預金機会費用率・年間維持費・契税（#051 住宅購入税費計算機の簡易税率を参照）はすべて仮定値です。売却時諸費用、金利改定変動、空室リスク、インフレ差は含まれません。試算結果は参考用であり、住宅購入や投資の助言を構成するものではありません。',
  },
}

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatWan(valueYuan: number): string {
  return (valueYuan / 10_000).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function parseStrictNumber(raw: string): number {
  const trimmed = raw.trim()
  if (!trimmed) return Number.NaN
  return Number(trimmed)
}

export default function RentVsBuyCalculator() {
  const { language } = useI18n()
  const ui = UI_TEXT[language]

  const defaultPreset = SCENARIO_PRESETS[0]
  const [monthlyRent, setMonthlyRent] = useState(defaultPreset.monthlyRent)
  const [rentGrowth, setRentGrowth] = useState(defaultPreset.rentGrowth)
  const [housePriceWan, setHousePriceWan] = useState(defaultPreset.housePriceWan)
  const [downPaymentPercent, setDownPaymentPercent] = useState(defaultPreset.downPaymentPercent)
  const [loanYears, setLoanYears] = useState(defaultPreset.loanYears)
  const [mortgageRate, setMortgageRate] = useState(defaultPreset.mortgageRate)
  const [holdingYears, setHoldingYears] = useState(defaultPreset.holdingYears)
  const [annualHoldingCost, setAnnualHoldingCost] = useState(defaultPreset.annualHoldingCost)
  const [homeAppreciation, setHomeAppreciation] = useState(defaultPreset.homeAppreciation)
  const [opportunityRate, setOpportunityRate] = useState(defaultPreset.opportunityRate)
  const [rentDeposit, setRentDeposit] = useState(defaultPreset.rentDeposit)
  const [rentOneTimeCost, setRentOneTimeCost] = useState(defaultPreset.rentOneTimeCost)
  const [deedTaxPreset, setDeedTaxPreset] = useState<DeedTaxPreset>(defaultPreset.deedTaxPreset)
  const [deedTaxRate, setDeedTaxRate] = useState(defaultPreset.deedTaxRate)
  const [extraBuyingCost, setExtraBuyingCost] = useState(defaultPreset.extraBuyingCost)
  const [showAllRows, setShowAllRows] = useState(false)

  const applyPreset = (p: ScenarioPreset) => {
    setMonthlyRent(p.monthlyRent)
    setRentGrowth(p.rentGrowth)
    setHousePriceWan(p.housePriceWan)
    setDownPaymentPercent(p.downPaymentPercent)
    setLoanYears(p.loanYears)
    setMortgageRate(p.mortgageRate)
    setHoldingYears(p.holdingYears)
    setAnnualHoldingCost(p.annualHoldingCost)
    setHomeAppreciation(p.homeAppreciation)
    setOpportunityRate(p.opportunityRate)
    setRentDeposit(p.rentDeposit)
    setRentOneTimeCost(p.rentOneTimeCost)
    setDeedTaxPreset(p.deedTaxPreset)
    setDeedTaxRate(p.deedTaxRate)
    setExtraBuyingCost(p.extraBuyingCost)
  }

  const clearAll = () => {
    setMonthlyRent('')
    setRentGrowth('')
    setHousePriceWan('')
    setDownPaymentPercent('')
    setLoanYears('')
    setMortgageRate('')
    setHoldingYears('')
    setAnnualHoldingCost('')
    setHomeAppreciation('')
    setOpportunityRate('')
    setRentDeposit('')
    setRentOneTimeCost('')
    setDeedTaxPreset('custom')
    setDeedTaxRate('')
    setExtraBuyingCost('')
  }

  const handleDeedTaxPresetChange = (preset: DeedTaxPreset) => {
    setDeedTaxPreset(preset)
    if (preset !== 'custom') {
      setDeedTaxRate(String(DEED_TAX_PRESET_RATES[preset]))
    }
  }

  const outcome = useMemo(() => {
    return calculateRentVsBuy({
      monthlyRentYuan: parseStrictNumber(monthlyRent),
      rentAnnualGrowthPercent: parseStrictNumber(rentGrowth),
      housePriceWan: parseStrictNumber(housePriceWan),
      downPaymentPercent: parseStrictNumber(downPaymentPercent),
      loanYears: parseStrictNumber(loanYears),
      annualMortgageRatePercent: parseStrictNumber(mortgageRate),
      holdingYears: parseStrictNumber(holdingYears),
      annualHoldingCostYuan: parseStrictNumber(annualHoldingCost),
      homeAppreciationPercent: parseStrictNumber(homeAppreciation),
      opportunityRatePercent: parseStrictNumber(opportunityRate),
      rentDepositYuan: parseStrictNumber(rentDeposit),
      rentOneTimeCostYuan: parseStrictNumber(rentOneTimeCost),
      deedTaxRatePercent: parseStrictNumber(deedTaxRate),
      extraBuyingCostYuan: parseStrictNumber(extraBuyingCost),
    })
  }, [
    monthlyRent,
    rentGrowth,
    housePriceWan,
    downPaymentPercent,
    loanYears,
    mortgageRate,
    holdingYears,
    annualHoldingCost,
    homeAppreciation,
    opportunityRate,
    rentDeposit,
    rentOneTimeCost,
    deedTaxRate,
    extraBuyingCost,
  ])

  const summaryText = useMemo(() => {
    if (!outcome.ok) return ''
    const d = outcome.data
    const lines = [
      `[${ui.verdictTitle}]`,
      d.winner === 'buy'
        ? ui.verdictBuyWins(d.holdingYears, formatMoney(d.savingsAmount))
        : d.winner === 'rent'
        ? ui.verdictRentWins(d.holdingYears, formatMoney(d.savingsAmount))
        : ui.verdictTie(d.holdingYears),
      d.breakevenYearExtended === null
        ? ui.breakevenNever(BREAKEVEN_SEARCH_HORIZON_YEARS)
        : d.breakevenYearExtended === 1
        ? ui.breakevenImmediate
        : ui.breakevenAtYear(
            d.breakevenYearExtended,
            d.breakevenYearExtended - 1,
            d.breakevenYearInHolding !== null,
            d.holdingYears
          ),
      '',
      `${ui.kpiRentTotal}: ${formatMoney(d.rentTotalCost)} ${ui.yuanUnit} (${ui.wanUnit(formatWan(d.rentTotalCost))})`,
      `  - ${ui.rentItemCumulative}: ${formatMoney(d.cumulativeRent)} ${ui.yuanUnit}`,
      `  - ${ui.rentItemOneTime}: ${formatMoney(d.rentOneTimeCostYuan)} ${ui.yuanUnit}`,
      `  - ${ui.rentItemDepositOpp}: ${formatMoney(d.rentDepositOppCost)} ${ui.yuanUnit}`,
      `${ui.kpiBuyTotal}: ${formatMoney(d.buyTotalCost)} ${ui.yuanUnit} (${ui.wanUnit(formatWan(d.buyTotalCost))})`,
      `  - ${ui.buyItemOneTime}: ${formatMoney(d.buyingOneTimeCostYuan)} ${ui.yuanUnit}`,
      `  - ${ui.buyItemInterest}: ${formatMoney(d.cumulativeMortgageInterest)} ${ui.yuanUnit}`,
      `  - ${ui.buyItemHoldingCost}: ${formatMoney(d.cumulativeHoldingCost)} ${ui.yuanUnit}`,
      `  - ${ui.buyItemDownPaymentOpp}: ${formatMoney(d.downPaymentOppCost)} ${ui.yuanUnit}`,
      `  - ${ui.buyItemAppreciation}: ${formatMoney(d.homeAppreciationGain)} ${ui.yuanUnit}`,
    ]
    return lines.join('\n')
  }, [outcome, ui])

  const displayedRows = useMemo(() => {
    if (!outcome.ok) return []
    const series = outcome.data.yearlySeries
    if (showAllRows || series.length <= 12) return series
    return series.filter(
      row =>
        row.year === 1 ||
        row.year === series.length ||
        row.year % 5 === 0 ||
        row.year === outcome.data.breakevenYearInHolding
    )
  }, [outcome, showAllRows])

  const isFullCashInput = parseStrictNumber(downPaymentPercent) === 100

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Presets & Actions */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-200">
              <Sparkles className="w-4 h-4 text-orange-500" />
              <span>{ui.presetsLabel}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => applyPreset(defaultPreset)}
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
            {SCENARIO_PRESETS.map(p => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-800/60 text-gray-700 dark:text-gray-200 hover:border-orange-400 hover:text-orange-600 dark:hover:text-orange-400 transition-colors"
              >
                {p.label[language]}
              </button>
            ))}
          </div>
        </div>

        {/* Input Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Card 1: Renting */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
            <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
              <KeyRound className="w-4 h-4 text-emerald-500" />
              <h2>{ui.rentSectionTitle}</h2>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {ui.monthlyRentLabel}
              </label>
              <input
                type="number"
                inputMode="decimal"
                value={monthlyRent}
                onChange={e => setMonthlyRent(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
              <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">{ui.monthlyRentHint}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {ui.rentGrowthLabel}
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                value={rentGrowth}
                onChange={e => setRentGrowth(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {ui.rentDepositLabel}
              </label>
              <input
                type="number"
                inputMode="decimal"
                value={rentDeposit}
                onChange={e => setRentDeposit(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
              <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">{ui.rentDepositHint}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {ui.rentOneTimeCostLabel}
              </label>
              <input
                type="number"
                inputMode="decimal"
                value={rentOneTimeCost}
                onChange={e => setRentOneTimeCost(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
              <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">{ui.rentOneTimeCostHint}</p>
            </div>
          </div>

          {/* Card 2: Buying & Mortgage */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                <Home className="w-4 h-4 text-orange-500" />
                <h2>{ui.buySectionTitle}</h2>
              </div>
              {isFullCashInput && (
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300">
                  {ui.fullCashBadge}
                </span>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {ui.housePriceLabel}
              </label>
              <div className="relative">
                <input
                  type="number"
                  inputMode="decimal"
                  value={housePriceWan}
                  onChange={e => setHousePriceWan(e.target.value)}
                  className="w-full px-3 py-2 pr-14 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                  {ui.housePriceUnit}
                </span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  {ui.downPaymentLabel}
                </label>
                <div className="flex gap-1">
                  {['20', '30', '50', '100'].map(pct => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setDownPaymentPercent(pct)}
                      className={`px-2 py-0.5 rounded text-[11px] font-mono border transition-colors ${
                        downPaymentPercent === pct
                          ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400'
                          : 'border-gray-200 dark:border-gray-700 text-gray-500 hover:border-gray-400'
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="number"
                inputMode="decimal"
                value={downPaymentPercent}
                onChange={e => setDownPaymentPercent(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {ui.loanYearsLabel}
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  disabled={isFullCashInput}
                  value={loanYears}
                  onChange={e => setLoanYears(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 disabled:opacity-50 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {ui.holdingYearsLabel}
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  value={holdingYears}
                  onChange={e => setHoldingYears(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  {ui.mortgageRateLabel}
                </label>
                <div className="flex gap-1">
                  <button
                    type="button"
                    disabled={isFullCashInput}
                    onClick={() => setMortgageRate('3.3')}
                    className="px-2 py-0.5 rounded text-[11px] border border-gray-200 dark:border-gray-700 text-gray-500 hover:border-orange-400 hover:text-orange-600 disabled:opacity-40"
                  >
                    {ui.commercialRateBtn}
                  </button>
                  <button
                    type="button"
                    disabled={isFullCashInput}
                    onClick={() => setMortgageRate('2.85')}
                    className="px-2 py-0.5 rounded text-[11px] border border-gray-200 dark:border-gray-700 text-gray-500 hover:border-orange-400 hover:text-orange-600 disabled:opacity-40"
                  >
                    {ui.fundRateBtn}
                  </button>
                </div>
              </div>
              <input
                type="number"
                inputMode="decimal"
                step="0.05"
                disabled={isFullCashInput}
                value={mortgageRate}
                onChange={e => setMortgageRate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 disabled:opacity-50 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
          </div>

          {/* Card 3: Taxes & Assumptions */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
            <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
              <Building2 className="w-4 h-4 text-blue-500" />
              <h2>{ui.assumptionsSectionTitle}</h2>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.deedTaxLabel}
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {(['first_le_90', 'first_gt_90', 'second', 'custom'] as DeedTaxPreset[]).map(key => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleDeedTaxPresetChange(key)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border text-left transition-colors ${
                      deedTaxPreset === key
                        ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300'
                        : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-gray-400'
                    }`}
                  >
                    {ui.deedPresets[key]}
                  </button>
                ))}
              </div>
              <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">{ui.deedTaxNote}</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {ui.deedTaxRateLabel}
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  value={deedTaxRate}
                  onChange={e => {
                    setDeedTaxPreset('custom')
                    setDeedTaxRate(e.target.value)
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {ui.extraBuyingCostLabel}
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  value={extraBuyingCost}
                  onChange={e => setExtraBuyingCost(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {ui.annualHoldingCostLabel}
              </label>
              <input
                type="number"
                inputMode="decimal"
                value={annualHoldingCost}
                onChange={e => setAnnualHoldingCost(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
              <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">{ui.annualHoldingCostHint}</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {ui.homeAppreciationLabel}
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  value={homeAppreciation}
                  onChange={e => setHomeAppreciation(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {ui.opportunityRateLabel}
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  value={opportunityRate}
                  onChange={e => setOpportunityRate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>
            <p className="-mt-2 text-xs text-gray-400 dark:text-gray-500">{ui.opportunityRateHint}</p>
          </div>
        </div>

        {/* Validation Errors */}
        {outcome.ok === false && (
          <div className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 p-4 text-sm text-red-700 dark:text-red-300">
            <div className="flex items-center gap-2 font-semibold mb-1.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{ui.validationTitle}</span>
            </div>
            <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
              {outcome.errors.map(err => (
                <li key={err}>{ui.errors[err]}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Results */}
        {outcome.ok && (
          <>
            {/* Verdict Banner */}
            <div
              className={`rounded-xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                outcome.data.winner === 'buy'
                  ? 'border-orange-200 dark:border-orange-900/60 bg-orange-50/60 dark:bg-orange-950/20'
                  : outcome.data.winner === 'rent'
                  ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/20'
                  : 'border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                  <CheckCircle2
                    className={`w-5 h-5 shrink-0 ${
                      outcome.data.winner === 'buy'
                        ? 'text-orange-500'
                        : outcome.data.winner === 'rent'
                        ? 'text-emerald-500'
                        : 'text-gray-500'
                    }`}
                  />
                  <span>{ui.verdictTitle}</span>
                </div>
                <p className="text-sm sm:text-base font-medium text-gray-800 dark:text-gray-100">
                  {outcome.data.winner === 'buy'
                    ? ui.verdictBuyWins(outcome.data.holdingYears, formatMoney(outcome.data.savingsAmount))
                    : outcome.data.winner === 'rent'
                    ? ui.verdictRentWins(outcome.data.holdingYears, formatMoney(outcome.data.savingsAmount))
                    : ui.verdictTie(outcome.data.holdingYears)}
                </p>
                <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300">
                  {outcome.data.breakevenYearExtended === null
                    ? ui.breakevenNever(BREAKEVEN_SEARCH_HORIZON_YEARS)
                    : outcome.data.breakevenYearExtended === 1
                    ? ui.breakevenImmediate
                    : ui.breakevenAtYear(
                        outcome.data.breakevenYearExtended,
                        outcome.data.breakevenYearExtended - 1,
                        outcome.data.breakevenYearInHolding !== null,
                        outcome.data.holdingYears
                      )}
                </p>
              </div>
              <CopyButton text={summaryText} label={ui.copySummaryBtn} />
            </div>

            {/* 4 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400">{ui.kpiRentTotal}</div>
                <div className="mt-1 text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                  {formatMoney(outcome.data.rentTotalCost)} <span className="text-xs font-normal">{ui.yuanUnit}</span>
                </div>
                <div className="mt-1 text-xs text-gray-400 dark:text-gray-500">
                  {ui.wanUnit(formatWan(outcome.data.rentTotalCost))}
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400">{ui.kpiBuyTotal}</div>
                <div className="mt-1 text-xl font-bold font-mono text-orange-600 dark:text-orange-400">
                  {formatMoney(outcome.data.buyTotalCost)} <span className="text-xs font-normal">{ui.yuanUnit}</span>
                </div>
                <div className="mt-1 text-xs text-gray-400 dark:text-gray-500">
                  {ui.wanUnit(formatWan(outcome.data.buyTotalCost))}
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400">{ui.kpiDifference}</div>
                <div
                  className={`mt-1 text-xl font-bold font-mono ${
                    outcome.data.costDifference > 0
                      ? 'text-orange-600 dark:text-orange-400'
                      : outcome.data.costDifference < 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-gray-700 dark:text-gray-200'
                  }`}
                >
                  {outcome.data.costDifference >= 0 ? '+' : ''}
                  {formatMoney(outcome.data.costDifference)}{' '}
                  <span className="text-xs font-normal">{ui.yuanUnit}</span>
                </div>
                <div className="mt-1 text-xs text-gray-400 dark:text-gray-500">
                  {outcome.data.winner === 'buy'
                    ? ui.kpiBuyCheaperSub
                    : outcome.data.winner === 'rent'
                    ? ui.kpiRentCheaperSub
                    : ui.kpiTieSub}
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400">{ui.kpiBreakeven}</div>
                <div className="mt-1 text-xl font-bold font-mono text-blue-600 dark:text-blue-400">
                  {outcome.data.breakevenYearExtended !== null
                    ? ui.kpiBreakevenYearValue(outcome.data.breakevenYearExtended)
                    : ui.kpiBreakevenNoneValue}
                </div>
                <div className="mt-1 text-xs text-gray-400 dark:text-gray-500">
                  {outcome.data.breakevenYearExtended === null
                    ? ui.kpiBreakevenSubNone(BREAKEVEN_SEARCH_HORIZON_YEARS)
                    : outcome.data.breakevenYearInHolding !== null
                    ? ui.kpiBreakevenSubWithin
                    : ui.kpiBreakevenSubBeyond(outcome.data.holdingYears)}
                </div>
              </div>
            </div>

            {/* Side-by-Side Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Rent Breakdown */}
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5">
                <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100 mb-4">
                  <KeyRound className="w-4 h-4 text-emerald-500" />
                  <h3>{ui.rentBreakdownTitle}</h3>
                </div>
                <dl className="space-y-2.5 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-gray-600 dark:text-gray-400">{ui.rentItemCumulative}</dt>
                    <dd className="font-mono font-medium">
                      {formatMoney(outcome.data.cumulativeRent)} {ui.yuanUnit}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-gray-600 dark:text-gray-400">{ui.rentItemOneTime}</dt>
                    <dd className="font-mono font-medium">
                      {formatMoney(outcome.data.rentOneTimeCostYuan)} {ui.yuanUnit}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-gray-600 dark:text-gray-400">{ui.rentItemDepositOpp}</dt>
                    <dd className="font-mono font-medium">
                      {formatMoney(outcome.data.rentDepositOppCost)} {ui.yuanUnit}
                    </dd>
                  </div>
                  <div className="pt-2.5 border-t border-gray-200 dark:border-gray-800 flex justify-between gap-4 font-semibold">
                    <dt>{ui.kpiRentTotal}</dt>
                    <dd className="font-mono text-emerald-600 dark:text-emerald-400">
                      {formatMoney(outcome.data.rentTotalCost)} {ui.yuanUnit}
                    </dd>
                  </div>
                  <div className="pt-2 border-t border-dashed border-gray-200 dark:border-gray-800 flex justify-between gap-4 text-xs text-gray-500 dark:text-gray-400">
                    <dt>{ui.rentItemFinalMonthly}</dt>
                    <dd className="font-mono">
                      {formatMoney(outcome.data.finalYearMonthlyRent)} {ui.yuanUnit}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Buy Breakdown */}
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5">
                <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100 mb-4">
                  <Scale className="w-4 h-4 text-orange-500" />
                  <h3>{ui.buyBreakdownTitle}</h3>
                </div>
                <dl className="space-y-2.5 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-gray-600 dark:text-gray-400">{ui.buyItemOneTime}</dt>
                    <dd className="font-mono font-medium">
                      {formatMoney(outcome.data.buyingOneTimeCostYuan)} {ui.yuanUnit}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-gray-600 dark:text-gray-400">{ui.buyItemInterest}</dt>
                    <dd className="font-mono font-medium">
                      {formatMoney(outcome.data.cumulativeMortgageInterest)} {ui.yuanUnit}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-gray-600 dark:text-gray-400">{ui.buyItemHoldingCost}</dt>
                    <dd className="font-mono font-medium">
                      {formatMoney(outcome.data.cumulativeHoldingCost)} {ui.yuanUnit}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-gray-600 dark:text-gray-400">{ui.buyItemDownPaymentOpp}</dt>
                    <dd className="font-mono font-medium">
                      {formatMoney(outcome.data.downPaymentOppCost)} {ui.yuanUnit}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-gray-600 dark:text-gray-400">{ui.buyItemAppreciation}</dt>
                    <dd
                      className={`font-mono font-medium ${
                        outcome.data.homeAppreciationGain >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {outcome.data.homeAppreciationGain >= 0 ? '−' : '+'}
                      {formatMoney(Math.abs(outcome.data.homeAppreciationGain))} {ui.yuanUnit}
                    </dd>
                  </div>
                  <div className="pt-2.5 border-t border-gray-200 dark:border-gray-800 flex justify-between gap-4 font-semibold">
                    <dt>{ui.kpiBuyTotal}</dt>
                    <dd className="font-mono text-orange-600 dark:text-orange-400">
                      {formatMoney(outcome.data.buyTotalCost)} {ui.yuanUnit}
                    </dd>
                  </div>
                  <div className="pt-2 border-t border-dashed border-gray-200 dark:border-gray-800 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
                    <div className="flex justify-between">
                      <span>{ui.buyItemMetaDownPayment}</span>
                      <span className="font-mono">{formatWan(outcome.data.downPaymentYuan)}万</span>
                    </div>
                    <div className="flex justify-between">
                      <span>{ui.buyItemMetaLoan}</span>
                      <span className="font-mono">{formatWan(outcome.data.loanPrincipalYuan)}万</span>
                    </div>
                    <div className="flex justify-between">
                      <span>{ui.buyItemMetaMonthly}</span>
                      <span className="font-mono">{formatMoney(outcome.data.monthlyMortgagePayment)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>{ui.buyItemMetaRemaining}</span>
                      <span className="font-mono">{formatWan(outcome.data.remainingPrincipal)}万</span>
                    </div>
                    <div className="flex justify-between col-span-2">
                      <span>{ui.buyItemMetaHomeValue}</span>
                      <span className="font-mono">{formatWan(outcome.data.estimatedHomeValue)}万</span>
                    </div>
                  </div>
                </dl>
              </div>
            </div>

            {/* Line Chart */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                    <LineChart className="w-4 h-4 text-orange-500" />
                    <h3>{ui.chartTitle}</h3>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{ui.chartSubtitle}</p>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-emerald-500 inline-block rounded" />
                    <span className="text-gray-600 dark:text-gray-300">{ui.chartLegendRent}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-orange-500 inline-block rounded" />
                    <span className="text-gray-600 dark:text-gray-300">{ui.chartLegendBuy}</span>
                  </span>
                  {outcome.data.breakevenYearInHolding !== null && (
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-0.5 border-t-2 border-dashed border-blue-500 inline-block" />
                      <span className="text-blue-600 dark:text-blue-400">
                        {ui.chartLegendBreakeven(outcome.data.breakevenYearInHolding)}
                      </span>
                    </span>
                  )}
                </div>
              </div>

              <RentVsBuySvgChart
                series={outcome.data.yearlySeries}
                breakevenYear={outcome.data.breakevenYearInHolding}
                yAxisLabel={ui.chartYAxisLabel}
                yearTick={ui.chartYearTick}
              />
            </div>

            {/* Year-by-Year Table */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between gap-2">
                <h3 className="font-semibold text-sm sm:text-base text-gray-900 dark:text-gray-100">
                  {ui.tableTitle}
                </h3>
                {outcome.data.yearlySeries.length > 12 && (
                  <button
                    type="button"
                    onClick={() => setShowAllRows(v => !v)}
                    className="text-xs font-medium text-orange-600 dark:text-orange-400 hover:underline"
                  >
                    {showAllRows ? ui.tableCollapse : ui.tableShowAll}
                  </button>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-800/60 text-gray-500 dark:text-gray-400">
                    <tr>
                      <th className="px-4 py-2.5 text-left font-medium">{ui.colYear}</th>
                      <th className="px-4 py-2.5 text-right font-medium">{ui.colMonthlyRent}</th>
                      <th className="px-4 py-2.5 text-right font-medium">{ui.colRentTotal}</th>
                      <th className="px-4 py-2.5 text-right font-medium">{ui.colBuyTotal}</th>
                      <th className="px-4 py-2.5 text-right font-medium">{ui.colDiff}</th>
                      <th className="px-4 py-2.5 text-right font-medium">{ui.colHomeValue}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80 font-mono">
                    {displayedRows.map(row => (
                      <tr
                        key={row.year}
                        className={`hover:bg-gray-50/70 dark:hover:bg-gray-800/40 ${
                          row.year === outcome.data.breakevenYearInHolding
                            ? 'bg-blue-50/50 dark:bg-blue-950/20'
                            : ''
                        }`}
                      >
                        <td className="px-4 py-2 font-sans text-gray-700 dark:text-gray-300">
                          {ui.chartYearTick(row.year)}
                        </td>
                        <td className="px-4 py-2 text-right text-gray-600 dark:text-gray-300">
                          {formatMoney(row.annualRentMonthlyAvg)}
                        </td>
                        <td className="px-4 py-2 text-right text-emerald-600 dark:text-emerald-400">
                          {formatMoney(row.rentTotalCost)}
                        </td>
                        <td className="px-4 py-2 text-right text-orange-600 dark:text-orange-400">
                          {formatMoney(row.buyTotalCost)}
                        </td>
                        <td
                          className={`px-4 py-2 text-right ${
                            row.costDifference >= 0
                              ? 'text-orange-600 dark:text-orange-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {row.costDifference >= 0 ? '+' : ''}
                          {formatMoney(row.costDifference)}
                        </td>
                        <td className="px-4 py-2 text-right text-gray-600 dark:text-gray-300">
                          {formatWan(row.estimatedHomeValue)}万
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
        <div className="rounded-xl border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/60 dark:bg-amber-950/20 p-4 text-xs sm:text-sm text-amber-800 dark:text-amber-200 flex items-start gap-2.5">
          <Info className="w-4 h-4 mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <span className="font-semibold">{ui.disclaimerTitle}: </span>
            <span>{ui.disclaimerBody}</span>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}

function RentVsBuySvgChart({
  series,
  breakevenYear,
  yAxisLabel,
  yearTick,
}: {
  series: YearlyRentVsBuyPoint[]
  breakevenYear: number | null
  yAxisLabel: string
  yearTick: (y: number) => string
}) {
  const width = 680
  const height = 260
  const padLeft = 64
  const padRight = 24
  const padTop = 20
  const padBottom = 34
  const innerW = width - padLeft - padRight
  const innerH = height - padTop - padBottom

  const allValuesWan = series.flatMap(s => [
    s.rentTotalCost / 10_000,
    s.buyTotalCost / 10_000,
  ])
  const rawMax = Math.max(...allValuesWan, 1)
  const rawMin = Math.min(...allValuesWan, 0)
  const yMin = rawMin < 0 ? Math.floor(rawMin / 5) * 5 : 0
  const yMax = Math.ceil((rawMax * 1.08) / 5) * 5
  const span = Math.max(1, yMax - yMin)

  const count = series.length
  const toY = (valWan: number) => padTop + ((yMax - valWan) / span) * innerH
  const toX = (idx: number) =>
    count <= 1 ? padLeft + innerW / 2 : padLeft + (idx / (count - 1)) * innerW

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map(ratio =>
    Math.round((yMin + ratio * span) * 10) / 10
  )

  const rentPoints = series
    .map((s, idx) => `${toX(idx).toFixed(1)},${toY(s.rentTotalCost / 10_000).toFixed(1)}`)
    .join(' ')
  const buyPoints = series
    .map((s, idx) => `${toX(idx).toFixed(1)},${toY(s.buyTotalCost / 10_000).toFixed(1)}`)
    .join(' ')

  const xTickIndices = useMemo(() => {
    if (count <= 6) return series.map((_, idx) => idx)
    const step = Math.ceil((count - 1) / 5)
    const indices: number[] = []
    for (let i = 0; i < count; i += step) {
      indices.push(i)
    }
    if (indices[indices.length - 1] !== count - 1) {
      indices.push(count - 1)
    }
    return indices
  }, [count, series])

  const breakevenIdx =
    breakevenYear !== null ? series.findIndex(s => s.year === breakevenYear) : -1

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[340px] h-auto select-none"
        role="img"
        aria-label={yAxisLabel}
      >
        {/* Grid lines & Y labels */}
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

        {/* Zero line when negative net cost exists */}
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

        {/* Breakeven vertical guide */}
        {breakevenIdx >= 0 && (
          <line
            x1={toX(breakevenIdx)}
            y1={padTop}
            x2={toX(breakevenIdx)}
            y2={padTop + innerH}
            stroke="#3b82f6"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
        )}

        {/* X axis ticks */}
        {xTickIndices.map(idx => (
          <text
            key={idx}
            x={toX(idx)}
            y={height - 10}
            textAnchor="middle"
            className="fill-gray-400 dark:fill-gray-500 text-[10px] font-mono"
          >
            {yearTick(series[idx].year)}
          </text>
        ))}

        {/* Lines */}
        <polyline
          fill="none"
          stroke="#10b981"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={rentPoints}
        />
        <polyline
          fill="none"
          stroke="#f97316"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={buyPoints}
        />

        {/* Points */}
        {series.map((s, idx) => (
          <g key={s.year}>
            <circle
              cx={toX(idx)}
              cy={toY(s.rentTotalCost / 10_000)}
              r={count > 20 ? 2.2 : 3.2}
              fill="#10b981"
            />
            <circle
              cx={toX(idx)}
              cy={toY(s.buyTotalCost / 10_000)}
              r={count > 20 ? 2.2 : 3.2}
              fill="#f97316"
            />
          </g>
        ))}
      </svg>
    </div>
  )
}
