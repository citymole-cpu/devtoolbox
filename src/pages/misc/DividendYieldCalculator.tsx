import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  DEPOSIT_BENCHMARK_PERCENT,
  DIVIDEND_SCENARIO_PRESETS,
  HIGH_DIVIDEND_BENCHMARK_PERCENT,
  MAX_DIVIDEND_PER_SHARE,
  MAX_GROWTH_PERCENT,
  MAX_HOLDING_YEARS,
  MAX_SHARES,
  MAX_SHARE_PRICE,
  MIN_GROWTH_PERCENT,
  MIN_HOLDING_YEARS,
  TEN_YEAR_HORIZON,
  WEALTH_BENCHMARK_PERCENT,
  parseAndCalculateDividendYield,
  type DividendScenarioPreset,
  type DividendTaxInputMode,
  type DividendYieldErrorCode,
  type HoldingPeriodTier,
  type YearlyDividendProjection,
} from '../../lib/dividendYieldCalculator'
import {
  AlertCircle,
  AlertTriangle,
  BarChart3,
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

const DEFAULT_PRESET = DIVIDEND_SCENARIO_PRESETS[0]

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatCompactMoney(value: number): string {
  return Math.round(value).toLocaleString('en-US')
}

function formatPerShare(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  })
}

function formatShares(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 0,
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
  positionSectionTitle: string
  sharesLabel: string
  sharesHint: string
  buyPriceLabel: string
  currentPriceLabel: string
  zeroSharesNotice: string
  positionPreview: (cost: string, value: string, pnl: string, pnlPct: string) => string
  dividendSectionTitle: string
  annualDividendLabel: string
  taxModeLabel: string
  taxModePreTax: string
  taxModeAfterTax: string
  holdingTierLabel: string
  tierLabels: Record<HoldingPeriodTier, string>
  tierShortLabels: Record<HoldingPeriodTier, string>
  tierHint: string
  growthSectionTitle: string
  dividendGrowthLabel: string
  priceGrowthLabel: string
  holdingYearsLabel: string
  growthHint: string
  sharesUnit: string
  yuanUnit: string
  perShareUnit: string
  yearsUnit: string
  kpiCurrentYield: string
  kpiCurrentYieldSub: (preTaxYield: string, afterTaxDiv: string) => string
  kpiYieldOnCost: string
  kpiYieldOnCostSub: (preTaxYoc: string, buyPrice: string) => string
  kpiAnnualDividend: string
  kpiAnnualDividendSub: (preTaxTotal: string, taxTotal: string) => string
  kpiDripReturn: (years: number) => string
  kpiDripReturnSub: (cagr: string, endValue: string) => string
  kpiDripShares: (years: number) => string
  kpiDripSharesSub: (addedShares: string, extraGain: string) => string
  kpiTenYearRef: string
  kpiTenYearRefSub: (cumDiv: string, pct: string) => string
  conclusionTitle: string
  benchmarkHighDividend: (yieldPct: string) => string
  benchmarkBeatsWealth: (yieldPct: string) => string
  benchmarkBeatsDeposit: (yieldPct: string) => string
  benchmarkBelowDeposit: (yieldPct: string) => string
  benchmarkZeroDividend: string
  dripEffectTip: (
    years: number,
    startShares: string,
    endShares: string,
    addedPct: string,
    extraGain: string,
    cashCagr: string,
    dripCagr: string
  ) => string
  taxSavingTip: (rate: number, annualTax: string) => string
  riskReminderTip: string
  disclaimer: string
  taxTierTitle: string
  taxTierSubtitle: string
  colTier: string
  colTaxRate: string
  colAfterTaxPerShare: string
  colAfterTaxYield: string
  colAfterTaxYoc: string
  colAnnualAfterTax: string
  colAnnualTax: string
  colHorizonDripValue: (years: number) => string
  currentBadge: string
  breakdownTitle: string
  itemInitialCost: string
  itemCurrentValue: string
  itemUnrealizedGain: string
  itemPreTaxPerShare: string
  itemAfterTaxPerShare: string
  itemAnnualPreTax: string
  itemAnnualTax: string
  itemAnnualAfterTax: string
  itemDripEndShares: (years: number) => string
  itemDripCumDiv: (years: number) => string
  itemDripEndValue: (years: number) => string
  itemCashTotalValue: (years: number) => string
  itemDripExtraGain: (years: number) => string
  chartTitle: (years: number) => string
  chartLegendDripValue: string
  chartLegendCashTotal: string
  chartLegendDripDiv: string
  chartUnitWan: string
  chartUnitYuan: string
  yearTick: (y: number) => string
  growthCompTitle: string
  growthCompSubtitle: (years: number, priceGrowth: string) => string
  colDivGrowth: string
  colFinalAfterTaxDiv: string
  colCumDripDiv: string
  colEndDripValue: string
  colDripTotalReturn: string
  colDripCagr: string
  colDripExtraBonus: string
  yearlyTableTitle: (years: number) => string
  colYear: string
  colSharePrice: string
  colYearAfterTaxDiv: string
  colDripBoughtShares: string
  colDripTotalShares: string
  colCumDripDivShort: string
  colDripMarketVal: string
  colCashTotalVal: string
  colDripReturnPct: string
  horizonHighlightBadge: string
  errorTitle: string
  errors: Record<DividendYieldErrorCode, string>
  reportTitle: string
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    presetsTitle: '常用场景预设',
    presetLabels: {
      'high-dividend-bluechip': '高股息蓝筹（超1年免税）',
      'short-term-20pct-tax': '短线持股（20% 红利税）',
      'flat-price-drip-growth': '股价不变 · 分红增6%复投',
      'mid-term-10pct-tax': '中期持股（10% 红利税）',
    },
    resetBtn: '重置示例',
    clearBtn: '清空',
    copyReport: '复制测算摘要',
    positionSectionTitle: '持股与成本信息',
    sharesLabel: '持股数量',
    sharesHint: '支持输入 0 股（仅测算每股股息率）或正整数/小数股数',
    buyPriceLabel: '买入均价',
    currentPriceLabel: '当前股价',
    zeroSharesNotice: '当前持股数量为 0：仅展示每股股息率与税率分档参考，持仓金额与复利金额为 0。',
    positionPreview: (cost, value, pnl, pnlPct) =>
      `持仓成本 ${cost} 元 · 当前市值 ${value} 元 · 浮动盈亏 ${pnl} 元 (${pnlPct})`,
    dividendSectionTitle: '分红与 A 股红利税',
    annualDividendLabel: '每股年分红',
    taxModeLabel: '分红输入口径',
    taxModePreTax: '税前分红',
    taxModeAfterTax: '税后分红',
    holdingTierLabel: '持股期限（A 股红利税分档）',
    tierLabels: {
      under_1m: '不足 1 个月 (20%)',
      '1m_to_1y': '1 个月至 1 年 (10%)',
      over_1y: '超过 1 年 (免税 0%)',
    },
    tierShortLabels: {
      under_1m: '不足 1 个月',
      '1m_to_1y': '1 个月至 1 年',
      over_1y: '超过 1 年',
    },
    tierHint: '按现行 A 股个人股息红利差别化个税政策：≤1个月 20%、1个月–1年 10%、>1年免征',
    growthSectionTitle: '长期复利与持有假设',
    dividendGrowthLabel: '分红年增长率 (%)',
    priceGrowthLabel: '预期股价年涨幅 (%)',
    holdingYearsLabel: '持有年限',
    growthHint: `增长率支持 ${MIN_GROWTH_PERCENT}% 至 +${MAX_GROWTH_PERCENT}%；持有年限 ${MIN_HOLDING_YEARS}–${MAX_HOLDING_YEARS} 年`,
    sharesUnit: '股',
    yuanUnit: '元',
    perShareUnit: '元/股',
    yearsUnit: '年',
    kpiCurrentYield: '当前股息率（税后）',
    kpiCurrentYieldSub: (preTaxYield, afterTaxDiv) =>
      `税前 ${preTaxYield} · 税后每股 ${afterTaxDiv} 元`,
    kpiYieldOnCost: '成本股息率（税后）',
    kpiYieldOnCostSub: (preTaxYoc, buyPrice) =>
      `税前 ${preTaxYoc} · 买入均价 ${buyPrice} 元`,
    kpiAnnualDividend: '年分红总收入（税后）',
    kpiAnnualDividendSub: (preTaxTotal, taxTotal) =>
      `税前 ${preTaxTotal} 元 · 扣税 ${taxTotal} 元`,
    kpiDripReturn: years => `${years} 年分红再投资总回报`,
    kpiDripReturnSub: (cagr, endValue) => `年化 ${cagr} · 期末市值 ${endValue} 元`,
    kpiDripShares: years => `${years} 年复投后总股数`,
    kpiDripSharesSub: (addedShares, extraGain) =>
      `复投新增 ${addedShares} 股 · 较不复投多赚 ${extraGain} 元`,
    kpiTenYearRef: '10 年复投期末市值参考',
    kpiTenYearRefSub: (cumDiv, pct) => `10 年累计税后分红 ${cumDiv} 元 · 总回报 ${pct}`,
    conclusionTitle: '股息评估、复利效应与风险提醒',
    benchmarkHighDividend: yieldPct =>
      `当前税后股息率 ${yieldPct}，处于高股息区间（≥ ${HIGH_DIVIDEND_BENCHMARK_PERCENT}%），显著跑赢银行定存（${DEPOSIT_BENCHMARK_PERCENT}%）与稳健理财参考线（${WEALTH_BENCHMARK_PERCENT}%），现金分红安全垫较厚；同时需留意高股息是否因股价大跌或一次性分红所致（警惕“高股息陷阱”）。`,
    benchmarkBeatsWealth: yieldPct =>
      `当前税后股息率 ${yieldPct}，高于银行定存（${DEPOSIT_BENCHMARK_PERCENT}%）及常见稳健理财参考收益（${WEALTH_BENCHMARK_PERCENT}%），具备较好的防御属性与长期现金流配置价值。`,
    benchmarkBeatsDeposit: yieldPct =>
      `当前税后股息率 ${yieldPct}，高于银行定期存款参考线（${DEPOSIT_BENCHMARK_PERCENT}%），但低于常见稳健理财（${WEALTH_BENCHMARK_PERCENT}%），整体回报仍需关注分红成长性或股价表现。`,
    benchmarkBelowDeposit: yieldPct =>
      `当前税后股息率 ${yieldPct}，低于银行定期存款参考利率（${DEPOSIT_BENCHMARK_PERCENT}%），偏重资本利得或成长属性，单纯依赖股息的现金回报较低。`,
    benchmarkZeroDividend: '当前每股年分红为 0，税后股息率为 0.00%，收益完全依赖股价涨跌。',
    dripEffectTip: (years, startShares, endShares, addedPct, extraGain, cashCagr, dripCagr) =>
      `股息再投资复利效应：若持续将税后分红买入同一标的，${years} 年后持股将从 ${startShares} 股增至 ${endShares} 股（+${addedPct}），比单纯拿现金分红多获得约 ${extraGain} 元复利收益，年化回报由 ${cashCagr} 提升至 ${dripCagr}。`,
    taxSavingTip: (rate, annualTax) =>
      `红利税提示：当前按持股期限适用 ${rate}% 红利税，每年扣税约 ${annualTax} 元；若持股超过 1 年免征红利税，每年可多留存 ${annualTax} 元参与复利滚存。`,
    riskReminderTip:
      '风险提醒：公司分红金额并非固定承诺，若盈利下滑或资本开支增加可能下调甚至暂停分红；此外若除息后出现“贴权”（股价跌幅大于分红），仍可能产生账面亏损；A 股红利税按单笔买入持有时长在卖出时补扣。',
    disclaimer:
      '免责声明：本测算基于固定增长率假设及按收盘价零股复投理想模型，未计入交易佣金、印花税及极端行情波动，结果仅供参考，不构成任何投资建议。',
    taxTierTitle: 'A 股持股期限红利税分档对比',
    taxTierSubtitle: '对比同一税前分红在不同持股期限（20% / 10% / 0% 税率）下的税后股息与复利差异',
    colTier: '持股期限',
    colTaxRate: '红利税率',
    colAfterTaxPerShare: '税后每股分红',
    colAfterTaxYield: '税后当前股息率',
    colAfterTaxYoc: '税后成本股息率',
    colAnnualAfterTax: '年税后分红',
    colAnnualTax: '年扣税额',
    colHorizonDripValue: years => `${years}年复投市值`,
    currentBadge: '当前',
    breakdownTitle: '当前持仓与复利汇总明细',
    itemInitialCost: '买入总成本',
    itemCurrentValue: '当前持仓市值',
    itemUnrealizedGain: '当前浮动盈亏',
    itemPreTaxPerShare: '税前每股年分红',
    itemAfterTaxPerShare: '税后每股年分红',
    itemAnnualPreTax: '年税前分红总额',
    itemAnnualTax: '年预估红利税',
    itemAnnualAfterTax: '年税后分红总额',
    itemDripEndShares: years => `第 ${years} 年末复投持股数`,
    itemDripCumDiv: years => `${years} 年累计再投资分红`,
    itemDripEndValue: years => `${years} 年末复投持仓市值`,
    itemCashTotalValue: years => `${years} 年末不复投总资产（市值+现金分红）`,
    itemDripExtraGain: years => `${years} 年分红再投资超额复利`,
    chartTitle: years => `1–${years} 年分红累计与持仓市值变化趋势`,
    chartLegendDripValue: '复投持仓市值',
    chartLegendCashTotal: '不复投总资产（含累计现金分红）',
    chartLegendDripDiv: '累计税后分红（复投）',
    chartUnitWan: '万元',
    chartUnitYuan: '元',
    yearTick: y => `第${y}年`,
    growthCompTitle: '不同分红增长率下的回报对比',
    growthCompSubtitle: (years, priceGrowth) =>
      `保持当前股价、分红基数与持股期限税率不变（股价年涨幅 ${priceGrowth}），对比持有 ${years} 年的分红成长复利效果`,
    colDivGrowth: '分红年增长率',
    colFinalAfterTaxDiv: '期末税后每股分红',
    colCumDripDiv: '累计再投资分红',
    colEndDripValue: '期末复投市值',
    colDripTotalReturn: '复投总回报率',
    colDripCagr: '复投年化 (CAGR)',
    colDripExtraBonus: '复投超额收益',
    yearlyTableTitle: years => `第 1–${years} 年分红累计与持仓市值逐年明细`,
    colYear: '年份',
    colSharePrice: '预估股价',
    colYearAfterTaxDiv: '税后每股分红',
    colDripBoughtShares: '当年复投股数',
    colDripTotalShares: '期末总股数',
    colCumDripDivShort: '累计再投资分红',
    colDripMarketVal: '复投持仓市值',
    colCashTotalVal: '不复投总资产',
    colDripReturnPct: '复投总回报率',
    horizonHighlightBadge: '目标期',
    errorTitle: '输入参数有误，请检查后重试',
    errors: {
      invalid_shares: '请输入有效的持股数量。',
      shares_negative: '持股数量不能为负数。',
      shares_out_of_range: `持股数量不能超过 ${MAX_SHARES.toLocaleString('en-US')} 股。`,
      invalid_buy_price: '请输入有效的买入均价。',
      buy_price_zero_or_negative: '买入均价必须大于 0。',
      buy_price_out_of_range: `买入均价不能超过 ${MAX_SHARE_PRICE.toLocaleString('en-US')} 元。`,
      invalid_current_price: '请输入有效的当前股价。',
      current_price_zero_or_negative: '当前股价必须大于 0。',
      current_price_out_of_range: `当前股价不能超过 ${MAX_SHARE_PRICE.toLocaleString('en-US')} 元。`,
      invalid_annual_dividend: '请输入有效的每股年分红。',
      annual_dividend_negative: '每股年分红不能为负数。',
      annual_dividend_out_of_range: `每股年分红不能超过 ${MAX_DIVIDEND_PER_SHARE.toLocaleString('en-US')} 元。`,
      invalid_dividend_growth: '请输入有效的分红年增长率。',
      dividend_growth_out_of_range: `分红年增长率需在 ${MIN_GROWTH_PERCENT}% 至 ${MAX_GROWTH_PERCENT}% 之间。`,
      invalid_price_growth: '请输入有效的预期股价年涨幅。',
      price_growth_out_of_range: `预期股价年涨幅需在 ${MIN_GROWTH_PERCENT}% 至 ${MAX_GROWTH_PERCENT}% 之间。`,
      invalid_holding_years: '请输入有效的持有年限。',
      holding_years_not_integer: '持有年限必须为整数。',
      holding_years_out_of_range: `持有年限需在 ${MIN_HOLDING_YEARS}–${MAX_HOLDING_YEARS} 年之间。`,
    },
    reportTitle: '股票分红收益率测算报告',
  },
  'en-US': {
    presetsTitle: 'Scenario Presets',
    presetLabels: {
      'high-dividend-bluechip': 'High-Yield Blue Chip (Tax-Free >1Y)',
      'short-term-20pct-tax': 'Short-Term (<1M, 20% Tax)',
      'flat-price-drip-growth': 'Flat Price + 6% Div Growth DRIP',
      'mid-term-10pct-tax': 'Mid-Term (1M–1Y, 10% Tax)',
    },
    resetBtn: 'Reset',
    clearBtn: 'Clear',
    copyReport: 'Copy Summary',
    positionSectionTitle: 'Position & Cost Basis',
    sharesLabel: 'Shares Held',
    sharesHint: 'Supports 0 shares (to evaluate per-share dividend yields only)',
    buyPriceLabel: 'Average Buy Price',
    currentPriceLabel: 'Current Share Price',
    zeroSharesNotice:
      'Shares held is 0: per-share dividend yields and tax-tier rates are shown, while position totals and compound gains are 0.',
    positionPreview: (cost, value, pnl, pnlPct) =>
      `Cost Basis ${cost} · Market Value ${value} · Unrealized P&L ${pnl} (${pnlPct})`,
    dividendSectionTitle: 'Dividend & Tax Tier',
    annualDividendLabel: 'Annual Dividend / Share',
    taxModeLabel: 'Dividend Input Basis',
    taxModePreTax: 'Pre-Tax',
    taxModeAfterTax: 'After-Tax',
    holdingTierLabel: 'Holding Period (A-Share Dividend Tax)',
    tierLabels: {
      under_1m: 'Under 1 Month (20%)',
      '1m_to_1y': '1 Month – 1 Year (10%)',
      over_1y: 'Over 1 Year (0% Tax-Free)',
    },
    tierShortLabels: {
      under_1m: '< 1 Month',
      '1m_to_1y': '1M – 1Y',
      over_1y: '> 1 Year',
    },
    tierHint:
      'Differential A-share individual dividend tax: <1 mo 20%, 1 mo–1 yr 10%, >1 yr exempt (0%)',
    growthSectionTitle: 'Compounding & Horizon',
    dividendGrowthLabel: 'Annual Dividend Growth (%)',
    priceGrowthLabel: 'Annual Share Price Growth (%)',
    holdingYearsLabel: 'Holding Period',
    growthHint: `Growth rates accept ${MIN_GROWTH_PERCENT}% to +${MAX_GROWTH_PERCENT}%; horizon ${MIN_HOLDING_YEARS}–${MAX_HOLDING_YEARS} yrs`,
    sharesUnit: 'shares',
    yuanUnit: 'CNY',
    perShareUnit: '/ share',
    yearsUnit: 'yrs',
    kpiCurrentYield: 'Current Yield (After-Tax)',
    kpiCurrentYieldSub: (preTaxYield, afterTaxDiv) =>
      `Pre-tax ${preTaxYield} · After-tax ${afterTaxDiv}/sh`,
    kpiYieldOnCost: 'Yield on Cost (After-Tax)',
    kpiYieldOnCostSub: (preTaxYoc, buyPrice) =>
      `Pre-tax ${preTaxYoc} · Avg cost ${buyPrice}`,
    kpiAnnualDividend: 'Annual Dividend Income (After-Tax)',
    kpiAnnualDividendSub: (preTaxTotal, taxTotal) =>
      `Pre-tax ${preTaxTotal} · Tax ${taxTotal}`,
    kpiDripReturn: years => `${years}Y DRIP Total Return`,
    kpiDripReturnSub: (cagr, endValue) => `CAGR ${cagr} · Ending value ${endValue}`,
    kpiDripShares: years => `${years}Y Ending DRIP Shares`,
    kpiDripSharesSub: (addedShares, extraGain) =>
      `+${addedShares} reinvested · +${extraGain} vs cash`,
    kpiTenYearRef: '10Y DRIP Ending Value Ref.',
    kpiTenYearRefSub: (cumDiv, pct) => `10Y cum. after-tax div ${cumDiv} · Return ${pct}`,
    conclusionTitle: 'Yield Analysis, Compounding & Risk Notes',
    benchmarkHighDividend: yieldPct =>
      `After-tax yield (${yieldPct}) sits in high-dividend territory (≥ ${HIGH_DIVIDEND_BENCHMARK_PERCENT}%), clearly beating time deposits (${DEPOSIT_BENCHMARK_PERCENT}%) and low-risk wealth benchmarks (${WEALTH_BENCHMARK_PERCENT}%). Watch out for dividend traps caused by falling earnings or sharp price drops.`,
    benchmarkBeatsWealth: yieldPct =>
      `After-tax yield (${yieldPct}) exceeds both bank time deposits (${DEPOSIT_BENCHMARK_PERCENT}%) and typical low-risk wealth benchmarks (${WEALTH_BENCHMARK_PERCENT}%), providing solid income support.`,
    benchmarkBeatsDeposit: yieldPct =>
      `After-tax yield (${yieldPct}) beats bank time deposits (${DEPOSIT_BENCHMARK_PERCENT}%) but trails conservative wealth benchmarks (${WEALTH_BENCHMARK_PERCENT}%). Overall return depends on dividend or price growth.`,
    benchmarkBelowDeposit: yieldPct =>
      `After-tax yield (${yieldPct}) is below standard time deposits (${DEPOSIT_BENCHMARK_PERCENT}%). Total return relies primarily on capital appreciation rather than cash yield.`,
    benchmarkZeroDividend:
      'Annual dividend per share is 0, so dividend yield is 0.00% and return depends entirely on price movement.',
    dripEffectTip: (years, startShares, endShares, addedPct, extraGain, cashCagr, dripCagr) =>
      `DRIP Compounding: Reinvesting after-tax dividends over ${years} years grows shares from ${startShares} to ${endShares} (+${addedPct}), adding ${extraGain} over taking cash dividends and lifting CAGR from ${cashCagr} to ${dripCagr}.`,
    taxSavingTip: (rate, annualTax) =>
      `Tax Optimization: Your selected tier deducts ${rate}% (${annualTax}/yr). Holding A-shares over 1 year qualifies for 0% dividend tax, retaining ${annualTax} more each year to compound.`,
    riskReminderTip:
      'Risk Reminder: Dividends are never guaranteed—firms may cut or suspend payouts if profits fall. Share price declines (including unrecovered ex-dividend drops) can outweigh dividend income. A-share dividend tax is settled upon sale per lot holding period.',
    disclaimer:
      'Disclaimer: Calculations assume constant annual growth and frictionless fractional-share reinvestment without brokerage fees or stamp duty. For reference only, not investment advice.',
    taxTierTitle: 'A-Share Holding Period Tax Tier Comparison',
    taxTierSubtitle:
      'Compare after-tax yield, annual cash dividend, and ending DRIP value across 20% / 10% / 0% tiers',
    colTier: 'Holding Tier',
    colTaxRate: 'Tax Rate',
    colAfterTaxPerShare: 'After-Tax Div/Sh',
    colAfterTaxYield: 'After-Tax Yield',
    colAfterTaxYoc: 'After-Tax YoC',
    colAnnualAfterTax: 'Annual After-Tax',
    colAnnualTax: 'Annual Tax',
    colHorizonDripValue: years => `${years}Y DRIP Value`,
    currentBadge: 'Current',
    breakdownTitle: 'Position & Compounding Breakdown',
    itemInitialCost: 'Initial Cost Basis',
    itemCurrentValue: 'Current Market Value',
    itemUnrealizedGain: 'Unrealized Gain / Loss',
    itemPreTaxPerShare: 'Pre-Tax Dividend / Share',
    itemAfterTaxPerShare: 'After-Tax Dividend / Share',
    itemAnnualPreTax: 'Annual Pre-Tax Dividend',
    itemAnnualTax: 'Estimated Annual Tax',
    itemAnnualAfterTax: 'Annual After-Tax Dividend',
    itemDripEndShares: years => `Year-${years} DRIP Shares`,
    itemDripCumDiv: years => `${years}Y Cum. Reinvested Div`,
    itemDripEndValue: years => `Year-${years} DRIP Market Value`,
    itemCashTotalValue: years => `Year-${years} Cash-Div Total Value`,
    itemDripExtraGain: years => `${years}Y DRIP Bonus vs Cash`,
    chartTitle: years => `Year 1–${years} Cumulative Dividends & Portfolio Value`,
    chartLegendDripValue: 'DRIP Portfolio Value',
    chartLegendCashTotal: 'No-DRIP Value + Cash Div',
    chartLegendDripDiv: 'Cum. After-Tax Div (DRIP)',
    chartUnitWan: '10k CNY',
    chartUnitYuan: 'CNY',
    yearTick: y => `Y${y}`,
    growthCompTitle: 'Return Comparison Across Dividend Growth Rates',
    growthCompSubtitle: (years, priceGrowth) =>
      `Holding current price, base dividend, and tax tier fixed (price growth ${priceGrowth}) over ${years} years`,
    colDivGrowth: 'Div Growth Rate',
    colFinalAfterTaxDiv: 'Final After-Tax Div/Sh',
    colCumDripDiv: 'Cum. DRIP Div',
    colEndDripValue: 'Ending DRIP Value',
    colDripTotalReturn: 'DRIP Total Return',
    colDripCagr: 'DRIP CAGR',
    colDripExtraBonus: 'DRIP Bonus',
    yearlyTableTitle: years => `Year 1–${years} Dividend & Portfolio Schedule`,
    colYear: 'Year',
    colSharePrice: 'Share Price',
    colYearAfterTaxDiv: 'After-Tax Div/Sh',
    colDripBoughtShares: 'Shares Added',
    colDripTotalShares: 'Ending Shares',
    colCumDripDivShort: 'Cum. DRIP Div',
    colDripMarketVal: 'DRIP Value',
    colCashTotalVal: 'No-DRIP Total',
    colDripReturnPct: 'DRIP Return %',
    horizonHighlightBadge: 'Horizon',
    errorTitle: 'Invalid input parameters',
    errors: {
      invalid_shares: 'Please enter a valid number of shares.',
      shares_negative: 'Shares held cannot be negative.',
      shares_out_of_range: `Shares cannot exceed ${MAX_SHARES.toLocaleString('en-US')}.`,
      invalid_buy_price: 'Please enter a valid average buy price.',
      buy_price_zero_or_negative: 'Buy price must be greater than 0.',
      buy_price_out_of_range: `Buy price cannot exceed ${MAX_SHARE_PRICE.toLocaleString('en-US')}.`,
      invalid_current_price: 'Please enter a valid current share price.',
      current_price_zero_or_negative: 'Current share price must be greater than 0.',
      current_price_out_of_range: `Current share price cannot exceed ${MAX_SHARE_PRICE.toLocaleString('en-US')}.`,
      invalid_annual_dividend: 'Please enter a valid annual dividend per share.',
      annual_dividend_negative: 'Annual dividend per share cannot be negative.',
      annual_dividend_out_of_range: `Annual dividend per share cannot exceed ${MAX_DIVIDEND_PER_SHARE.toLocaleString('en-US')}.`,
      invalid_dividend_growth: 'Please enter a valid dividend growth rate.',
      dividend_growth_out_of_range: `Dividend growth rate must be between ${MIN_GROWTH_PERCENT}% and ${MAX_GROWTH_PERCENT}%.`,
      invalid_price_growth: 'Please enter a valid annual share price growth rate.',
      price_growth_out_of_range: `Share price growth rate must be between ${MIN_GROWTH_PERCENT}% and ${MAX_GROWTH_PERCENT}%.`,
      invalid_holding_years: 'Please enter a valid holding period in years.',
      holding_years_not_integer: 'Holding years must be a whole integer.',
      holding_years_out_of_range: `Holding years must be between ${MIN_HOLDING_YEARS} and ${MAX_HOLDING_YEARS}.`,
    },
    reportTitle: 'Dividend Yield Calculation Report',
  },
  'ja-JP': {
    presetsTitle: 'シナリオプリセット',
    presetLabels: {
      'high-dividend-bluechip': '高配当優良株（1年超非課税）',
      'short-term-20pct-tax': '短期保有（20% 配当課税）',
      'flat-price-drip-growth': '株価横ばい・増配6%再投資',
      'mid-term-10pct-tax': '中期保有（10% 配当課税）',
    },
    resetBtn: 'リセット',
    clearBtn: 'クリア',
    copyReport: '試算結果をコピー',
    positionSectionTitle: '保有株数・取得単価',
    sharesLabel: '保有株数',
    sharesHint: '0株の入力も可（1株あたり配当利回りのみ算出）',
    buyPriceLabel: '平均取得単価',
    currentPriceLabel: '現在株価',
    zeroSharesNotice:
      '保有株数が 0 のため、1株あたりの配当利回り・税率比較のみ表示し、保有金額と複利額は 0 として試算します。',
    positionPreview: (cost, value, pnl, pnlPct) =>
      `取得総額 ${cost} ・ 時価評価額 ${value} ・ 評価損益 ${pnl} (${pnlPct})`,
    dividendSectionTitle: '配当金・保有期間別課税',
    annualDividendLabel: '1株あたり年間配当',
    taxModeLabel: '配当金の入力基準',
    taxModePreTax: '税引前',
    taxModeAfterTax: '税引後',
    holdingTierLabel: '保有期間（中国A株 配当税区分）',
    tierLabels: {
      under_1m: '1ヶ月未満 (20%)',
      '1m_to_1y': '1ヶ月〜1年 (10%)',
      over_1y: '1年超 (非課税 0%)',
    },
    tierShortLabels: {
      under_1m: '1ヶ月未満',
      '1m_to_1y': '1ヶ月〜1年',
      over_1y: '1年超',
    },
    tierHint: 'A株個人配当課税の参考区分：1ヶ月未満 20%、1ヶ月〜1年 10%、1年超 非課税(0%)',
    growthSectionTitle: '長期複利・成長仮定',
    dividendGrowthLabel: '年間増配率 (%)',
    priceGrowthLabel: '想定株価年間上昇率 (%)',
    holdingYearsLabel: '保有年数',
    growthHint: `成長率は ${MIN_GROWTH_PERCENT}%〜+${MAX_GROWTH_PERCENT}%、保有年数は ${MIN_HOLDING_YEARS}〜${MAX_HOLDING_YEARS} 年に対応`,
    sharesUnit: '株',
    yuanUnit: '元',
    perShareUnit: '/ 株',
    yearsUnit: '年',
    kpiCurrentYield: '現在配当利回り（税引後）',
    kpiCurrentYieldSub: (preTaxYield, afterTaxDiv) =>
      `税引前 ${preTaxYield} ・ 税引後 ${afterTaxDiv}/株`,
    kpiYieldOnCost: '取得利回り YoC（税引後）',
    kpiYieldOnCostSub: (preTaxYoc, buyPrice) =>
      `税引前 ${preTaxYoc} ・ 取得単価 ${buyPrice}`,
    kpiAnnualDividend: '年間配当収入（税引後）',
    kpiAnnualDividendSub: (preTaxTotal, taxTotal) =>
      `税引前 ${preTaxTotal} ・ 税額 ${taxTotal}`,
    kpiDripReturn: years => `${years}年 配当再投資総リターン`,
    kpiDripReturnSub: (cagr, endValue) => `年率 ${cagr} ・ 期末評価額 ${endValue}`,
    kpiDripShares: years => `${years}年後の再投資後株数`,
    kpiDripSharesSub: (addedShares, extraGain) =>
      `+${addedShares} 株増加 ・ 非再投資比 +${extraGain}`,
    kpiTenYearRef: '10年配当再投資 期末評価額',
    kpiTenYearRefSub: (cumDiv, pct) => `10年累計税引後配当 ${cumDiv} ・ 総リターン ${pct}`,
    conclusionTitle: '配当利回り評価・複利効果・リスク注意',
    benchmarkHighDividend: yieldPct =>
      `税引後配当利回り ${yieldPct} は高配当水準（${HIGH_DIVIDEND_BENCHMARK_PERCENT}%以上）にあり、定期預金目安（${DEPOSIT_BENCHMARK_PERCENT}%）や安定運用目安（${WEALTH_BENCHMARK_PERCENT}%）を大きく上回ります。業績悪化や株価急落に伴う減配リスク（「高配当の罠」）にもご注意ください。`,
    benchmarkBeatsWealth: yieldPct =>
      `税引後配当利回り ${yieldPct} は定期預金目安（${DEPOSIT_BENCHMARK_PERCENT}%）と安定運用目安（${WEALTH_BENCHMARK_PERCENT}%）を上回り、安定したインカム源として有効です。`,
    benchmarkBeatsDeposit: yieldPct =>
      `税引後配当利回り ${yieldPct} は定期預金目安（${DEPOSIT_BENCHMARK_PERCENT}%）を上回りますが、安定運用目安（${WEALTH_BENCHMARK_PERCENT}%）未満です。増配や値上がり益も合わせて評価してください。`,
    benchmarkBelowDeposit: yieldPct =>
      `税引後配当利回り ${yieldPct} は定期預金目安（${DEPOSIT_BENCHMARK_PERCENT}%）を下回っています。配当よりも株価成長を重視する銘柄特性です。`,
    benchmarkZeroDividend:
      '年間配当が 0 のため配当利回りは 0.00% です。リターンは株価変動のみに依存します。',
    dripEffectTip: (years, startShares, endShares, addedPct, extraGain, cashCagr, dripCagr) =>
      `配当再投資（DRIP）の複利効果：税引後配当を再投資し続けると ${years} 年後に株数は ${startShares} 株から ${endShares} 株（+${addedPct}）へ増え、現金受取のみより約 ${extraGain} 多く資産が増え、年率リターンは ${cashCagr} から ${dripCagr} へ向上します。`,
    taxSavingTip: (rate, annualTax) =>
      `配当課税の参考：現在の区分では税率 ${rate}%（年間約 ${annualTax}）が課されます。A株を 1 年超保有すると配当税が免除され、毎年 ${annualTax} をそのまま再投資に回せます。`,
    riskReminderTip:
      'リスク注意：配当は企業の業績や設備投資計画により減配・無配となる場合があります。また権利落ち後の株価回復遅れや下落により、配当以上の評価損が生じる可能性もあります。A株の配当課税は売却時に保有期間ごとに精算されます。',
    disclaimer:
      '免責事項：本試算は一定の成長率および手数料なしの端株再投資を仮定した理論値であり、売買手数料や相場急変は考慮していません。参考情報であり投資助言ではありません。',
    taxTierTitle: '保有期間別の配当税率比較（A株）',
    taxTierSubtitle: '同じ税引前配当に対して 20% / 10% / 0% 税率ごとの税引後利回りと複利評価額を比較',
    colTier: '保有期間',
    colTaxRate: '税率',
    colAfterTaxPerShare: '税引後配当/株',
    colAfterTaxYield: '税引後利回り',
    colAfterTaxYoc: '税引後YoC',
    colAnnualAfterTax: '年間税引後配当',
    colAnnualTax: '年間税額',
    colHorizonDripValue: years => `${years}年再投資評価額`,
    currentBadge: '現在',
    breakdownTitle: '保有状況・複利サマリー内訳',
    itemInitialCost: '取得コスト総額',
    itemCurrentValue: '現在時価評価額',
    itemUnrealizedGain: '評価損益',
    itemPreTaxPerShare: '税引前年間配当 / 株',
    itemAfterTaxPerShare: '税引後年間配当 / 株',
    itemAnnualPreTax: '年間税引前配当総額',
    itemAnnualTax: '年間推定配当税',
    itemAnnualAfterTax: '年間税引後配当総額',
    itemDripEndShares: years => `${years}年後の再投資保有株数`,
    itemDripCumDiv: years => `${years}年累計再投資配当`,
    itemDripEndValue: years => `${years}年後 再投資評価額`,
    itemCashTotalValue: years => `${years}年後 非再投資総資産（時価＋配当）`,
    itemDripExtraGain: years => `${years}年 配当再投資の複利上乗せ額`,
    chartTitle: years => `1〜${years}年目 累計配当・保有評価額の推移`,
    chartLegendDripValue: '再投資あり評価額',
    chartLegendCashTotal: '再投資なし総資産（配当込）',
    chartLegendDripDiv: '累計税引後配当（再投資）',
    chartUnitWan: '万元',
    chartUnitYuan: '元',
    yearTick: y => `${y}年目`,
    growthCompTitle: '増配率別の長期リターン比較',
    growthCompSubtitle: (years, priceGrowth) =>
      `現在株価・基準配当・税率区分を固定し（株価成長率 ${priceGrowth}）、${years} 年保有した場合の増配率比較`,
    colDivGrowth: '年間増配率',
    colFinalAfterTaxDiv: '最終年 税引後配当/株',
    colCumDripDiv: '累計再投資配当',
    colEndDripValue: '期末再投資評価額',
    colDripTotalReturn: '再投資総リターン',
    colDripCagr: '再投資年率 (CAGR)',
    colDripExtraBonus: '複利上乗せ額',
    yearlyTableTitle: years => `1〜${years}年目 年別配当累計・評価額推移表`,
    colYear: '年次',
    colSharePrice: '想定株価',
    colYearAfterTaxDiv: '税引後配当/株',
    colDripBoughtShares: '年間買増株数',
    colDripTotalShares: '期末総株数',
    colCumDripDivShort: '累計再投資配当',
    colDripMarketVal: '再投資評価額',
    colCashTotalVal: '非再投資総資産',
    colDripReturnPct: '再投資リターン',
    horizonHighlightBadge: '目標',
    errorTitle: '入力内容に誤りがあります',
    errors: {
      invalid_shares: '有効な保有株数を入力してください。',
      shares_negative: '保有株数は 0 以上で入力してください。',
      shares_out_of_range: `保有株数は ${MAX_SHARES.toLocaleString('en-US')} 以下にしてください。`,
      invalid_buy_price: '有効な平均取得単価を入力してください。',
      buy_price_zero_or_negative: '平均取得単価は 0 より大きい値を入力してください。',
      buy_price_out_of_range: `平均取得単価は ${MAX_SHARE_PRICE.toLocaleString('en-US')} 以下にしてください。`,
      invalid_current_price: '有効な現在株価を入力してください。',
      current_price_zero_or_negative: '現在株価は 0 より大きい値を入力してください。',
      current_price_out_of_range: `現在株価は ${MAX_SHARE_PRICE.toLocaleString('en-US')} 以下にしてください。`,
      invalid_annual_dividend: '有効な1株あたり年間配当を入力してください。',
      annual_dividend_negative: '1株あたり年間配当は 0 以上で入力してください。',
      annual_dividend_out_of_range: `1株あたり年間配当は ${MAX_DIVIDEND_PER_SHARE.toLocaleString('en-US')} 以下にしてください。`,
      invalid_dividend_growth: '有効な年間増配率を入力してください。',
      dividend_growth_out_of_range: `年間増配率は ${MIN_GROWTH_PERCENT}%〜${MAX_GROWTH_PERCENT}% の範囲で入力してください。`,
      invalid_price_growth: '有効な株価成長率を入力してください。',
      price_growth_out_of_range: `株価成長率は ${MIN_GROWTH_PERCENT}%〜${MAX_GROWTH_PERCENT}% の範囲で入力してください。`,
      invalid_holding_years: '有効な保有年数を入力してください。',
      holding_years_not_integer: '保有年数は整数で入力してください。',
      holding_years_out_of_range: `保有年数は ${MIN_HOLDING_YEARS}〜${MAX_HOLDING_YEARS} 年の範囲で入力してください。`,
    },
    reportTitle: '株式配当利回り試算レポート',
  },
}

export default function DividendYieldCalculator() {
  const { language } = useI18n()
  const ui = UI_COPY[language] ?? UI_COPY['zh-CN']

  const [shares, setShares] = useState(DEFAULT_PRESET.shares)
  const [buyPrice, setBuyPrice] = useState(DEFAULT_PRESET.buyPrice)
  const [currentPrice, setCurrentPrice] = useState(DEFAULT_PRESET.currentPrice)
  const [annualDividendPerShare, setAnnualDividendPerShare] = useState(
    DEFAULT_PRESET.annualDividendPerShare
  )
  const [dividendTaxMode, setDividendTaxMode] = useState<DividendTaxInputMode>(
    DEFAULT_PRESET.dividendTaxMode
  )
  const [holdingPeriodTier, setHoldingPeriodTier] = useState<HoldingPeriodTier>(
    DEFAULT_PRESET.holdingPeriodTier
  )
  const [dividendGrowthRatePercent, setDividendGrowthRatePercent] = useState(
    DEFAULT_PRESET.dividendGrowthRatePercent
  )
  const [priceGrowthRatePercent, setPriceGrowthRatePercent] = useState(
    DEFAULT_PRESET.priceGrowthRatePercent
  )
  const [holdingYears, setHoldingYears] = useState(DEFAULT_PRESET.holdingYears)

  const applyPreset = (preset: DividendScenarioPreset) => {
    setShares(preset.shares)
    setBuyPrice(preset.buyPrice)
    setCurrentPrice(preset.currentPrice)
    setAnnualDividendPerShare(preset.annualDividendPerShare)
    setDividendTaxMode(preset.dividendTaxMode)
    setHoldingPeriodTier(preset.holdingPeriodTier)
    setDividendGrowthRatePercent(preset.dividendGrowthRatePercent)
    setPriceGrowthRatePercent(preset.priceGrowthRatePercent)
    setHoldingYears(preset.holdingYears)
  }

  const clearAll = () => {
    setShares('')
    setBuyPrice('')
    setCurrentPrice('')
    setAnnualDividendPerShare('')
    setDividendTaxMode('pre_tax')
    setHoldingPeriodTier('over_1y')
    setDividendGrowthRatePercent('0')
    setPriceGrowthRatePercent('0')
    setHoldingYears('10')
  }

  const outcome = useMemo(
    () =>
      parseAndCalculateDividendYield({
        shares,
        buyPrice,
        currentPrice,
        annualDividendPerShare,
        dividendTaxMode,
        holdingPeriodTier,
        dividendGrowthRatePercent,
        priceGrowthRatePercent,
        holdingYears,
      }),
    [
      shares,
      buyPrice,
      currentPrice,
      annualDividendPerShare,
      dividendTaxMode,
      holdingPeriodTier,
      dividendGrowthRatePercent,
      priceGrowthRatePercent,
      holdingYears,
    ]
  )

  const reportText = useMemo(() => {
    if (!outcome.ok) return ''
    const d = outcome.data
    return [
      ui.reportTitle,
      `• ${ui.sharesLabel}: ${formatShares(d.shares)} ${ui.sharesUnit}`,
      `• ${ui.buyPriceLabel} / ${ui.currentPriceLabel}: ${formatPerShare(d.buyPrice)} / ${formatPerShare(d.currentPrice)} ${ui.yuanUnit}`,
      `• ${ui.holdingTierLabel}: ${ui.tierLabels[d.holdingPeriodTier]}`,
      `• ${ui.kpiCurrentYield}: ${formatPercent(d.afterTaxCurrentYieldPercent)} (${ui.taxModePreTax} ${formatPercent(d.preTaxCurrentYieldPercent)})`,
      `• ${ui.kpiYieldOnCost}: ${formatPercent(d.afterTaxYieldOnCostPercent)} (${ui.taxModePreTax} ${formatPercent(d.preTaxYieldOnCostPercent)})`,
      `• ${ui.kpiAnnualDividend}: ${formatMoney(d.annualAfterTaxDividend)} ${ui.yuanUnit} (${ui.taxModePreTax} ${formatMoney(d.annualPreTaxDividend)} ${ui.yuanUnit})`,
      `• ${ui.kpiDripReturn(d.holdingYears)}: ${formatPercent(d.dripTotalReturnPercent)} (CAGR ${formatPercent(d.dripAnnualizedReturnPercent)}, ${formatMoney(d.dripEndingMarketValue)} ${ui.yuanUnit})`,
      `• ${ui.itemDripExtraGain(d.holdingYears)}: +${formatMoney(d.dripExtraGainYuan)} ${ui.yuanUnit}`,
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
            {DIVIDEND_SCENARIO_PRESETS.map(p => (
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
          {/* Card 1: Position & Price */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
            <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
              <BarChart3 className="w-4 h-4 text-orange-500" />
              <h2>{ui.positionSectionTitle}</h2>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {ui.sharesLabel}
              </label>
              <div className="relative">
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="100"
                  value={shares}
                  onChange={e => setShares(e.target.value)}
                  className="w-full px-3 py-2 pr-14 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                  {ui.sharesUnit}
                </span>
              </div>
              <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">{ui.sharesHint}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {ui.buyPriceLabel}
                </label>
                <div className="relative">
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.1"
                    value={buyPrice}
                    onChange={e => setBuyPrice(e.target.value)}
                    className="w-full px-3 py-2 pr-12 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                    {ui.yuanUnit}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {ui.currentPriceLabel}
                </label>
                <div className="relative">
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.1"
                    value={currentPrice}
                    onChange={e => setCurrentPrice(e.target.value)}
                    className="w-full px-3 py-2 pr-12 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                    {ui.yuanUnit}
                  </span>
                </div>
              </div>
            </div>

            {outcome.ok && (
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 px-3 py-2 text-xs text-gray-600 dark:text-gray-300">
                {outcome.data.shares === 0
                  ? ui.zeroSharesNotice
                  : ui.positionPreview(
                      formatCompactMoney(outcome.data.initialCostBasis),
                      formatCompactMoney(outcome.data.currentMarketValue),
                      `${outcome.data.unrealizedGainYuan >= 0 ? '+' : ''}${formatCompactMoney(outcome.data.unrealizedGainYuan)}`,
                      `${outcome.data.unrealizedGainPercent >= 0 ? '+' : ''}${formatPercent(outcome.data.unrealizedGainPercent)}`
                    )}
              </div>
            )}
          </div>

          {/* Card 2: Dividend & Tax */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
            <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
              <Coins className="w-4 h-4 text-emerald-500" />
              <h2>{ui.dividendSectionTitle}</h2>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {ui.annualDividendLabel}
              </label>
              <div className="relative">
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  value={annualDividendPerShare}
                  onChange={e => setAnnualDividendPerShare(e.target.value)}
                  className="w-full px-3 py-2 pr-16 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                  {ui.perShareUnit}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.taxModeLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['pre_tax', 'after_tax'] as DividendTaxInputMode[]).map(mode => {
                  const active = dividendTaxMode === mode
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setDividendTaxMode(mode)}
                      className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                        active
                          ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                      }`}
                    >
                      {mode === 'pre_tax' ? ui.taxModePreTax : ui.taxModeAfterTax}
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.holdingTierLabel}
              </label>
              <div className="grid grid-cols-1 gap-1.5">
                {(['under_1m', '1m_to_1y', 'over_1y'] as HoldingPeriodTier[]).map(tier => {
                  const active = holdingPeriodTier === tier
                  return (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => setHoldingPeriodTier(tier)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border text-left transition-colors ${
                        active
                          ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                      }`}
                    >
                      {ui.tierLabels[tier]}
                    </button>
                  )
                })}
              </div>
              <p className="mt-1.5 text-xs text-gray-400 dark:text-gray-500">{ui.tierHint}</p>
            </div>
          </div>

          {/* Card 3: Compounding & Horizon */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
            <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
              <TrendingUp className="w-4 h-4 text-blue-500" />
              <h2>{ui.growthSectionTitle}</h2>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {ui.dividendGrowthLabel}
              </label>
              <div className="relative">
                <input
                  type="number"
                  inputMode="decimal"
                  min={MIN_GROWTH_PERCENT}
                  max={MAX_GROWTH_PERCENT}
                  step="0.5"
                  value={dividendGrowthRatePercent}
                  onChange={e => setDividendGrowthRatePercent(e.target.value)}
                  className="w-full px-3 py-2 pr-10 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                  %
                </span>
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
                  min={MIN_GROWTH_PERCENT}
                  max={MAX_GROWTH_PERCENT}
                  step="0.5"
                  value={priceGrowthRatePercent}
                  onChange={e => setPriceGrowthRatePercent(e.target.value)}
                  className="w-full px-3 py-2 pr-10 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                  %
                </span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {ui.holdingYearsLabel}
              </label>
              <div className="relative">
                <input
                  type="number"
                  inputMode="numeric"
                  min={MIN_HOLDING_YEARS}
                  max={MAX_HOLDING_YEARS}
                  step="1"
                  value={holdingYears}
                  onChange={e => setHoldingYears(e.target.value)}
                  className="w-full px-3 py-2 pr-14 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                  {ui.yearsUnit}
                </span>
              </div>
              <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">{ui.growthHint}</p>
            </div>
          </div>
        </div>

        {/* Validation Error */}
        {!outcome.ok && 'error' in outcome && (
          <div className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-red-800 dark:text-red-300">
                {ui.errorTitle}
              </h3>
              <p className="text-sm text-red-700 dark:text-red-400 mt-0.5">
                {ui.errors[outcome.error]}
              </p>
            </div>
          </div>
        )}

        {/* Results */}
        {outcome.ok &&
          'data' in outcome &&
          (() => {
            const d = outcome.data
            const addedSharesPct =
              d.shares > 0 ? ((d.dripAddedShares / d.shares) * 100).toFixed(1) : '0.0'
            const scheduleTitleYears = d.yearlySeries.length
            const useWanUnit =
              Math.max(
                ...d.yearlySeries.map(r => Math.max(r.dripMarketValue, r.cashTotalPortfolioValue)),
                0
              ) >= 50_000

            return (
              <>
                {/* KPI Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                    <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                      <span>{ui.kpiCurrentYield}</span>
                      <Percent className="w-3.5 h-3.5 text-orange-500" />
                    </div>
                    <div className="mt-2 text-2xl font-bold font-mono text-orange-600 dark:text-orange-400">
                      {formatPercent(d.afterTaxCurrentYieldPercent)}
                    </div>
                    <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {ui.kpiCurrentYieldSub(
                        formatPercent(d.preTaxCurrentYieldPercent),
                        formatPerShare(d.afterTaxDividendPerShare)
                      )}
                    </div>
                  </div>

                  <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                    <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                      <span>{ui.kpiYieldOnCost}</span>
                      <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
                    </div>
                    <div className="mt-2 text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                      {formatPercent(d.afterTaxYieldOnCostPercent)}
                    </div>
                    <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {ui.kpiYieldOnCostSub(
                        formatPercent(d.preTaxYieldOnCostPercent),
                        formatPerShare(d.buyPrice)
                      )}
                    </div>
                  </div>

                  <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                    <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                      <span>{ui.kpiAnnualDividend}</span>
                      <Coins className="w-3.5 h-3.5 text-amber-500" />
                    </div>
                    <div className="mt-2 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {formatMoney(d.annualAfterTaxDividend)} {ui.yuanUnit}
                    </div>
                    <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {ui.kpiAnnualDividendSub(
                        formatMoney(d.annualPreTaxDividend),
                        formatMoney(d.annualDividendTax)
                      )}
                    </div>
                  </div>

                  <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {ui.kpiDripReturn(d.holdingYears)}
                    </div>
                    <div
                      className={`mt-2 text-2xl font-bold font-mono ${
                        d.dripTotalReturnPercent >= 0
                          ? 'text-blue-600 dark:text-blue-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {formatPercent(d.dripTotalReturnPercent)}
                    </div>
                    <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {ui.kpiDripReturnSub(
                        formatPercent(d.dripAnnualizedReturnPercent),
                        formatCompactMoney(d.dripEndingMarketValue)
                      )}
                    </div>
                  </div>

                  <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {ui.kpiDripShares(d.holdingYears)}
                    </div>
                    <div className="mt-2 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {formatShares(d.dripEndingShares)} {ui.sharesUnit}
                    </div>
                    <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {ui.kpiDripSharesSub(
                        formatShares(d.dripAddedShares),
                        formatCompactMoney(d.dripExtraGainYuan)
                      )}
                    </div>
                  </div>

                  <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {ui.kpiTenYearRef}
                    </div>
                    <div className="mt-2 text-2xl font-bold font-mono text-purple-600 dark:text-purple-400">
                      {formatCompactMoney(d.tenYearDripEndingValue)} {ui.yuanUnit}
                    </div>
                    <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {ui.kpiTenYearRefSub(
                        formatCompactMoney(d.tenYearDripCumulativeDividend),
                        formatPercent(d.tenYearDripTotalReturnPercent)
                      )}
                    </div>
                  </div>
                </div>

                {/* Conclusion & Risk Notes */}
                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-3">
                  <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                    {d.yieldBenchmarkLevel === 'high_dividend' ||
                    d.yieldBenchmarkLevel === 'beats_wealth' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    ) : d.yieldBenchmarkLevel === 'beats_deposit' ? (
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
                        {d.yieldBenchmarkLevel === 'high_dividend'
                          ? ui.benchmarkHighDividend(formatPercent(d.afterTaxCurrentYieldPercent))
                          : d.yieldBenchmarkLevel === 'beats_wealth'
                          ? ui.benchmarkBeatsWealth(formatPercent(d.afterTaxCurrentYieldPercent))
                          : d.yieldBenchmarkLevel === 'beats_deposit'
                          ? ui.benchmarkBeatsDeposit(formatPercent(d.afterTaxCurrentYieldPercent))
                          : d.yieldBenchmarkLevel === 'below_deposit'
                          ? ui.benchmarkBelowDeposit(formatPercent(d.afterTaxCurrentYieldPercent))
                          : ui.benchmarkZeroDividend}
                      </span>
                    </li>
                    {d.shares > 0 && d.afterTaxDividendPerShare > 0 && (
                      <li className="flex items-start gap-2">
                        <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-blue-500 flex-shrink-0" />
                        <span>
                          {ui.dripEffectTip(
                            d.holdingYears,
                            formatShares(d.shares),
                            formatShares(d.dripEndingShares),
                            `${addedSharesPct}%`,
                            formatMoney(d.dripExtraGainYuan),
                            formatPercent(d.cashAnnualizedReturnPercent),
                            formatPercent(d.dripAnnualizedReturnPercent)
                          )}
                        </span>
                      </li>
                    )}
                    {d.taxRatePercent > 0 && d.annualDividendTax > 0 && (
                      <li className="flex items-start gap-2">
                        <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-emerald-500 flex-shrink-0" />
                        <span>
                          {ui.taxSavingTip(
                            d.taxRatePercent,
                            formatMoney(d.annualTaxSavedIfOverOneYear)
                          )}
                        </span>
                      </li>
                    )}
                    <li className="flex items-start gap-2 text-amber-700 dark:text-amber-300">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-amber-500 flex-shrink-0" />
                      <span>{ui.riskReminderTip}</span>
                    </li>
                  </ul>

                  <p className="pt-2 border-t border-gray-100 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                    {ui.disclaimer}
                  </p>
                </div>

                {/* A-Share Holding Period Tax Tier Comparison */}
                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5">
                  <div className="mb-3">
                    <h2 className="font-semibold text-gray-900 dark:text-gray-100">
                      {ui.taxTierTitle}
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      {ui.taxTierSubtitle}
                    </p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left border-collapse">
                      <thead>
                        <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                          <th className="py-2 pr-3 font-medium">{ui.colTier}</th>
                          <th className="py-2 px-3 font-medium text-right">{ui.colTaxRate}</th>
                          <th className="py-2 px-3 font-medium text-right">
                            {ui.colAfterTaxPerShare}
                          </th>
                          <th className="py-2 px-3 font-medium text-right">
                            {ui.colAfterTaxYield}
                          </th>
                          <th className="py-2 px-3 font-medium text-right">{ui.colAfterTaxYoc}</th>
                          <th className="py-2 px-3 font-medium text-right">
                            {ui.colAnnualAfterTax}
                          </th>
                          <th className="py-2 px-3 font-medium text-right">{ui.colAnnualTax}</th>
                          <th className="py-2 pl-3 font-medium text-right">
                            {ui.colHorizonDripValue(d.holdingYears)}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                        {d.taxTierComparisons.map(row => (
                          <tr
                            key={row.tier}
                            className={
                              row.isCurrent
                                ? 'bg-orange-50/70 dark:bg-orange-950/25 font-medium'
                                : 'hover:bg-gray-50 dark:hover:bg-gray-800/40'
                            }
                          >
                            <td className="py-2.5 pr-3 whitespace-nowrap">
                              <span
                                className={
                                  row.isCurrent
                                    ? 'text-orange-600 dark:text-orange-400'
                                    : 'text-gray-800 dark:text-gray-200'
                                }
                              >
                                {ui.tierShortLabels[row.tier]}
                              </span>
                              {row.isCurrent && (
                                <span className="ml-2 inline-block px-1.5 py-0.5 text-[10px] rounded bg-orange-100 dark:bg-orange-900/50 text-orange-700 dark:text-orange-300">
                                  {ui.currentBadge}
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono">
                              {row.taxRatePercent.toFixed(0)}%
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono">
                              {formatPerShare(row.afterTaxDividendPerShare)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono">
                              {formatPercent(row.afterTaxCurrentYieldPercent)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono">
                              {formatPercent(row.afterTaxYieldOnCostPercent)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono">
                              {formatMoney(row.annualAfterTaxDividend)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono text-gray-500 dark:text-gray-400">
                              {formatMoney(row.annualTaxAmount)}
                            </td>
                            <td className="py-2.5 pl-3 text-right font-mono font-medium text-blue-600 dark:text-blue-400">
                              {formatCompactMoney(row.holdingPeriodDripTotalValue)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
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
                          label: ui.itemInitialCost,
                          val: `${formatMoney(d.initialCostBasis)} ${ui.yuanUnit}`,
                        },
                        {
                          label: ui.itemCurrentValue,
                          val: `${formatMoney(d.currentMarketValue)} ${ui.yuanUnit}`,
                        },
                        {
                          label: ui.itemUnrealizedGain,
                          val: `${d.unrealizedGainYuan >= 0 ? '+' : ''}${formatMoney(d.unrealizedGainYuan)} ${ui.yuanUnit} (${formatPercent(d.unrealizedGainPercent)})`,
                        },
                        {
                          label: ui.itemPreTaxPerShare,
                          val: `${formatPerShare(d.preTaxDividendPerShare)} ${ui.yuanUnit}`,
                        },
                        {
                          label: ui.itemAfterTaxPerShare,
                          val: `${formatPerShare(d.afterTaxDividendPerShare)} ${ui.yuanUnit}`,
                        },
                        {
                          label: ui.itemAnnualPreTax,
                          val: `${formatMoney(d.annualPreTaxDividend)} ${ui.yuanUnit}`,
                        },
                        {
                          label: ui.itemAnnualTax,
                          val: `−${formatMoney(d.annualDividendTax)} ${ui.yuanUnit}`,
                        },
                        {
                          label: ui.itemAnnualAfterTax,
                          val: `${formatMoney(d.annualAfterTaxDividend)} ${ui.yuanUnit}`,
                          strong: true,
                        },
                        {
                          label: ui.itemDripEndShares(d.holdingYears),
                          val: `${formatShares(d.dripEndingShares)} ${ui.sharesUnit}`,
                        },
                        {
                          label: ui.itemDripCumDiv(d.holdingYears),
                          val: `${formatMoney(d.dripCumulativeAfterTaxDividend)} ${ui.yuanUnit}`,
                        },
                        {
                          label: ui.itemDripEndValue(d.holdingYears),
                          val: `${formatMoney(d.dripEndingMarketValue)} ${ui.yuanUnit}`,
                          strong: true,
                        },
                        {
                          label: ui.itemCashTotalValue(d.holdingYears),
                          val: `${formatMoney(d.cashTotalPortfolioValue)} ${ui.yuanUnit}`,
                        },
                        {
                          label: ui.itemDripExtraGain(d.holdingYears),
                          val: `+${formatMoney(d.dripExtraGainYuan)} ${ui.yuanUnit}`,
                          strong: true,
                        },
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
                          <h2>
                            {ui.chartTitle(scheduleTitleYears)} (
                            {useWanUnit ? ui.chartUnitWan : ui.chartUnitYuan})
                          </h2>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
                          <span className="inline-flex items-center gap-1">
                            <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                            {ui.chartLegendDripValue}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                            {ui.chartLegendCashTotal}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                            {ui.chartLegendDripDiv}
                          </span>
                        </div>
                      </div>
                      <DividendProjectionChart
                        series={d.yearlySeries}
                        useWanUnit={useWanUnit}
                        ariaLabel={ui.chartTitle(scheduleTitleYears)}
                        yearTick={ui.yearTick}
                      />
                    </div>
                  </div>
                </div>

                {/* Dividend Growth Rate Comparison */}
                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5">
                  <div className="mb-3">
                    <h2 className="font-semibold text-gray-900 dark:text-gray-100">
                      {ui.growthCompTitle}
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      {ui.growthCompSubtitle(
                        d.holdingYears,
                        `${d.priceGrowthRatePercent >= 0 ? '+' : ''}${d.priceGrowthRatePercent}%`
                      )}
                    </p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left border-collapse">
                      <thead>
                        <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                          <th className="py-2 pr-3 font-medium">{ui.colDivGrowth}</th>
                          <th className="py-2 px-3 font-medium text-right">
                            {ui.colFinalAfterTaxDiv}
                          </th>
                          <th className="py-2 px-3 font-medium text-right">{ui.colCumDripDiv}</th>
                          <th className="py-2 px-3 font-medium text-right">{ui.colEndDripValue}</th>
                          <th className="py-2 px-3 font-medium text-right">
                            {ui.colDripTotalReturn}
                          </th>
                          <th className="py-2 px-3 font-medium text-right">{ui.colDripCagr}</th>
                          <th className="py-2 pl-3 font-medium text-right">
                            {ui.colDripExtraBonus}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                        {d.growthComparisons.map(row => (
                          <tr
                            key={row.growthRatePercent}
                            className={
                              row.isCurrent
                                ? 'bg-orange-50/70 dark:bg-orange-950/25 font-medium'
                                : 'hover:bg-gray-50 dark:hover:bg-gray-800/40'
                            }
                          >
                            <td className="py-2.5 pr-3 font-mono whitespace-nowrap">
                              <span
                                className={
                                  row.isCurrent
                                    ? 'text-orange-600 dark:text-orange-400'
                                    : 'text-gray-700 dark:text-gray-300'
                                }
                              >
                                {row.growthRatePercent > 0
                                  ? `+${row.growthRatePercent}%`
                                  : `${row.growthRatePercent}%`}
                              </span>
                              {row.isCurrent && (
                                <span className="ml-2 inline-block px-1.5 py-0.5 text-[10px] rounded bg-orange-100 dark:bg-orange-900/50 text-orange-700 dark:text-orange-300">
                                  {ui.currentBadge}
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono">
                              {formatPerShare(row.finalYearAfterTaxDividendPerShare)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono">
                              {formatCompactMoney(row.holdingPeriodDripCumulativeDividend)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono">
                              {formatCompactMoney(row.holdingPeriodDripEndValue)}
                            </td>
                            <td
                              className={`py-2.5 px-3 text-right font-mono ${
                                row.holdingPeriodDripTotalReturnPercent >= 0
                                  ? 'text-blue-600 dark:text-blue-400'
                                  : 'text-red-600 dark:text-red-400'
                              }`}
                            >
                              {formatPercent(row.holdingPeriodDripTotalReturnPercent)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono">
                              {formatPercent(row.holdingPeriodDripAnnualizedReturnPercent)}
                            </td>
                            <td className="py-2.5 pl-3 text-right font-mono text-emerald-600 dark:text-emerald-400">
                              +{formatCompactMoney(row.dripExtraGainYuan)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Yearly Projection Table */}
                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5">
                  <h2 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">
                    {ui.yearlyTableTitle(scheduleTitleYears)}
                  </h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left border-collapse">
                      <thead>
                        <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                          <th className="py-2 pr-3 font-medium">{ui.colYear}</th>
                          <th className="py-2 px-3 font-medium text-right">{ui.colSharePrice}</th>
                          <th className="py-2 px-3 font-medium text-right">
                            {ui.colYearAfterTaxDiv}
                          </th>
                          <th className="py-2 px-3 font-medium text-right">
                            {ui.colDripBoughtShares}
                          </th>
                          <th className="py-2 px-3 font-medium text-right">
                            {ui.colDripTotalShares}
                          </th>
                          <th className="py-2 px-3 font-medium text-right">
                            {ui.colCumDripDivShort}
                          </th>
                          <th className="py-2 px-3 font-medium text-right">
                            {ui.colDripMarketVal}
                          </th>
                          <th className="py-2 px-3 font-medium text-right">
                            {ui.colCashTotalVal}
                          </th>
                          <th className="py-2 pl-3 font-medium text-right">
                            {ui.colDripReturnPct}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                        {d.yearlySeries.map(row => {
                          const isHorizon = row.year === d.holdingYears
                          return (
                            <tr
                              key={row.year}
                              className={
                                isHorizon
                                  ? 'bg-orange-50/70 dark:bg-orange-950/25 font-medium'
                                  : row.year <= TEN_YEAR_HORIZON
                                  ? 'hover:bg-gray-50 dark:hover:bg-gray-800/40'
                                  : 'hover:bg-gray-50 dark:hover:bg-gray-800/40 text-gray-600 dark:text-gray-300'
                              }
                            >
                              <td className="py-2 pr-3 font-mono whitespace-nowrap">
                                <span>{ui.yearTick(row.year)}</span>
                                {isHorizon && (
                                  <span className="ml-1.5 inline-block px-1.5 py-0.5 text-[10px] rounded bg-orange-100 dark:bg-orange-900/50 text-orange-700 dark:text-orange-300">
                                    {ui.horizonHighlightBadge}
                                  </span>
                                )}
                              </td>
                              <td className="py-2 px-3 text-right font-mono">
                                {formatPerShare(row.sharePrice)}
                              </td>
                              <td className="py-2 px-3 text-right font-mono">
                                {formatPerShare(row.afterTaxDividendPerShare)}
                              </td>
                              <td className="py-2 px-3 text-right font-mono">
                                +{formatShares(row.dripSharesBought)}
                              </td>
                              <td className="py-2 px-3 text-right font-mono">
                                {formatShares(row.dripSharesEnd)}
                              </td>
                              <td className="py-2 px-3 text-right font-mono">
                                {formatCompactMoney(row.dripCumulativeAfterTaxDividend)}
                              </td>
                              <td className="py-2 px-3 text-right font-mono">
                                {formatCompactMoney(row.dripMarketValue)}
                              </td>
                              <td className="py-2 px-3 text-right font-mono">
                                {formatCompactMoney(row.cashTotalPortfolioValue)}
                              </td>
                              <td
                                className={`py-2 pl-3 text-right font-mono font-medium ${
                                  row.dripTotalReturnPercent >= 0
                                    ? 'text-blue-600 dark:text-blue-400'
                                    : 'text-red-600 dark:text-red-400'
                                }`}
                              >
                                {formatPercent(row.dripTotalReturnPercent)}
                              </td>
                            </tr>
                          )
                        })}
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

function DividendProjectionChart({
  series,
  useWanUnit,
  ariaLabel,
  yearTick,
}: {
  series: YearlyDividendProjection[]
  useWanUnit: boolean
  ariaLabel: string
  yearTick: (y: number) => string
}) {
  const width = 640
  const height = 250
  const padLeft = 60
  const padRight = 20
  const padTop = 18
  const padBottom = 32
  const innerW = width - padLeft - padRight
  const innerH = height - padTop - padBottom

  const scale = useWanUnit ? 10_000 : 1

  const values = series.flatMap(s => [
    s.dripMarketValue / scale,
    s.cashTotalPortfolioValue / scale,
    s.dripCumulativeAfterTaxDividend / scale,
  ])
  const rawMax = Math.max(...values, 1)
  const yMin = 0
  const step = rawMax <= 10 ? 2 : rawMax <= 50 ? 5 : rawMax <= 200 ? 20 : Math.ceil(rawMax / 5)
  const yMax = Math.max(step, Math.ceil((rawMax * 1.1) / step) * step)
  const span = Math.max(1, yMax - yMin)

  const count = series.length
  const toY = (val: number) => padTop + ((yMax - val) / span) * innerH
  const toX = (idx: number) =>
    count <= 1 ? padLeft + innerW / 2 : padLeft + (idx / (count - 1)) * innerW

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map(ratio =>
    Math.round((yMin + ratio * span) * 10) / 10
  )

  const dripPts = series
    .map((s, idx) => `${toX(idx).toFixed(1)},${toY(s.dripMarketValue / scale).toFixed(1)}`)
    .join(' ')
  const cashPts = series
    .map((s, idx) => `${toX(idx).toFixed(1)},${toY(s.cashTotalPortfolioValue / scale).toFixed(1)}`)
    .join(' ')
  const divPts = series
    .map(
      (s, idx) =>
        `${toX(idx).toFixed(1)},${toY(s.dripCumulativeAfterTaxDividend / scale).toFixed(1)}`
    )
    .join(' ')

  const xLabelStep = count <= 12 ? 1 : count <= 24 ? 2 : 5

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

        {series.map((s, idx) => {
          const showLabel =
            s.year === 1 || s.year === count || s.year % xLabelStep === 0
          if (!showLabel) return null
          return (
            <text
              key={s.year}
              x={toX(idx)}
              y={height - 10}
              textAnchor="middle"
              className="fill-gray-400 dark:fill-gray-500 text-[10px] font-mono"
            >
              {yearTick(s.year)}
            </text>
          )
        })}

        <polyline
          fill="none"
          stroke="#10b981"
          strokeWidth="2.2"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={divPts}
        />
        <polyline
          fill="none"
          stroke="#f59e0b"
          strokeWidth="2.2"
          strokeDasharray="5 3"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={cashPts}
        />
        <polyline
          fill="none"
          stroke="#3b82f6"
          strokeWidth="2.6"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={dripPts}
        />

        {series.map((s, idx) => (
          <g key={s.year}>
            <circle
              cx={toX(idx)}
              cy={toY(s.dripCumulativeAfterTaxDividend / scale)}
              r={count > 20 ? 1.8 : 2.6}
              fill="#10b981"
            />
            <circle
              cx={toX(idx)}
              cy={toY(s.cashTotalPortfolioValue / scale)}
              r={count > 20 ? 1.8 : 2.5}
              fill="#f59e0b"
            />
            <circle
              cx={toX(idx)}
              cy={toY(s.dripMarketValue / scale)}
              r={count > 20 ? 2.2 : 3.2}
              fill="#3b82f6"
            />
          </g>
        ))}
      </svg>
    </div>
  )
}
