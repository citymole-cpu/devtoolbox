import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  calculateSavingsComparison,
  createDefaultSavingsComparisonInput,
  DEPOSIT_TIER_PRESETS,
  MAX_FEE_PERCENT,
  MAX_INFLATION_PERCENT,
  MAX_PRINCIPAL,
  MAX_RATE_PERCENT,
  MAX_TAX_RATE_PERCENT,
  type BondPaymentMode,
  type BondTermYears,
  type CurvePoint,
  type DepositTierId,
  type InvestmentProductId,
  type ProductComparisonItem,
  type SavingsComparisonErrorCode,
  type SavingsComparisonInput,
  type SavingsComparisonResult,
  type TaxPolicyMode,
  type TermUnit,
} from '../../lib/savingsInvestmentComparison'
import {
  AlertCircle,
  AlertTriangle,
  Award,
  CheckCircle2,
  Coins,
  Info,
  Landmark,
  Percent,
  RotateCcw,
  Scale,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
} from 'lucide-react'

interface ScenarioPreset {
  id: string
  input: SavingsComparisonInput
}

const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'short_term_mmf',
    input: {
      ...createDefaultSavingsComparisonInput(),
      principal: '100000',
      termValue: '3',
      termUnit: 'months',
      depositTier: '1y',
      depositRatePercent: '1.50',
      mmfYieldLowPercent: '1.60',
      mmfYieldPercent: '1.90',
      mmfYieldHighPercent: '2.20',
      wmpRatePercent: '2.60',
      wmpSubscriptionFeePercent: '0.50',
      wmpManagementFeePercent: '0.30',
      inflationRatePercent: '1.5',
    },
  },
  {
    id: 'long_term_bond',
    input: {
      ...createDefaultSavingsComparisonInput(),
      principal: '200000',
      termValue: '5',
      termUnit: 'years',
      depositTier: '5y',
      depositRatePercent: '2.10',
      bondRatePercent: '2.50',
      bondTermYears: 5,
      bondPaymentMode: 'electronic',
      mmfYieldLowPercent: '1.35',
      mmfYieldPercent: '1.70',
      mmfYieldHighPercent: '2.00',
      wmpRatePercent: '2.45',
      wmpSubscriptionFeePercent: '0.20',
      wmpManagementFeePercent: '0.40',
      inflationRatePercent: '1.8',
    },
  },
  {
    id: 'high_fee_wmp',
    input: {
      ...createDefaultSavingsComparisonInput(),
      principal: '100000',
      termValue: '1',
      termUnit: 'years',
      depositTier: '1y',
      depositRatePercent: '1.50',
      bondRatePercent: '2.38',
      mmfYieldLowPercent: '1.50',
      mmfYieldPercent: '1.85',
      mmfYieldHighPercent: '2.15',
      wmpRatePercent: '2.80',
      wmpSubscriptionFeePercent: '1.50',
      wmpManagementFeePercent: '1.50',
      inflationRatePercent: '2.0',
    },
  },
  {
    id: 'inflation_erosion',
    input: {
      ...createDefaultSavingsComparisonInput(),
      principal: '100000',
      termValue: '3',
      termUnit: 'years',
      depositTier: '3y',
      depositRatePercent: '2.10',
      bondRatePercent: '2.40',
      mmfYieldLowPercent: '1.40',
      mmfYieldPercent: '1.75',
      mmfYieldHighPercent: '2.00',
      wmpRatePercent: '2.60',
      wmpSubscriptionFeePercent: '0.10',
      wmpManagementFeePercent: '0.35',
      inflationRatePercent: '3.5',
    },
  },
  {
    id: 'crossover_check',
    input: {
      ...createDefaultSavingsComparisonInput(),
      principal: '100000',
      termValue: '12',
      termUnit: 'months',
      depositTier: '1y',
      depositRatePercent: '1.50',
      bondRatePercent: '2.40',
      bondTermYears: 3,
      mmfYieldLowPercent: '1.50',
      mmfYieldPercent: '1.80',
      mmfYieldHighPercent: '2.10',
      wmpRatePercent: '2.80',
      wmpSubscriptionFeePercent: '0.40',
      wmpManagementFeePercent: '0.40',
      inflationRatePercent: '1.8',
    },
  },
  {
    id: 'tax_impact',
    input: {
      ...createDefaultSavingsComparisonInput(),
      principal: '300000',
      termValue: '3',
      termUnit: 'years',
      depositTier: '3y',
      depositRatePercent: '2.15',
      bondRatePercent: '2.45',
      mmfYieldLowPercent: '1.50',
      mmfYieldPercent: '1.85',
      mmfYieldHighPercent: '2.20',
      wmpRatePercent: '3.10',
      wmpSubscriptionFeePercent: '0.10',
      wmpManagementFeePercent: '0.30',
      incomeTaxRatePercent: '20',
      taxPolicyMode: 'exempt_deposit_bond',
      inflationRatePercent: '2.0',
    },
  },
]

const EMPTY_INPUT: SavingsComparisonInput = {
  principal: '',
  termValue: '',
  termUnit: 'years',
  depositTier: '3y',
  depositRatePercent: '',
  depositDemandRatePercent: '',
  depositAutoRollover: true,
  bondRatePercent: '',
  bondTermYears: 3,
  bondPaymentMode: 'electronic',
  mmfYieldLowPercent: '',
  mmfYieldPercent: '',
  mmfYieldHighPercent: '',
  wmpRatePercent: '',
  wmpSubscriptionFeePercent: '',
  wmpManagementFeePercent: '',
  incomeTaxRatePercent: '',
  taxPolicyMode: 'exempt_deposit_bond',
  inflationRatePercent: '',
  enforceLiquidityRules: true,
}

const PRODUCT_COLORS: Record<InvestmentProductId, string> = {
  deposit: '#3b82f6',
  bond: '#10b981',
  mmf: '#f59e0b',
  wmp: '#8b5cf6',
}

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatMoney0(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })
}

function formatSignedMoney(value: number): string {
  const prefix = value > 0 ? '+' : value < 0 ? '-' : ''
  return `${prefix}¥${formatMoney(Math.abs(value))}`
}

function formatPct(value: number): string {
  return `${value.toFixed(2)}%`
}

interface UiCopy {
  presetsTitle: string
  presetLabels: Record<string, { title: string; subtitle: string }>
  resetBtn: string
  clearBtn: string
  copyReport: string
  sectionBaseTitle: string
  principalLabel: string
  termLabel: string
  unitMonths: string
  unitYears: string
  quickTermLabel: string
  taxRateLabel: string
  taxPolicyLabel: string
  taxPolicyOptions: Record<TaxPolicyMode, { label: string; desc: string }>
  taxPolicyNote: string
  inflationLabel: string
  liquidityRuleToggle: string
  liquidityRuleHint: string
  sectionLockedTitle: string
  depositTierLabel: string
  depositTierLabels: Record<DepositTierId, string>
  depositRateLabel: string
  demandRateLabel: string
  autoRolloverToggle: string
  bondRateLabel: string
  bondTermLabel: string
  bondTermLabels: Record<BondTermYears, string>
  bondModeLabel: string
  bondModeLabels: Record<BondPaymentMode, string>
  sectionMarketTitle: string
  mmfYieldLowLabel: string
  mmfYieldLabel: string
  mmfYieldHighLabel: string
  mmfRangeHint: string
  wmpRateLabel: string
  wmpSubFeeLabel: string
  wmpMgmtFeeLabel: string
  wmpNetHint: (netRate: string) => string
  productNames: Record<InvestmentProductId, string>
  productShortNames: Record<InvestmentProductId, string>
  productDesc: Record<InvestmentProductId, string>
  liquidityLabels: Record<'high' | 'medium' | 'low', string>
  kpiBestProduct: string
  kpiBestYield: string
  kpiRealReturn: string
  kpiBestRealLabel: string
  kpiCrossoverHint: string
  kpiAdvantageSub: (second: string, diff: string) => string
  kpiVsInflationSub: (inf: string, realRate: string) => string
  kpiNegativeRealBadge: string
  kpiPositiveRealBadge: string
  conclusionTitle: string
  getConclusion: (res: SavingsComparisonResult) => {
    level: 'success' | 'warning'
    headline: string
    bullets: string[]
  }
  comparisonTitle: string
  comparisonSubtitle: string
  colProduct: string
  colGrossEnding: string
  colFeeCost: string
  colTaxAmount: string
  colAfterTaxProfit: string
  colAfterTaxEnding: string
  colEqYield: string
  colRealProfit: string
  badgeBest: string
  badgeEarlyExit: string
  badgeNegativeReal: string
  badgeNegativeNominal: string
  mmfRangeSub: (low: string, high: string) => string
  crossoverTitle: string
  crossoverSubtitle: string
  beWmpVsMmf: string
  beWmpVsDeposit: string
  beDepositVsBond: string
  beWmpMonth: string
  beBondMonth: string
  beLockedMonth: string
  notReached: string
  monthUnit: (m: number) => string
  sensitivityTitle: string
  sensitivitySubtitle: string
  colHorizon: string
  colWinner: string
  chartTitle: string
  chartSubtitle: string
  chartModeHorizon: string
  chartModeLongTerm: string
  chartValueNominal: string
  chartValueReal: string
  chartAriaLabel: string
  chartYearTick: (yr: number) => string
  chartMonthTick: (m: number) => string
  chartPrincipalRef: string
  principlesTitle: string
  principles: string[]
  disclaimer: string
  errorTitle: string
  errorMap: Record<SavingsComparisonErrorCode, string>
  buildReport: (res: SavingsComparisonResult) => string
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    presetsTitle: '快捷情景预设',
    presetLabels: {
      short_term_mmf: { title: '短期货币基金最优', subtitle: '3 个月闲钱 · 灵活性优先且避开定存/国债提前支取折损' },
      long_term_bond: { title: '长期国债反超定存', subtitle: '5 年期 · 20 万 · 国债票面 2.50% 按年复利领先定存' },
      high_fee_wmp: { title: '高费率理财被吃掉收益', subtitle: '预期 2.8% 但 1.5% 认购+1.5% 管理费导致实际亏损' },
      inflation_erosion: { title: '通胀侵蚀实际收益为负', subtitle: '通胀率 3.5% · 四种稳健工具均跑输通胀' },
      crossover_check: { title: '临界点交叉验证', subtitle: '12 个月 · 测算理财反超货基的费率/期限拐点' },
      tax_impact: { title: '利息税口径对比', subtitle: '20% 试算税率 · 国债与定存免税口径优势凸显' },
    },
    resetBtn: '恢复默认',
    clearBtn: '清空输入',
    copyReport: '复制对比报告',
    sectionBaseTitle: '1. 本金、期限与税费/通胀口径',
    principalLabel: '投入本金（元）',
    termLabel: '投资期限',
    unitMonths: '个月',
    unitYears: '年',
    quickTermLabel: '常用期限',
    taxRateLabel: '个人所得税率（%）',
    taxPolicyLabel: '利息税口径说明',
    taxPolicyOptions: {
      exempt_deposit_bond: {
        label: '现行参考口径（定存/国债免税）',
        desc: '个人储蓄存款与国债利息免征个税，仅货币基金/银行理财按所填税率试算',
      },
      uniform: {
        label: '统一利息税试算口径',
        desc: '四种方式的正收益统一按所填税率扣除，便于横向税后对比或境外口径试算',
      },
    },
    taxPolicyNote:
      '口径说明：中国现行税法对个人储蓄存款及储蓄国债利息免征个人所得税；公募货币基金分红通常暂免个税；银行理财以产品净值层面增值税为主。默认税率 0%，如需模拟含税对比可填入 20% 并选择口径。',
    inflationLabel: '预期年通胀率（%）',
    liquidityRuleToggle: '模拟实际存期与提前支取规则（不满整期按活期/国债提前兑取折损计）',
    liquidityRuleHint: '关闭则切换为“纯利率理论对比模式”，忽略未到期提前支取扣息',
    sectionLockedTitle: '2. 定期存款与储蓄国债参数',
    depositTierLabel: '定存存期档位（点选带入参考年利率）',
    depositTierLabels: {
      '3m': '3个月',
      '6m': '6个月',
      '1y': '1年期',
      '2y': '2年期',
      '3y': '3年期',
      '5y': '5年期',
    },
    depositRateLabel: '定期存款年利率（%）',
    demandRateLabel: '活期基准年利率（%）',
    autoRolloverToggle: '定存到期自动本息滚存',
    bondRateLabel: '储蓄国债票面年利率（%）',
    bondTermLabel: '国债发行期限',
    bondTermLabels: { 3: '3 年期', 5: '5 年期' },
    bondModeLabel: '国债付息方式',
    bondModeLabels: {
      electronic: '电子式（按年付息再投复利）',
      certificate: '凭证式（到期一次还本付息单利）',
    },
    sectionMarketTitle: '3. 货币基金与银行理财参数',
    mmfYieldLowLabel: '货基七日年化下限（%）',
    mmfYieldLabel: '货基七日年化基准（%）',
    mmfYieldHighLabel: '货基七日年化上限（%）',
    mmfRangeHint: '支持波动区间测算，按日复利滚动（无申购赎回费，T+0/T+1 高流动性）',
    wmpRateLabel: '银行理财预期年化（%）',
    wmpSubFeeLabel: '认购 / 申购费率（%）',
    wmpMgmtFeeLabel: '年化管理与托管费率（%）',
    wmpNetHint: net => `扣年化管理费后净预期年化约 ${net}%（另需扣除前端认购费）`,
    productNames: {
      deposit: '定期存款',
      bond: '储蓄国债',
      mmf: '货币基金',
      wmp: '银行理财',
    },
    productShortNames: {
      deposit: '定期存款',
      bond: '储蓄国债',
      mmf: '货币基金',
      wmp: '银行理财',
    },
    productDesc: {
      deposit: '保本保息，整存整取到期滚存，未到期支取按活期计',
      bond: '国家信用背书，票面锁定中长期，提前兑取按档扣息',
      mmf: '按日计息随存随取，零申赎费，收益率随市场波动',
      wmp: '净值型非保本产品，需扣除前端认购费与年化管理费',
    },
    liquidityLabels: {
      high: '高流动性 (T+0/T+1)',
      medium: '中流动性 (封闭/定存)',
      low: '锁定中长期 (提前扣息)',
    },
    kpiBestProduct: '税后到期净收益最高',
    kpiBestYield: '最优等效年化收益率',
    kpiRealReturn: '通胀后实际购买力收益',
    kpiBestRealLabel: '最抗通胀方式',
    kpiCrossoverHint: '方案临界点提示',
    kpiAdvantageSub: (second, diff) => `比第二名（${second}）多赚 ¥${diff}`,
    kpiVsInflationSub: (inf, realRate) => `相对 ${inf} 通胀 · 实际年化 ${realRate}`,
    kpiNegativeRealBadge: '跑输通胀（购买力缩水）',
    kpiPositiveRealBadge: '跑赢通胀（实际正收益）',
    conclusionTitle: '综合结论与配置建议',
    getConclusion: res => {
      const best = res.products[res.bestProductId]
      const second = res.products[res.secondBestProductId]
      const names: Record<InvestmentProductId, string> = {
        deposit: '定期存款',
        bond: '储蓄国债',
        mmf: '货币基金',
        wmp: '银行理财',
      }
      const bullets: string[] = []
      const level: 'success' | 'warning' =
        res.allNegativeRealReturn || res.wmpEatenByFees ? 'warning' : 'success'

      const headline = `当前 ${res.input.totalMonths} 个月期限下，${names[best.id]}税后净收益最高（¥${formatMoney(best.afterTaxProfit)}，等效年化 ${formatPct(best.equivalentAnnualYieldPercent)}）`

      bullets.push(
        `比第二名 ${names[second.id]}（¥${formatMoney(second.afterTaxProfit)}）多赚 ¥${formatMoney(res.advantageOverSecond)}；货币基金按波动区间 [${formatPct(res.input.mmfYieldLowPercent)} ~ ${formatPct(res.input.mmfYieldHighPercent)}] 测算收益区间为 ¥${formatMoney(res.products.mmf.rangeLowAfterTaxProfit ?? 0)} ~ ¥${formatMoney(res.products.mmf.rangeHighAfterTaxProfit ?? 0)}。`
      )

      if (res.wmpEatenByFees) {
        bullets.push(
          `费率侵蚀预警：银行理财表面预期年化 ${formatPct(res.input.wmpRatePercent)}，但扣除认购费 ${formatPct(res.input.wmpSubscriptionFeePercent)} 与年化管理费 ${formatPct(res.input.wmpManagementFeePercent)}（总费用损耗 ¥${formatMoney(res.products.wmp.feeCost)}）后，税后净收益降至 ¥${formatMoney(res.products.wmp.afterTaxProfit)}。`
        )
      }

      if (res.allNegativeRealReturn) {
        bullets.push(
          `购买力缩水预警：在 ${formatPct(res.input.inflationRatePercent)} 预期通胀下，四种稳健方式的实际购买力收益均为负（最优实际收益 ${formatSignedMoney(best.realProfit)}），仅适合作为流动性与安全垫配置。`
        )
      } else if (res.anyNegativeRealReturn) {
        bullets.push(
          `部分方式跑输 ${formatPct(res.input.inflationRatePercent)} 通胀；抗通胀最优为 ${names[res.bestRealProductId]}，扣除通胀后实际购买力净增 ${formatSignedMoney(res.products[res.bestRealProductId].realProfit)}。`
        )
      } else {
        bullets.push(
          `扣除 ${formatPct(res.input.inflationRatePercent)} 通胀后，${names[res.bestRealProductId]}实际购买力增值为 ${formatSignedMoney(res.products[res.bestRealProductId].realProfit)}（实际年化 ${formatPct(res.products[res.bestRealProductId].realAnnualYieldPercent)}）。`
        )
      }

      if (res.input.totalMonths < 12 && res.bestProductId === 'mmf') {
        bullets.push('短期闲钱（<1年）建议优先配置货币基金，兼顾 T+0/T+1 流动性并避免定存或国债提前支取扣息损失。')
      }

      return { level, headline, bullets }
    },
    comparisonTitle: '四种方式到期收益与税后实际收益对比',
    comparisonSubtitle: '同一本金与投资期限下的税前毛收益、费率损耗、利息税、税后净收益与通胀折算购买力横向对比',
    colProduct: '理财方式',
    colGrossEnding: '税前到期本息',
    colFeeCost: '费率/提前损耗',
    colTaxAmount: '利息税',
    colAfterTaxProfit: '税后净收益',
    colAfterTaxEnding: '税后本息总额',
    colEqYield: '等效年化',
    colRealProfit: '扣通胀实际收益',
    badgeBest: '税后最优',
    badgeEarlyExit: '触发提前支取规则',
    badgeNegativeReal: '实际收益为负',
    badgeNegativeNominal: '本金亏损',
    mmfRangeSub: (low, high) => `波动区间: ¥${low} ~ ¥${high}`,
    crossoverTitle: '方案优劣临界点与期限敏感度',
    crossoverSubtitle: '测算费率/利率变动与持有期限变化对最优方案切换的边界点',
    beWmpVsMmf: '理财赶超货基所需最低预期年化',
    beWmpVsDeposit: '理财赶超定存所需最低预期年化',
    beDepositVsBond: '定存赶超国债所需最低年利率',
    beWmpMonth: '理财耗时多久反超货币基金',
    beBondMonth: '国债耗时多久反超定期存款',
    beLockedMonth: '固收锁定产品反超货基最短期限',
    notReached: '当前参数下 20 年内未反超 / 超出上限',
    monthUnit: m => (m >= 12 && m % 12 === 0 ? `${m} 个月（${m / 12} 年）` : `${m} 个月`),
    sensitivityTitle: '不同持有期限下的税后净收益敏感度对照',
    sensitivitySubtitle: '观察随持有期限拉长，货币基金、银行理财、定期存款与储蓄国债的优劣切换',
    colHorizon: '持有期限',
    colWinner: '最优推荐',
    chartTitle: '复利滚动再投收益曲线',
    chartSubtitle: '直观对比四种方式在持有期内及长期到期自动滚动再投的资产增长轨迹',
    chartModeHorizon: '当前期限内走势',
    chartModeLongTerm: '1–10 年长期复利滚动曲线',
    chartValueNominal: '名义税后本息',
    chartValueReal: '扣通胀实际购买力',
    chartAriaLabel: '存款理财复利滚动收益对比折线图',
    chartYearTick: yr => `第${yr}年`,
    chartMonthTick: m => `${m}月`,
    chartPrincipalRef: '初始本金线',
    principlesTitle: '稳健配置决策要点',
    principles: [
      '短期闲钱（1–6 个月或随时要用）选货币基金重流动性，避免定期存款或储蓄国债未到期支取按活期计息或扣除违约天数利息；',
      '中长期锁定资金（3–5 年确定不动用）优先对比储蓄国债与大额/定期存款，电子式国债按年付息再投在长期复利下往往具备优势；',
      '银行理财先看费率再看预期收益：前端认购费 + 年化管理费在短期限内会显著拉低实际年化，甚至导致净收益为负；且理财产品非保本，实际收益存在波动。',
    ],
    disclaimer:
      '免责声明：本计算器测算结果仅供参考，所有利率、七日年化、预期收益率及通胀率均为假设参数，不代表实际产品保本承诺，亦不构成任何投资建议。实际收益及税费规则请以银行、基金公司或官方发行公告为准。',
    errorTitle: '输入参数存在错误，请检查修正：',
    errorMap: {
      empty_principal: '请输入投入本金。',
      invalid_principal: '投入本金必须为大于 0 的有效数字。',
      principal_out_of_range: `投入本金不能超过 ${MAX_PRINCIPAL.toLocaleString('en-US')}。`,
      empty_term: '请输入投资期限。',
      invalid_term: '投资期限必须能折算为大于 0 的整数个月（例如 1–360 个月或 1–30 年）。',
      term_out_of_range: '投资期限需在 1 个月至 30 年（1–360 个月）之间。',
      empty_deposit_rate: '请输入定期存款年利率。',
      invalid_deposit_rate: '定期存款年利率必须为大于等于 0 的有效数字。',
      deposit_rate_out_of_range: `定期存款年利率不能超过 ${MAX_RATE_PERCENT}%。`,
      empty_demand_rate: '请输入活期基准年利率。',
      invalid_demand_rate: '活期基准年利率必须为大于等于 0 的有效数字。',
      demand_rate_out_of_range: `活期基准年利率不能超过 ${MAX_RATE_PERCENT}%。`,
      empty_bond_rate: '请输入储蓄国债票面利率。',
      invalid_bond_rate: '储蓄国债票面利率必须为大于等于 0 的有效数字。',
      bond_rate_out_of_range: `储蓄国债票面利率不能超过 ${MAX_RATE_PERCENT}%。`,
      empty_mmf_yield: '请完整填写货币基金七日年化下限、基准与上限。',
      invalid_mmf_yield: '货币基金七日年化必须为大于等于 0 的有效数字。',
      mmf_yield_out_of_range: `货币基金七日年化不能超过 ${MAX_RATE_PERCENT}%。`,
      mmf_range_inverted: '货币基金收益率区间顺序有误：需满足 下限 ≤ 基准 ≤ 上限。',
      empty_wmp_rate: '请输入银行理财预期年化收益率。',
      invalid_wmp_rate: '银行理财预期年化必须为大于等于 0 的有效数字。',
      wmp_rate_out_of_range: `银行理财预期年化不能超过 ${MAX_RATE_PERCENT}%。`,
      empty_wmp_sub_fee: '请输入银行理财认购费率。',
      invalid_wmp_sub_fee: '银行理财认购费率必须为大于等于 0 的有效数字。',
      wmp_sub_fee_out_of_range: `银行理财认购费率不能超过 ${MAX_FEE_PERCENT}%。`,
      empty_wmp_mgmt_fee: '请输入银行理财年化管理费率。',
      invalid_wmp_mgmt_fee: '银行理财年化管理费率必须为大于等于 0 的有效数字。',
      wmp_mgmt_fee_out_of_range: `银行理财年化管理费率不能超过 ${MAX_FEE_PERCENT}%。`,
      empty_tax_rate: '请输入个人所得税率。',
      invalid_tax_rate: '个人所得税率必须为大于等于 0 的有效数字。',
      tax_rate_out_of_range: `个人所得税率不能超过 ${MAX_TAX_RATE_PERCENT}%。`,
      empty_inflation_rate: '请输入预期年通胀率。',
      invalid_inflation_rate: '预期年通胀率必须为大于等于 0 的有效数字。',
      inflation_rate_out_of_range: `预期年通胀率不能超过 ${MAX_INFLATION_PERCENT}%。`,
    },
    buildReport: res => {
      const names: Record<InvestmentProductId, string> = {
        deposit: '定期存款',
        bond: '储蓄国债',
        mmf: '货币基金',
        wmp: '银行理财',
      }
      const lines = [
        '【存款与稳健理财收益对比报告】',
        `本金：¥${formatMoney(res.input.principal)} | 期限：${res.input.totalMonths} 个月（${(res.input.totalMonths / 12).toFixed(2)} 年）`,
        `个税率：${res.input.incomeTaxRatePercent}%（${res.input.taxPolicyMode === 'exempt_deposit_bond' ? '定存/国债免税口径' : '统一税率口径'}） | 预期通胀：${res.input.inflationRatePercent}%`,
        `最优推荐：${names[res.bestProductId]}（税后净收益 ¥${formatMoney(res.products[res.bestProductId].afterTaxProfit)}，等效年化 ${formatPct(res.products[res.bestProductId].equivalentAnnualYieldPercent)}）`,
        '--- 各方案明细 ---',
        ...res.productList.map(
          item =>
            `${names[item.id]}：税后净收益 ¥${formatMoney(item.afterTaxProfit)} | 税后本息 ¥${formatMoney(item.afterTaxEndingAmount)} | 等效年化 ${formatPct(item.equivalentAnnualYieldPercent)} | 扣通胀实际收益 ${formatSignedMoney(item.realProfit)}`
        ),
        '注：结果仅供参考，收益率均为假设，不构成投资建议。',
      ]
      return lines.join('\n')
    },
  },
  'en-US': {
    presetsTitle: 'Scenario Presets',
    presetLabels: {
      short_term_mmf: { title: 'Short-Term MMF Wins', subtitle: '3-month cash · high liquidity, avoids early-exit penalties' },
      long_term_bond: { title: 'Long-Term Bond Overtakes', subtitle: '5-year · 200k · 2.50% annual compound bond beats deposit' },
      high_fee_wmp: { title: 'Fees Erode WMP Return', subtitle: '2.8% expected yield minus 1.5% sub + 1.5% mgmt fee turns negative' },
      inflation_erosion: { title: 'Negative Real Return', subtitle: '3.5% inflation erodes purchasing power across all 4 options' },
      crossover_check: { title: 'Crossover Verification', subtitle: '12-month · inspect WMP rate/term breakeven vs MMF' },
      tax_impact: { title: 'Tax Policy Comparison', subtitle: '20% tax simulation · tax-exempt bond & deposit stand out' },
    },
    resetBtn: 'Reset Defaults',
    clearBtn: 'Clear Inputs',
    copyReport: 'Copy Report',
    sectionBaseTitle: '1. Principal, Horizon, Tax & Inflation',
    principalLabel: 'Principal Amount',
    termLabel: 'Investment Horizon',
    unitMonths: 'Months',
    unitYears: 'Years',
    quickTermLabel: 'Quick Horizons',
    taxRateLabel: 'Personal Income Tax Rate (%)',
    taxPolicyLabel: 'Interest Tax Rule',
    taxPolicyOptions: {
      exempt_deposit_bond: {
        label: 'Exempt Deposits & Treasury Bonds (CN Reference)',
        desc: 'Personal bank deposits and savings treasury bonds are tax-exempt; tax applies to MMF/WMP',
      },
      uniform: {
        label: 'Uniform Tax Across All 4',
        desc: 'Apply the entered tax rate uniformly to positive gains on all four instruments',
      },
    },
    taxPolicyNote:
      'Tax Note: Under current Chinese tax rules, personal bank deposit interest and treasury bond interest are exempt from IIT; public MMFs are generally exempt for individuals. Default is 0%; enter 20% to simulate taxable scenarios.',
    inflationLabel: 'Expected Annual Inflation (%)',
    liquidityRuleToggle: 'Simulate lock-up & early withdrawal rules (penalty/demand rate if redeemed early)',
    liquidityRuleHint: 'Turn off for pure theoretical rate comparison without early-exit penalties',
    sectionLockedTitle: '2. Fixed Deposit & Treasury Bond',
    depositTierLabel: 'Deposit Term Tier (click to fill reference rate)',
    depositTierLabels: {
      '3m': '3M',
      '6m': '6M',
      '1y': '1Y',
      '2y': '2Y',
      '3y': '3Y',
      '5y': '5Y',
    },
    depositRateLabel: 'Fixed Deposit Annual Rate (%)',
    demandRateLabel: 'Demand Deposit Rate (%)',
    autoRolloverToggle: 'Auto-rollover principal & interest at deposit maturity',
    bondRateLabel: 'Treasury Bond Coupon Rate (%)',
    bondTermLabel: 'Bond Issuance Term',
    bondTermLabels: { 3: '3 Years', 5: '5 Years' },
    bondModeLabel: 'Bond Coupon Mode',
    bondModeLabels: {
      electronic: 'Electronic (Annual coupon reinvested)',
      certificate: 'Certificate (Simple interest at maturity)',
    },
    sectionMarketTitle: '3. Money Market Fund & Bank Wealth Management',
    mmfYieldLowLabel: 'MMF 7-Day Yield Low (%)',
    mmfYieldLabel: 'MMF 7-Day Yield Base (%)',
    mmfYieldHighLabel: 'MMF 7-Day Yield High (%)',
    mmfRangeHint: 'Supports yield fluctuation range, compounded daily with zero subscription/redemption fee',
    wmpRateLabel: 'Bank WMP Expected Yield (%)',
    wmpSubFeeLabel: 'Subscription Fee (%)',
    wmpMgmtFeeLabel: 'Annual Management Fee (%)',
    wmpNetHint: net => `Net yield after annual management fee is ~${net}% (plus front-end subscription fee)`,
    productNames: {
      deposit: 'Fixed Deposit',
      bond: 'Treasury Bond',
      mmf: 'Money Market Fund',
      wmp: 'Bank Wealth Mgmt',
    },
    productShortNames: {
      deposit: 'Fixed Deposit',
      bond: 'Treasury Bond',
      mmf: 'MMF',
      wmp: 'Bank WMP',
    },
    productDesc: {
      deposit: 'Principal & interest guaranteed; early withdrawal reverts to demand rate',
      bond: 'Sovereign-backed mid/long-term lock; early redemption deducts penalty days',
      mmf: 'Daily compounding, T+0/T+1 liquidity, zero fee, fluctuating 7-day yield',
      wmp: 'NAV-based non-guaranteed product; subject to subscription & management fees',
    },
    liquidityLabels: {
      high: 'High Liquidity (T+0/T+1)',
      medium: 'Medium (Term / Lock-up)',
      low: 'Locked (Early-exit penalty)',
    },
    kpiBestProduct: 'Highest After-Tax Gain',
    kpiBestYield: 'Best Equivalent Annual Yield',
    kpiRealReturn: 'Inflation-Adjusted Real Gain',
    kpiBestRealLabel: 'Best Inflation Hedge',
    kpiCrossoverHint: 'Crossover Threshold',
    kpiAdvantageSub: (second, diff) => `+¥${diff} over #2 (${second})`,
    kpiVsInflationSub: (inf, realRate) => `vs ${inf} inflation · Real CAGR ${realRate}`,
    kpiNegativeRealBadge: 'Below inflation (purchasing power loss)',
    kpiPositiveRealBadge: 'Beats inflation (real gain)',
    conclusionTitle: 'Summary & Allocation Advice',
    getConclusion: res => {
      const best = res.products[res.bestProductId]
      const second = res.products[res.secondBestProductId]
      const names: Record<InvestmentProductId, string> = {
        deposit: 'Fixed Deposit',
        bond: 'Treasury Bond',
        mmf: 'Money Market Fund',
        wmp: 'Bank WMP',
      }
      const bullets: string[] = []
      const level: 'success' | 'warning' =
        res.allNegativeRealReturn || res.wmpEatenByFees ? 'warning' : 'success'

      const headline = `Over ${res.input.totalMonths} months, ${names[best.id]} delivers the highest after-tax gain (¥${formatMoney(best.afterTaxProfit)}, equiv. ${formatPct(best.equivalentAnnualYieldPercent)} p.a.)`

      bullets.push(
        `Outperforms runner-up ${names[second.id]} (¥${formatMoney(second.afterTaxProfit)}) by ¥${formatMoney(res.advantageOverSecond)}. MMF return ranges from ¥${formatMoney(res.products.mmf.rangeLowAfterTaxProfit ?? 0)} to ¥${formatMoney(res.products.mmf.rangeHighAfterTaxProfit ?? 0)} across [${formatPct(res.input.mmfYieldLowPercent)} – ${formatPct(res.input.mmfYieldHighPercent)}].`
      )

      if (res.wmpEatenByFees) {
        bullets.push(
          `Fee Drag Alert: Despite ${formatPct(res.input.wmpRatePercent)} headline yield, subscription (${formatPct(res.input.wmpSubscriptionFeePercent)}) and management (${formatPct(res.input.wmpManagementFeePercent)}) fees cost ¥${formatMoney(res.products.wmp.feeCost)}, leaving after-tax net gain at ¥${formatMoney(res.products.wmp.afterTaxProfit)}.`
        )
      }

      if (res.allNegativeRealReturn) {
        bullets.push(
          `Inflation Alert: At ${formatPct(res.input.inflationRatePercent)} inflation, all four conservative options show negative real purchasing power gain (best real gain: ${formatSignedMoney(best.realProfit)}).`
        )
      } else if (res.anyNegativeRealReturn) {
        bullets.push(
          `Some options trail ${formatPct(res.input.inflationRatePercent)} inflation; ${names[res.bestRealProductId]} holds purchasing power best (${formatSignedMoney(res.products[res.bestRealProductId].realProfit)}).`
        )
      } else {
        bullets.push(
          `After ${formatPct(res.input.inflationRatePercent)} inflation, ${names[res.bestRealProductId]} adds ${formatSignedMoney(res.products[res.bestRealProductId].realProfit)} in real purchasing power (real yield ${formatPct(res.products[res.bestRealProductId].realAnnualYieldPercent)}).`
        )
      }

      return { level, headline, bullets }
    },
    comparisonTitle: 'Maturity & After-Tax Comparison Across 4 Instruments',
    comparisonSubtitle: 'Side-by-side gross maturity, fee drag, tax, after-tax net gain, equivalent CAGR, and real purchasing power gain',
    colProduct: 'Instrument',
    colGrossEnding: 'Gross Maturity',
    colFeeCost: 'Fees / Penalty',
    colTaxAmount: 'Tax',
    colAfterTaxProfit: 'After-Tax Gain',
    colAfterTaxEnding: 'After-Tax Total',
    colEqYield: 'Equiv. CAGR',
    colRealProfit: 'Real Gain (Post-Inflation)',
    badgeBest: 'Best After-Tax',
    badgeEarlyExit: 'Early-Exit Rule Applied',
    badgeNegativeReal: 'Negative Real Gain',
    badgeNegativeNominal: 'Net Loss',
    mmfRangeSub: (low, high) => `Range: ¥${low} ~ ¥${high}`,
    crossoverTitle: 'Crossover Breakeven Points & Horizon Sensitivity',
    crossoverSubtitle: 'Exact rate and holding-period thresholds where the optimal choice flips',
    beWmpVsMmf: 'Min. WMP Yield to Beat MMF',
    beWmpVsDeposit: 'Min. WMP Yield to Beat Deposit',
    beDepositVsBond: 'Min. Deposit Rate to Beat Bond',
    beWmpMonth: 'Months for WMP to Overtake MMF',
    beBondMonth: 'Months for Bond to Overtake Deposit',
    beLockedMonth: 'Shortest Horizon Where Locked Beats MMF',
    notReached: 'Not overtaken within 20 years / out of range',
    monthUnit: m => (m >= 12 && m % 12 === 0 ? `${m} mo (${m / 12} yr)` : `${m} mo`),
    sensitivityTitle: 'After-Tax Net Gain Across Holding Horizons',
    sensitivitySubtitle: 'See how the winning instrument shifts from short-term cash to long-term lock-in',
    colHorizon: 'Horizon',
    colWinner: 'Best Option',
    chartTitle: 'Rollover Compounding Growth Curve',
    chartSubtitle: 'Compare asset growth over your horizon and across multi-year rollover compounding',
    chartModeHorizon: 'Selected Horizon Curve',
    chartModeLongTerm: '1–10+ Year Rollover Curve',
    chartValueNominal: 'Nominal After-Tax',
    chartValueReal: 'Real Purchasing Power',
    chartAriaLabel: 'Savings and investment rollover compounding growth chart',
    chartYearTick: yr => `Y${yr}`,
    chartMonthTick: m => `${m}M`,
    chartPrincipalRef: 'Initial Principal',
    principlesTitle: 'Key Decision Guidelines',
    principles: [
      'Short-term cash: Prefer Money Market Funds for high liquidity and to avoid early-withdrawal penalties on deposits or bonds.',
      'Mid-to-long-term lock-in: Compare Treasury Bonds and Fixed Deposits; annual-coupon electronic bonds compound well over 3–5+ years.',
      'Bank Wealth Management: Check subscription and management fees before headline expected yields—high fees can erase returns over short terms, and NAV products are non-guaranteed.',
    ],
    disclaimer:
      'Disclaimer: Results are for reference only. All interest rates, 7-day yields, expected returns, and inflation rates are hypothetical assumptions and do not constitute investment advice.',
    errorTitle: 'Please fix the following input errors:',
    errorMap: {
      empty_principal: 'Please enter a principal amount.',
      invalid_principal: 'Principal must be a valid positive number.',
      principal_out_of_range: `Principal cannot exceed ${MAX_PRINCIPAL.toLocaleString('en-US')}.`,
      empty_term: 'Please enter an investment horizon.',
      invalid_term: 'Horizon must resolve to a positive integer number of months (1–360 months).',
      term_out_of_range: 'Horizon must be between 1 month and 30 years (1–360 months).',
      empty_deposit_rate: 'Please enter a fixed deposit rate.',
      invalid_deposit_rate: 'Fixed deposit rate must be >= 0.',
      deposit_rate_out_of_range: `Fixed deposit rate cannot exceed ${MAX_RATE_PERCENT}%.`,
      empty_demand_rate: 'Please enter a demand deposit rate.',
      invalid_demand_rate: 'Demand deposit rate must be >= 0.',
      demand_rate_out_of_range: `Demand deposit rate cannot exceed ${MAX_RATE_PERCENT}%.`,
      empty_bond_rate: 'Please enter a treasury bond coupon rate.',
      invalid_bond_rate: 'Treasury bond rate must be >= 0.',
      bond_rate_out_of_range: `Treasury bond rate cannot exceed ${MAX_RATE_PERCENT}%.`,
      empty_mmf_yield: 'Please enter MMF low, base, and high yields.',
      invalid_mmf_yield: 'MMF yields must be >= 0.',
      mmf_yield_out_of_range: `MMF yields cannot exceed ${MAX_RATE_PERCENT}%.`,
      mmf_range_inverted: 'MMF yield range must satisfy: Low <= Base <= High.',
      empty_wmp_rate: 'Please enter WMP expected annual yield.',
      invalid_wmp_rate: 'WMP expected yield must be >= 0.',
      wmp_rate_out_of_range: `WMP expected yield cannot exceed ${MAX_RATE_PERCENT}%.`,
      empty_wmp_sub_fee: 'Please enter WMP subscription fee rate.',
      invalid_wmp_sub_fee: 'WMP subscription fee must be >= 0.',
      wmp_sub_fee_out_of_range: `WMP subscription fee cannot exceed ${MAX_FEE_PERCENT}%.`,
      empty_wmp_mgmt_fee: 'Please enter WMP management fee rate.',
      invalid_wmp_mgmt_fee: 'WMP management fee must be >= 0.',
      wmp_mgmt_fee_out_of_range: `WMP management fee cannot exceed ${MAX_FEE_PERCENT}%.`,
      empty_tax_rate: 'Please enter personal income tax rate.',
      invalid_tax_rate: 'Tax rate must be >= 0.',
      tax_rate_out_of_range: `Tax rate cannot exceed ${MAX_TAX_RATE_PERCENT}%.`,
      empty_inflation_rate: 'Please enter expected inflation rate.',
      invalid_inflation_rate: 'Inflation rate must be >= 0.',
      inflation_rate_out_of_range: `Inflation rate cannot exceed ${MAX_INFLATION_PERCENT}%.`,
    },
    buildReport: res => {
      const names: Record<InvestmentProductId, string> = {
        deposit: 'Fixed Deposit',
        bond: 'Treasury Bond',
        mmf: 'Money Market Fund',
        wmp: 'Bank WMP',
      }
      return [
        '[Savings & Conservative Investment Comparison]',
        `Principal: ¥${formatMoney(res.input.principal)} | Horizon: ${res.input.totalMonths} mo | Tax: ${res.input.incomeTaxRatePercent}% | Inflation: ${res.input.inflationRatePercent}%`,
        `Best Option: ${names[res.bestProductId]} (After-tax gain ¥${formatMoney(res.products[res.bestProductId].afterTaxProfit)}, Equiv. CAGR ${formatPct(res.products[res.bestProductId].equivalentAnnualYieldPercent)})`,
        ...res.productList.map(
          item =>
            `${names[item.id]}: Net ¥${formatMoney(item.afterTaxProfit)} | Total ¥${formatMoney(item.afterTaxEndingAmount)} | CAGR ${formatPct(item.equivalentAnnualYieldPercent)} | Real ${formatSignedMoney(item.realProfit)}`
        ),
        'Note: Hypothetical yields for reference only; not investment advice.',
      ].join('\n')
    },
  },
  'ja-JP': {
    presetsTitle: 'シナリオプリセット',
    presetLabels: {
      short_term_mmf: { title: '短期はMMFが最適', subtitle: '3ヶ月運用・高流動性で定期/国債の中途解約ペナルティを回避' },
      long_term_bond: { title: '長期は国債が定期を上回る', subtitle: '5年・20万円・年2.50%複利の国債が定期預金を上回る' },
      high_fee_wmp: { title: '高手数料で利回りが目減り', subtitle: '期待利回り2.8%でも購入1.5%+管理1.5%で実質マイナス' },
      inflation_erosion: { title: 'インフレ負け（実質マイナス）', subtitle: 'インフレ率3.5%で4商品すべて実質購買力が目減り' },
      crossover_check: { title: '損益分岐点の検証', subtitle: '12ヶ月・銀行理財がMMFを上回る利回り/期間を確認' },
      tax_impact: { title: '税制区分の比較', subtitle: '税率20%試算・定期預金/国債の非課税メリットを確認' },
    },
    resetBtn: '初期値に戻す',
    clearBtn: '入力をクリア',
    copyReport: 'レポートをコピー',
    sectionBaseTitle: '1. 元本・運用期間・税率・インフレ前提',
    principalLabel: '投資元本',
    termLabel: '運用期間',
    unitMonths: 'ヶ月',
    unitYears: '年',
    quickTermLabel: 'よく使う期間',
    taxRateLabel: '所得税率（%）',
    taxPolicyLabel: '利子課税の区分',
    taxPolicyOptions: {
      exempt_deposit_bond: {
        label: '預金・国債非課税（参考区分）',
        desc: '個人定期預金と貯蓄国債の利子を非課税とし、MMF・理財商品のみ入力税率を適用',
      },
      uniform: {
        label: '4商品一律課税シミュレーション',
        desc: '4商品すべてのプラス収益に同じ税率を適用して税引後を比較',
      },
    },
    taxPolicyNote:
      '税制注記：デフォルト税率は0%です。20%などを入力すると、一律課税または預金・国債非課税区分の違いを試算できます。',
    inflationLabel: '想定年インフレ率（%）',
    liquidityRuleToggle: '満期前解約・流動性ルールを反映する（定期は普通預金金利、国債は中途換金控除）',
    liquidityRuleHint: 'オフにすると中途解約控除なしの純粋な金利比較になります',
    sectionLockedTitle: '2. 定期預金・個人向け/貯蓄国債',
    depositTierLabel: '定期預金の預入期間（クリックで参考金利を反映）',
    depositTierLabels: {
      '3m': '3ヶ月',
      '6m': '6ヶ月',
      '1y': '1年',
      '2y': '2年',
      '3y': '3年',
      '5y': '5年',
    },
    depositRateLabel: '定期預金年利率（%）',
    demandRateLabel: '普通預金金利（%）',
    autoRolloverToggle: '定期預金の満期自動継続（元利継続）',
    bondRateLabel: '国債表面利率（%）',
    bondTermLabel: '国債の満期年限',
    bondTermLabels: { 3: '3年債', 5: '5年債' },
    bondModeLabel: '国債の利払い方式',
    bondModeLabels: {
      electronic: '電子式（年1回利払い・再投資複利）',
      certificate: '証書式（満期一括単利）',
    },
    sectionMarketTitle: '3. MMF（貨幣基金）・銀行理財商品',
    mmfYieldLowLabel: 'MMF 7日年換算下限（%）',
    mmfYieldLabel: 'MMF 7日年換算基準（%）',
    mmfYieldHighLabel: 'MMF 7日年換算上限（%）',
    mmfRangeHint: '変動レンジ対応・日次複利・購入解約手数料ゼロ',
    wmpRateLabel: '銀行理財 期待年利（%）',
    wmpSubFeeLabel: '購入時手数料（%）',
    wmpMgmtFeeLabel: '年間管理・信託報酬（%）',
    wmpNetHint: net => `管理報酬控除後の実質期待年利は約 ${net}%（別途購入手数料あり）`,
    productNames: {
      deposit: '定期預金',
      bond: '貯蓄国債',
      mmf: 'MMF（貨幣基金）',
      wmp: '銀行理財商品',
    },
    productShortNames: {
      deposit: '定期預金',
      bond: '貯蓄国債',
      mmf: 'MMF',
      wmp: '銀行理財',
    },
    productDesc: {
      deposit: '元本保証、満期自動継続、満期前解約は普通預金金利を適用',
      bond: '国債信用、中長期固定、満期前換金は所定日数の利子控除あり',
      mmf: '日次複利・随時解約可・手数料無料、利回りは市場で変動',
      wmp: '実績配当型（非元本保証）、購入手数料と年間管理報酬が発生',
    },
    liquidityLabels: {
      high: '高流動性 (随時解約可)',
      medium: '中流動性 (定期/運用期間)',
      low: '中長期ロック (中途控除あり)',
    },
    kpiBestProduct: '税引後純利益 最上位',
    kpiBestYield: '最高換算年利 (CAGR)',
    kpiRealReturn: 'インフレ控除後 実質利益',
    kpiBestRealLabel: 'インフレ耐性最優',
    kpiCrossoverHint: '分岐点サマリー',
    kpiAdvantageSub: (second, diff) => `2位（${second}）より +¥${diff}`,
    kpiVsInflationSub: (inf, realRate) => `インフレ ${inf} 対比 · 実質年利 ${realRate}`,
    kpiNegativeRealBadge: 'インフレ負け（実質購買力減）',
    kpiPositiveRealBadge: 'インフレ勝ち（実質プラス）',
    conclusionTitle: '総合判定と運用アドバイス',
    getConclusion: res => {
      const best = res.products[res.bestProductId]
      const second = res.products[res.secondBestProductId]
      const names: Record<InvestmentProductId, string> = {
        deposit: '定期預金',
        bond: '貯蓄国債',
        mmf: 'MMF',
        wmp: '銀行理財',
      }
      const bullets: string[] = []
      const level: 'success' | 'warning' =
        res.allNegativeRealReturn || res.wmpEatenByFees ? 'warning' : 'success'

      const headline = `${res.input.totalMonths}ヶ月運用では ${names[best.id]} の税引後純利益が最高（¥${formatMoney(best.afterTaxProfit)}、換算年利 ${formatPct(best.equivalentAnnualYieldPercent)}）`

      bullets.push(
        `2位 ${names[second.id]}（¥${formatMoney(second.afterTaxProfit)}）を ¥${formatMoney(res.advantageOverSecond)} 上回ります。MMFの変動レンジ [${formatPct(res.input.mmfYieldLowPercent)}〜${formatPct(res.input.mmfYieldHighPercent)}] における収益幅は ¥${formatMoney(res.products.mmf.rangeLowAfterTaxProfit ?? 0)}〜¥${formatMoney(res.products.mmf.rangeHighAfterTaxProfit ?? 0)} です。`
      )

      if (res.wmpEatenByFees) {
        bullets.push(
          `手数料警戒：銀行理財は表面利回り ${formatPct(res.input.wmpRatePercent)} でも、購入手数料 ${formatPct(res.input.wmpSubscriptionFeePercent)} と管理報酬 ${formatPct(res.input.wmpManagementFeePercent)}（計 ¥${formatMoney(res.products.wmp.feeCost)}）により税引後純利益が ¥${formatMoney(res.products.wmp.afterTaxProfit)} に低下します。`
        )
      }

      if (res.allNegativeRealReturn) {
        bullets.push(
          `インフレ警戒：想定インフレ率 ${formatPct(res.input.inflationRatePercent)} 下では全4商品の実質利益がマイナスです（最良でも ${formatSignedMoney(best.realProfit)}）。`
        )
      } else {
        bullets.push(
          `インフレ ${formatPct(res.input.inflationRatePercent)} 控除後の実質購買力最優は ${names[res.bestRealProductId]}（${formatSignedMoney(res.products[res.bestRealProductId].realProfit)}、実質年利 ${formatPct(res.products[res.bestRealProductId].realAnnualYieldPercent)}）です。`
        )
      }

      return { level, headline, bullets }
    },
    comparisonTitle: '4商品の満期・税引後・実質収益比較',
    comparisonSubtitle: '同一元本・同一期間における税引前受取額、手数料、税金、税引後純利益、換算年利、インフレ控除後実質収益',
    colProduct: '商品区分',
    colGrossEnding: '税引前満期総額',
    colFeeCost: '手数料・控除',
    colTaxAmount: '税額',
    colAfterTaxProfit: '税引後純利益',
    colAfterTaxEnding: '税引後総額',
    colEqYield: '換算年利',
    colRealProfit: '実質利益(インフレ後)',
    badgeBest: '税引後1位',
    badgeEarlyExit: '満期前ルール適用',
    badgeNegativeReal: '実質マイナス',
    badgeNegativeNominal: '元本割れ',
    mmfRangeSub: (low, high) => `変動幅: ¥${low}〜¥${high}`,
    crossoverTitle: '損益分岐点と期間別感度分析',
    crossoverSubtitle: '手数料や利回り・保有期間の変化で最適商品が切り替わる境界値',
    beWmpVsMmf: '理財がMMFに勝つ最低期待年利',
    beWmpVsDeposit: '理財が定期に勝つ最低期待年利',
    beDepositVsBond: '定期が国債に勝つ最低年利率',
    beWmpMonth: '理財がMMFを上回る最短月数',
    beBondMonth: '国債が定期を上回る最短月数',
    beLockedMonth: '定期/国債がMMFを上回る最短期間',
    notReached: '20年以内で逆転なし / 上限超過',
    monthUnit: m => (m >= 12 && m % 12 === 0 ? `${m}ヶ月（${m / 12}年）` : `${m}ヶ月`),
    sensitivityTitle: '保有期間別の税引後純利益テーブル',
    sensitivitySubtitle: '短期のMMF優位から中長期の国債・定期優位へのシフトを確認',
    colHorizon: '運用期間',
    colWinner: '最適商品',
    chartTitle: '複利再投資の資産推移グラフ',
    chartSubtitle: '選択期間内および10年以上の満期自動再投資による資産成長を比較',
    chartModeHorizon: '選択期間内の推移',
    chartModeLongTerm: '1〜10+年 複利再投資推移',
    chartValueNominal: '名目税引後総額',
    chartValueReal: 'インフレ控除後実質価値',
    chartAriaLabel: '預金・国債・MMF・理財商品の複利成長比較グラフ',
    chartYearTick: yr => `${yr}年`,
    chartMonthTick: m => `${m}M`,
    chartPrincipalRef: '初期元本ライン',
    principlesTitle: '運用の基本ガイドライン',
    principles: [
      '短期待機資金：流動性が高く中途解約コストのないMMFが有利です。',
      '中長期の固定運用：国債と定期預金を比較し、複利再投資できる長期商品を検討してください。',
      '銀行理財商品：表面利回りだけでなく購入手数料と年間管理報酬を差し引いた実質利回りを必ず確認してください。',
    ],
    disclaimer:
      '免責事項：計算結果は参考値であり、すべての利回り・インフレ率は仮定値です。元本保証や投資助言を行うものではありません。',
    errorTitle: '入力エラーを確認してください：',
    errorMap: {
      empty_principal: '投資元本を入力してください。',
      invalid_principal: '投資元本は0より大きい有効な数値を入力してください。',
      principal_out_of_range: `投資元本は ${MAX_PRINCIPAL.toLocaleString('en-US')} 以下にしてください。`,
      empty_term: '運用期間を入力してください。',
      invalid_term: '運用期間は1〜360ヶ月の整数月数になるよう入力してください。',
      term_out_of_range: '運用期間は1ヶ月〜30年（1〜360ヶ月）の範囲で入力してください。',
      empty_deposit_rate: '定期預金年利率を入力してください。',
      invalid_deposit_rate: '定期預金年利率は0以上の数値を入力してください。',
      deposit_rate_out_of_range: `定期預金年利率は ${MAX_RATE_PERCENT}% 以下にしてください。`,
      empty_demand_rate: '普通預金金利を入力してください。',
      invalid_demand_rate: '普通預金金利は0以上の数値を入力してください。',
      demand_rate_out_of_range: `普通預金金利は ${MAX_RATE_PERCENT}% 以下にしてください。`,
      empty_bond_rate: '国債表面利率を入力してください。',
      invalid_bond_rate: '国債表面利率は0以上の数値を入力してください。',
      bond_rate_out_of_range: `国債表面利率は ${MAX_RATE_PERCENT}% 以下にしてください。`,
      empty_mmf_yield: 'MMFの7日年換算利回り（下限・基準・上限）を入力してください。',
      invalid_mmf_yield: 'MMF利回りは0以上の数値を入力してください。',
      mmf_yield_out_of_range: `MMF利回りは ${MAX_RATE_PERCENT}% 以下にしてください。`,
      mmf_range_inverted: 'MMF利回りは 下限 ≦ 基準 ≦ 上限 となるように入力してください。',
      empty_wmp_rate: '銀行理財の期待年利を入力してください。',
      invalid_wmp_rate: '銀行理財の期待年利は0以上の数値を入力してください。',
      wmp_rate_out_of_range: `銀行理財の期待年利は ${MAX_RATE_PERCENT}% 以下にしてください。`,
      empty_wmp_sub_fee: '購入時手数料率を入力してください。',
      invalid_wmp_sub_fee: '購入時手数料率は0以上の数値を入力してください。',
      wmp_sub_fee_out_of_range: `購入時手数料率は ${MAX_FEE_PERCENT}% 以下にしてください。`,
      empty_wmp_mgmt_fee: '年間管理報酬率を入力してください。',
      invalid_wmp_mgmt_fee: '年間管理報酬率は0以上の数値を入力してください。',
      wmp_mgmt_fee_out_of_range: `年間管理報酬率は ${MAX_FEE_PERCENT}% 以下にしてください。`,
      empty_tax_rate: '所得税率を入力してください。',
      invalid_tax_rate: '所得税率は0以上の数値を入力してください。',
      tax_rate_out_of_range: `所得税率は ${MAX_TAX_RATE_PERCENT}% 以下にしてください。`,
      empty_inflation_rate: '想定インフレ率を入力してください。',
      invalid_inflation_rate: '想定インフレ率は0以上の数値を入力してください。',
      inflation_rate_out_of_range: `想定インフレ率は ${MAX_INFLATION_PERCENT}% 以下にしてください。`,
    },
    buildReport: res => {
      const names: Record<InvestmentProductId, string> = {
        deposit: '定期預金',
        bond: '貯蓄国債',
        mmf: 'MMF',
        wmp: '銀行理財',
      }
      return [
        '【預金・国債・MMF・理財商品 比較レポート】',
        `元本: ¥${formatMoney(res.input.principal)} | 期間: ${res.input.totalMonths}ヶ月 | 税率: ${res.input.incomeTaxRatePercent}% | インフレ: ${res.input.inflationRatePercent}%`,
        `最優商品: ${names[res.bestProductId]} (税引後純利益 ¥${formatMoney(res.products[res.bestProductId].afterTaxProfit)}, 換算年利 ${formatPct(res.products[res.bestProductId].equivalentAnnualYieldPercent)})`,
        ...res.productList.map(
          item =>
            `${names[item.id]}: 税引後純利益 ¥${formatMoney(item.afterTaxProfit)} | 総額 ¥${formatMoney(item.afterTaxEndingAmount)} | 実質 ${formatSignedMoney(item.realProfit)}`
        ),
        '※参考値・仮定に基づく試算であり投資助言ではありません。',
      ].join('\n')
    },
  },
}

interface ChartProps {
  points: CurvePoint[]
  principal: number
  useReal: boolean
  isMonthlyX: boolean
  ui: UiCopy
}

function RolloverCurveChart({ points, principal, useReal, isMonthlyX, ui }: ChartProps) {
  if (points.length === 0) return null

  const width = 760
  const height = 270
  const padLeft = 68
  const padRight = 24
  const padTop = 20
  const padBottom = 34
  const plotW = width - padLeft - padRight
  const plotH = height - padTop - padBottom

  const allValues = [
    principal,
    ...points.flatMap(pt =>
      useReal
        ? [pt.depositRealEnding, pt.bondRealEnding, pt.mmfRealEnding, pt.wmpRealEnding]
        : [pt.depositEnding, pt.bondEnding, pt.mmfEnding, pt.wmpEnding]
    ),
  ]

  const minRaw = Math.min(...allValues)
  const maxRaw = Math.max(...allValues)
  const spanRaw = Math.max(maxRaw - minRaw, principal * 0.02, 100)
  const yMin = Math.max(0, minRaw - spanRaw * 0.08)
  const yMax = maxRaw + spanRaw * 0.1
  const span = Math.max(yMax - yMin, 1)

  const toX = (idx: number) =>
    points.length === 1
      ? padLeft + plotW / 2
      : padLeft + (idx / (points.length - 1)) * plotW
  const toY = (val: number) => padTop + plotH - ((val - yMin) / span) * plotH

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map(ratio => yMin + ratio * span)

  const buildPolyline = (getter: (pt: CurvePoint) => number) =>
    points.map((pt, idx) => `${toX(idx).toFixed(1)},${toY(getter(pt)).toFixed(1)}`).join(' ')

  const xStep = points.length <= 10 ? 1 : points.length <= 20 ? 2 : Math.ceil(points.length / 8)

  const series: { id: InvestmentProductId; pts: string }[] = [
    { id: 'deposit', pts: buildPolyline(pt => (useReal ? pt.depositRealEnding : pt.depositEnding)) },
    { id: 'bond', pts: buildPolyline(pt => (useReal ? pt.bondRealEnding : pt.bondEnding)) },
    { id: 'mmf', pts: buildPolyline(pt => (useReal ? pt.mmfRealEnding : pt.mmfEnding)) },
    { id: 'wmp', pts: buildPolyline(pt => (useReal ? pt.wmpRealEnding : pt.wmpEnding)) },
  ]

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[360px] h-auto select-none"
        role="img"
        aria-label={ui.chartAriaLabel}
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
                {formatMoney0(val)}
              </text>
            </g>
          )
        })}

        {/* Initial principal baseline */}
        <line
          x1={padLeft}
          y1={toY(principal)}
          x2={width - padRight}
          y2={toY(principal)}
          stroke="#94a3b8"
          strokeWidth="1.2"
          strokeDasharray="4 4"
        />

        {points.map((pt, idx) => {
          const show = idx === 0 || idx === points.length - 1 || idx % xStep === 0
          if (!show) return null
          return (
            <text
              key={pt.periodIndex}
              x={toX(idx)}
              y={height - 10}
              textAnchor="middle"
              className="fill-gray-400 dark:fill-gray-500 text-[10px] font-mono"
            >
              {isMonthlyX ? ui.chartMonthTick(pt.labelMonths) : ui.chartYearTick(pt.periodIndex)}
            </text>
          )
        })}

        {series.map(s => (
          <polyline
            key={s.id}
            fill="none"
            stroke={PRODUCT_COLORS[s.id]}
            strokeWidth={s.id === 'bond' || s.id === 'wmp' ? '2.4' : '2.2'}
            strokeLinejoin="round"
            strokeLinecap="round"
            points={s.pts}
          />
        ))}
      </svg>
    </div>
  )
}

export default function SavingsInvestmentComparison() {
  const { language } = useI18n()
  const ui = UI_COPY[language] ?? UI_COPY['zh-CN']

  const [input, setInput] = useState<SavingsComparisonInput>(() =>
    createDefaultSavingsComparisonInput()
  )
  const [activePresetId, setActivePresetId] = useState<string | null>(null)
  const [chartMode, setChartMode] = useState<'horizon' | 'longTerm'>('longTerm')
  const [chartValueMode, setChartValueMode] = useState<'nominal' | 'real'>('nominal')

  const outcome = useMemo(() => calculateSavingsComparison(input), [input])

  const updateField = <K extends keyof SavingsComparisonInput>(
    key: K,
    value: SavingsComparisonInput[K]
  ) => {
    setActivePresetId(null)
    setInput(prev => ({ ...prev, [key]: value }))
  }

  const handleDepositTierSelect = (tier: DepositTierId) => {
    setActivePresetId(null)
    setInput(prev => ({
      ...prev,
      depositTier: tier,
      depositRatePercent: String(DEPOSIT_TIER_PRESETS[tier].defaultRatePercent),
    }))
  }

  const applyPreset = (preset: ScenarioPreset) => {
    setActivePresetId(preset.id)
    setInput({ ...preset.input })
  }

  const handleReset = () => {
    setActivePresetId(null)
    setInput(createDefaultSavingsComparisonInput())
  }

  const handleClear = () => {
    setActivePresetId(null)
    setInput({ ...EMPTY_INPUT })
  }

  const wmpNetHintVal = useMemo(() => {
    const r = Number(input.wmpRatePercent)
    const m = Number(input.wmpManagementFeePercent)
    if (!Number.isFinite(r) || !Number.isFinite(m)) return '—'
    return (r - m).toFixed(2)
  }, [input.wmpRatePercent, input.wmpManagementFeePercent])

  const result = outcome.ok ? outcome.data : null
  const conclusion = useMemo(() => (result ? ui.getConclusion(result) : null), [result, ui])
  const reportText = useMemo(() => (result ? ui.buildReport(result) : ''), [result, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Scenario Presets & Actions */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
              <Sparkles className="w-4 h-4 text-orange-500" />
              <span>{ui.presetsTitle}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {result && <CopyButton text={reportText} label={ui.copyReport} />}
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{ui.resetBtn}</span>
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-500 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:border-red-300 dark:hover:border-red-800 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{ui.clearBtn}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {SCENARIO_PRESETS.map(preset => {
              const label = ui.presetLabels[preset.id]
              const isActive = activePresetId === preset.id
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`text-left rounded-lg border px-3 py-2 transition-colors ${
                    isActive
                      ? 'border-orange-400 dark:border-orange-600 bg-orange-50/70 dark:bg-orange-950/30'
                      : 'border-gray-200 dark:border-gray-800 hover:border-orange-300 dark:hover:border-orange-700 hover:bg-gray-50 dark:hover:bg-gray-800/50'
                  }`}
                >
                  <div className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                    {label.title}
                  </div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-1">
                    {label.subtitle}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Input Cards Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Card 1: Principal, Horizon, Tax & Inflation */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
            <div className="flex items-center gap-2 font-semibold text-sm text-gray-900 dark:text-gray-100">
              <Coins className="w-4 h-4 text-orange-500" />
              <h2>{ui.sectionBaseTitle}</h2>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                {ui.principalLabel}
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                  ¥
                </span>
                <input
                  type="number"
                  inputMode="decimal"
                  min={1}
                  max={MAX_PRINCIPAL}
                  step="1000"
                  value={input.principal}
                  onChange={e => updateField('principal', e.target.value)}
                  className="w-full pl-7 pr-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                {ui.termLabel}
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  inputMode="decimal"
                  min={1}
                  step="1"
                  value={input.termValue}
                  onChange={e => updateField('termValue', e.target.value)}
                  className="flex-1 px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
                <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden text-xs">
                  {(['months', 'years'] as TermUnit[]).map(unit => (
                    <button
                      key={unit}
                      type="button"
                      onClick={() => updateField('termUnit', unit)}
                      className={`px-3 py-2 font-medium transition-colors ${
                        input.termUnit === unit
                          ? 'bg-orange-500 text-white'
                          : 'bg-white dark:bg-gray-950 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                      }`}
                    >
                      {unit === 'months' ? ui.unitMonths : ui.unitYears}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                <span className="text-[11px] text-gray-400">{ui.quickTermLabel}:</span>
                {[
                  { val: '3', unit: 'months' as TermUnit, label: `3${ui.unitMonths}` },
                  { val: '6', unit: 'months' as TermUnit, label: `6${ui.unitMonths}` },
                  { val: '1', unit: 'years' as TermUnit, label: `1${ui.unitYears}` },
                  { val: '3', unit: 'years' as TermUnit, label: `3${ui.unitYears}` },
                  { val: '5', unit: 'years' as TermUnit, label: `5${ui.unitYears}` },
                ].map(btn => (
                  <button
                    key={btn.label}
                    type="button"
                    onClick={() => {
                      setActivePresetId(null)
                      setInput(prev => ({ ...prev, termValue: btn.val, termUnit: btn.unit }))
                    }}
                    className="px-2 py-0.5 rounded border border-gray-200 dark:border-gray-700 text-[11px] text-gray-600 dark:text-gray-400 hover:border-orange-400 dark:hover:border-orange-600"
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {ui.taxRateLabel}
                </label>
                <div className="relative">
                  <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={MAX_TAX_RATE_PERCENT}
                    step="1"
                    value={input.incomeTaxRatePercent}
                    onChange={e => updateField('incomeTaxRatePercent', e.target.value)}
                    className="w-full px-3 py-2 pr-7 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                    %
                  </span>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {ui.inflationLabel}
                </label>
                <div className="relative">
                  <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={MAX_INFLATION_PERCENT}
                    step="0.1"
                    value={input.inflationRatePercent}
                    onChange={e => updateField('inflationRatePercent', e.target.value)}
                    className="w-full px-3 py-2 pr-7 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                    %
                  </span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.taxPolicyLabel}
              </label>
              <div className="space-y-1.5">
                {(['exempt_deposit_bond', 'uniform'] as TaxPolicyMode[]).map(mode => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => updateField('taxPolicyMode', mode)}
                    className={`w-full text-left rounded-lg border px-3 py-2 transition-colors ${
                      input.taxPolicyMode === mode
                        ? 'border-orange-400 dark:border-orange-600 bg-orange-50/60 dark:bg-orange-950/30'
                        : 'border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-900 dark:text-gray-100">
                      {ui.taxPolicyOptions[mode].label}
                    </div>
                    <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                      {ui.taxPolicyOptions[mode].desc}
                    </div>
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-[11px] text-gray-400 dark:text-gray-500 leading-relaxed">
                {ui.taxPolicyNote}
              </p>
            </div>

            <label className="flex items-start gap-2 pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={input.enforceLiquidityRules}
                onChange={e => updateField('enforceLiquidityRules', e.target.checked)}
                className="mt-0.5 rounded border-gray-300 text-orange-500 focus:ring-orange-500"
              />
              <span>
                <span className="block text-xs font-medium text-gray-800 dark:text-gray-200">
                  {ui.liquidityRuleToggle}
                </span>
                <span className="block text-[11px] text-gray-400 dark:text-gray-500">
                  {ui.liquidityRuleHint}
                </span>
              </span>
            </label>
          </div>

          {/* Card 2: Fixed Deposit & Treasury Bond */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
            <div className="flex items-center gap-2 font-semibold text-sm text-gray-900 dark:text-gray-100">
              <Landmark className="w-4 h-4 text-blue-500" />
              <h2>{ui.sectionLockedTitle}</h2>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.depositTierLabel}
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['3m', '6m', '1y', '2y', '3y', '5y'] as DepositTierId[]).map(tier => (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => handleDepositTierSelect(tier)}
                    className={`px-2 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                      input.depositTier === tier
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                        : 'border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                  >
                    <div>{ui.depositTierLabels[tier]}</div>
                    <div className="text-[10px] font-mono opacity-80">
                      {DEPOSIT_TIER_PRESETS[tier].defaultRatePercent}%
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {ui.depositRateLabel}
                </label>
                <div className="relative">
                  <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={MAX_RATE_PERCENT}
                    step="0.05"
                    value={input.depositRatePercent}
                    onChange={e => updateField('depositRatePercent', e.target.value)}
                    className="w-full px-3 py-2 pr-7 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                    %
                  </span>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {ui.demandRateLabel}
                </label>
                <div className="relative">
                  <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={MAX_RATE_PERCENT}
                    step="0.05"
                    value={input.depositDemandRatePercent}
                    onChange={e => updateField('depositDemandRatePercent', e.target.value)}
                    className="w-full px-3 py-2 pr-7 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                    %
                  </span>
                </div>
              </div>
            </div>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={input.depositAutoRollover}
                onChange={e => updateField('depositAutoRollover', e.target.checked)}
                className="rounded border-gray-300 text-blue-500 focus:ring-blue-500"
              />
              <span className="text-xs text-gray-700 dark:text-gray-300">
                {ui.autoRolloverToggle}
              </span>
            </label>

            <hr className="border-gray-100 dark:border-gray-800" />

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {ui.bondRateLabel}
                </label>
                <div className="relative">
                  <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={MAX_RATE_PERCENT}
                    step="0.05"
                    value={input.bondRatePercent}
                    onChange={e => updateField('bondRatePercent', e.target.value)}
                    className="w-full px-3 py-2 pr-7 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                    %
                  </span>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {ui.bondTermLabel}
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {([3, 5] as BondTermYears[]).map(yr => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => updateField('bondTermYears', yr)}
                      className={`py-2 rounded-lg border text-xs font-medium transition-colors ${
                        input.bondTermYears === yr
                          ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                          : 'border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400'
                      }`}
                    >
                      {ui.bondTermLabels[yr]}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.bondModeLabel}
              </label>
              <div className="space-y-1.5">
                {(['electronic', 'certificate'] as BondPaymentMode[]).map(mode => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => updateField('bondPaymentMode', mode)}
                    className={`w-full text-left px-3 py-1.5 rounded-lg border text-xs transition-colors ${
                      input.bondPaymentMode === mode
                        ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 font-medium'
                        : 'border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400'
                    }`}
                  >
                    {ui.bondModeLabels[mode]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Card 3: MMF & Bank WMP */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
            <div className="flex items-center gap-2 font-semibold text-sm text-gray-900 dark:text-gray-100">
              <Percent className="w-4 h-4 text-purple-500" />
              <h2>{ui.sectionMarketTitle}</h2>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {ui.mmfYieldLowLabel}
                </label>
                <div className="relative">
                  <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={MAX_RATE_PERCENT}
                    step="0.05"
                    value={input.mmfYieldLowPercent}
                    onChange={e => updateField('mmfYieldLowPercent', e.target.value)}
                    className="w-full px-2.5 py-2 pr-6 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[11px] text-gray-400">
                    %
                  </span>
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-gray-800 dark:text-gray-200 mb-1">
                  {ui.mmfYieldLabel}
                </label>
                <div className="relative">
                  <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={MAX_RATE_PERCENT}
                    step="0.05"
                    value={input.mmfYieldPercent}
                    onChange={e => updateField('mmfYieldPercent', e.target.value)}
                    className="w-full px-2.5 py-2 pr-6 rounded-lg border border-amber-400 dark:border-amber-700 bg-white dark:bg-gray-950 text-xs font-mono font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[11px] text-gray-400">
                    %
                  </span>
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {ui.mmfYieldHighLabel}
                </label>
                <div className="relative">
                  <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={MAX_RATE_PERCENT}
                    step="0.05"
                    value={input.mmfYieldHighPercent}
                    onChange={e => updateField('mmfYieldHighPercent', e.target.value)}
                    className="w-full px-2.5 py-2 pr-6 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[11px] text-gray-400">
                    %
                  </span>
                </div>
              </div>
            </div>
            <p className="text-[11px] text-gray-400 dark:text-gray-500">{ui.mmfRangeHint}</p>

            <hr className="border-gray-100 dark:border-gray-800" />

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                {ui.wmpRateLabel}
              </label>
              <div className="relative">
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={MAX_RATE_PERCENT}
                  step="0.05"
                  value={input.wmpRatePercent}
                  onChange={e => updateField('wmpRatePercent', e.target.value)}
                  className="w-full px-3 py-2 pr-8 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                  %
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {ui.wmpSubFeeLabel}
                </label>
                <div className="relative">
                  <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={MAX_FEE_PERCENT}
                    step="0.05"
                    value={input.wmpSubscriptionFeePercent}
                    onChange={e => updateField('wmpSubscriptionFeePercent', e.target.value)}
                    className="w-full px-3 py-2 pr-7 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                    %
                  </span>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {ui.wmpMgmtFeeLabel}
                </label>
                <div className="relative">
                  <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={MAX_FEE_PERCENT}
                    step="0.05"
                    value={input.wmpManagementFeePercent}
                    onChange={e => updateField('wmpManagementFeePercent', e.target.value)}
                    className="w-full px-3 py-2 pr-7 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                    %
                  </span>
                </div>
              </div>
            </div>

            <p className="text-[11px] text-purple-600 dark:text-purple-400 bg-purple-50/70 dark:bg-purple-950/30 rounded-lg px-3 py-2">
              {ui.wmpNetHint(wmpNetHintVal)}
            </p>
          </div>
        </div>

        {/* Validation Errors */}
        {!outcome.ok && 'errors' in outcome && (
          <div className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-red-800 dark:text-red-300">
                {ui.errorTitle}
              </h3>
              <ul className="mt-1 space-y-1 text-xs text-red-700 dark:text-red-400 list-disc pl-4">
                {outcome.errors.map(code => (
                  <li key={code}>{ui.errorMap[code]}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* Results */}
        {result && conclusion && (
          <div className="space-y-6">
            {/* Conclusion Banner */}
            <div
              className={`rounded-xl border p-4 space-y-2 ${
                conclusion.level === 'success'
                  ? 'bg-emerald-50/80 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-800/70'
                  : 'bg-amber-50/80 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/70'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold text-sm text-gray-900 dark:text-gray-100">
                {conclusion.level === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0" />
                )}
                <span>
                  {ui.conclusionTitle} · {conclusion.headline}
                </span>
              </div>
              <ul className="space-y-1.5 text-xs text-gray-700 dark:text-gray-300 list-disc pl-5">
                {conclusion.bullets.map((b, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {b}
                  </li>
                ))}
              </ul>
            </div>

            {/* 4 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{ui.kpiBestProduct}</span>
                  <Award className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
                  {ui.productShortNames[result.bestProductId]} · ¥
                  {formatMoney(result.products[result.bestProductId].afterTaxProfit)}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiAdvantageSub(
                    ui.productShortNames[result.secondBestProductId],
                    formatMoney(result.advantageOverSecond)
                  )}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{ui.kpiBestYield}</span>
                  <TrendingUp className="w-4 h-4 text-blue-500" />
                </div>
                <div className="text-xl font-bold text-blue-600 dark:text-blue-400 font-mono">
                  {formatPct(result.products[result.bestProductId].equivalentAnnualYieldPercent)}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.productShortNames.mmf}:{' '}
                  {formatPct(result.products.mmf.rangeLowAnnualYieldPercent ?? 0)} ~{' '}
                  {formatPct(result.products.mmf.rangeHighAnnualYieldPercent ?? 0)}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{ui.kpiRealReturn}</span>
                  <ShieldCheck
                    className={`w-4 h-4 ${
                      result.products[result.bestRealProductId].isNegativeRealReturn
                        ? 'text-rose-500'
                        : 'text-indigo-500'
                    }`}
                  />
                </div>
                <div
                  className={`text-xl font-bold font-mono ${
                    result.products[result.bestRealProductId].isNegativeRealReturn
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-indigo-600 dark:text-indigo-400'
                  }`}
                >
                  {formatSignedMoney(result.products[result.bestRealProductId].realProfit)}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiVsInflationSub(
                    formatPct(result.input.inflationRatePercent),
                    formatPct(result.products[result.bestRealProductId].realAnnualYieldPercent)
                  )}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{ui.kpiCrossoverHint}</span>
                  <Scale className="w-4 h-4 text-amber-500" />
                </div>
                <div className="text-base font-bold text-gray-900 dark:text-gray-100">
                  {result.crossover.wmpBreakevenRateVsMmf !== null
                    ? `${ui.productShortNames.wmp} ≥ ${formatPct(result.crossover.wmpBreakevenRateVsMmf)}`
                    : ui.notReached}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {result.allNegativeRealReturn
                    ? ui.kpiNegativeRealBadge
                    : ui.kpiPositiveRealBadge}
                </div>
              </div>
            </div>

            {/* 4-Product Comparison Table */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                  <Scale className="w-4 h-4 text-orange-500" />
                  <span>{ui.comparisonTitle}</span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {ui.comparisonSubtitle}
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                      <th className="py-2.5 px-3 text-left font-medium">{ui.colProduct}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colGrossEnding}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colFeeCost}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colTaxAmount}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colAfterTaxProfit}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colAfterTaxEnding}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colEqYield}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colRealProfit}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {result.productList.map((item: ProductComparisonItem) => {
                      const isBest = item.id === result.bestProductId
                      return (
                        <tr
                          key={item.id}
                          className={`hover:bg-gray-50/70 dark:hover:bg-gray-800/40 ${
                            isBest ? 'bg-emerald-50/30 dark:bg-emerald-950/15' : ''
                          }`}
                        >
                          <td className="py-3 px-3 text-xs font-semibold text-gray-900 dark:text-gray-100">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className="w-2.5 h-2.5 rounded-full inline-block flex-shrink-0"
                                style={{ backgroundColor: PRODUCT_COLORS[item.id] }}
                              />
                              <span>{ui.productNames[item.id]}</span>
                              {isBest && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px]">
                                  {ui.badgeBest}
                                </span>
                              )}
                              {item.earlyExitTriggered && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 text-[10px]">
                                  {ui.badgeEarlyExit}
                                </span>
                              )}
                              {item.isNegativeNominalReturn && (
                                <span className="px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-[10px]">
                                  {ui.badgeNegativeNominal}
                                </span>
                              )}
                              {item.isNegativeRealReturn && (
                                <span className="px-1.5 py-0.5 rounded bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-[10px]">
                                  {ui.badgeNegativeReal}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-normal text-gray-400 mt-0.5">
                              {ui.liquidityLabels[item.liquidityLevel]} · {ui.productDesc[item.id]}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-xs text-gray-700 dark:text-gray-300">
                            ¥{formatMoney(item.grossEndingAmount)}
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-xs text-gray-600 dark:text-gray-400">
                            {item.feeCost > 0 ? `-¥${formatMoney(item.feeCost)}` : '¥0.00'}
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-xs text-gray-600 dark:text-gray-400">
                            <div>¥{formatMoney(item.taxAmount)}</div>
                            <div className="text-[10px] text-gray-400">
                              ({item.effectiveTaxRatePercent}%)
                            </div>
                          </td>
                          <td
                            className={`py-3 px-3 text-right font-mono text-xs font-bold ${
                              item.afterTaxProfit < 0
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-gray-900 dark:text-gray-100'
                            }`}
                          >
                            <div>{formatSignedMoney(item.afterTaxProfit)}</div>
                            {item.id === 'mmf' &&
                              item.rangeLowAfterTaxProfit !== undefined &&
                              item.rangeHighAfterTaxProfit !== undefined && (
                                <div className="text-[10px] font-normal text-amber-600 dark:text-amber-400">
                                  {ui.mmfRangeSub(
                                    formatMoney(item.rangeLowAfterTaxProfit),
                                    formatMoney(item.rangeHighAfterTaxProfit)
                                  )}
                                </div>
                              )}
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-xs text-gray-700 dark:text-gray-300">
                            ¥{formatMoney(item.afterTaxEndingAmount)}
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-xs text-blue-600 dark:text-blue-400 font-semibold">
                            {formatPct(item.equivalentAnnualYieldPercent)}
                          </td>
                          <td
                            className={`py-3 px-3 text-right font-mono text-xs font-semibold ${
                              item.isNegativeRealReturn
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            <div>{formatSignedMoney(item.realProfit)}</div>
                            <div className="text-[10px] font-normal text-gray-400">
                              ({formatPct(item.realAnnualYieldPercent)})
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Crossover & Horizon Sensitivity */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                  <TrendingUp className="w-4 h-4 text-indigo-500" />
                  <span>{ui.crossoverTitle}</span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {ui.crossoverSubtitle}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {[
                  {
                    label: ui.beWmpVsMmf,
                    value:
                      result.crossover.wmpBreakevenRateVsMmf !== null
                        ? formatPct(result.crossover.wmpBreakevenRateVsMmf)
                        : ui.notReached,
                  },
                  {
                    label: ui.beWmpVsDeposit,
                    value:
                      result.crossover.wmpBreakevenRateVsDeposit !== null
                        ? formatPct(result.crossover.wmpBreakevenRateVsDeposit)
                        : ui.notReached,
                  },
                  {
                    label: ui.beDepositVsBond,
                    value:
                      result.crossover.depositBreakevenRateVsBond !== null
                        ? formatPct(result.crossover.depositBreakevenRateVsBond)
                        : ui.notReached,
                  },
                  {
                    label: ui.beWmpMonth,
                    value:
                      result.crossover.wmpOvertakesMmfMonth !== null
                        ? ui.monthUnit(result.crossover.wmpOvertakesMmfMonth)
                        : ui.notReached,
                  },
                  {
                    label: ui.beBondMonth,
                    value:
                      result.crossover.bondOvertakesDepositMonth !== null
                        ? ui.monthUnit(result.crossover.bondOvertakesDepositMonth)
                        : ui.notReached,
                  },
                  {
                    label: ui.beLockedMonth,
                    value:
                      result.crossover.lockedOvertakesMmfMonth !== null
                        ? ui.monthUnit(result.crossover.lockedOvertakesMmfMonth)
                        : ui.notReached,
                  },
                ].map((box, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-950/40 px-3.5 py-2.5"
                  >
                    <div className="text-[11px] text-gray-500 dark:text-gray-400">{box.label}</div>
                    <div className="text-sm font-bold font-mono text-gray-900 dark:text-gray-100 mt-1">
                      {box.value}
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-2 space-y-2">
                <div className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                  {ui.sensitivityTitle}
                </div>
                <p className="text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.sensitivitySubtitle}
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                        <th className="py-2 px-3 text-left font-medium">{ui.colHorizon}</th>
                        <th className="py-2 px-3 text-right font-medium">
                          {ui.productShortNames.deposit}
                        </th>
                        <th className="py-2 px-3 text-right font-medium">
                          {ui.productShortNames.bond}
                        </th>
                        <th className="py-2 px-3 text-right font-medium">
                          {ui.productShortNames.mmf}
                        </th>
                        <th className="py-2 px-3 text-right font-medium">
                          {ui.productShortNames.wmp}
                        </th>
                        <th className="py-2 px-3 text-right font-medium">{ui.colWinner}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                      {result.termSensitivity.map(row => {
                        const isCurrent = row.months === result.input.totalMonths
                        return (
                          <tr
                            key={row.months}
                            className={
                              isCurrent
                                ? 'bg-orange-50/60 dark:bg-orange-950/25 font-semibold'
                                : 'hover:bg-gray-50/60 dark:hover:bg-gray-800/30'
                            }
                          >
                            <td className="py-2 px-3 text-left font-mono text-gray-800 dark:text-gray-200">
                              {ui.monthUnit(row.months)}
                            </td>
                            <td className="py-2 px-3 text-right font-mono text-gray-700 dark:text-gray-300">
                              {formatSignedMoney(row.depositAfterTaxProfit)}
                            </td>
                            <td className="py-2 px-3 text-right font-mono text-gray-700 dark:text-gray-300">
                              {formatSignedMoney(row.bondAfterTaxProfit)}
                            </td>
                            <td className="py-2 px-3 text-right font-mono text-gray-700 dark:text-gray-300">
                              {formatSignedMoney(row.mmfAfterTaxProfit)}
                            </td>
                            <td className="py-2 px-3 text-right font-mono text-gray-700 dark:text-gray-300">
                              {formatSignedMoney(row.wmpAfterTaxProfit)}
                            </td>
                            <td className="py-2 px-3 text-right">
                              <span
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium text-white"
                                style={{ backgroundColor: PRODUCT_COLORS[row.bestProduct] }}
                              >
                                {ui.productShortNames[row.bestProduct]}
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

            {/* Compounding Rollover Curve Chart */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                    <TrendingUp className="w-4 h-4 text-emerald-500" />
                    <span>{ui.chartTitle}</span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {ui.chartSubtitle}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden text-xs">
                    <button
                      type="button"
                      onClick={() => setChartMode('horizon')}
                      className={`px-2.5 py-1.5 font-medium ${
                        chartMode === 'horizon'
                          ? 'bg-orange-500 text-white'
                          : 'bg-white dark:bg-gray-950 text-gray-600 dark:text-gray-400'
                      }`}
                    >
                      {ui.chartModeHorizon}
                    </button>
                    <button
                      type="button"
                      onClick={() => setChartMode('longTerm')}
                      className={`px-2.5 py-1.5 font-medium ${
                        chartMode === 'longTerm'
                          ? 'bg-orange-500 text-white'
                          : 'bg-white dark:bg-gray-950 text-gray-600 dark:text-gray-400'
                      }`}
                    >
                      {ui.chartModeLongTerm}
                    </button>
                  </div>

                  <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden text-xs">
                    <button
                      type="button"
                      onClick={() => setChartValueMode('nominal')}
                      className={`px-2.5 py-1.5 font-medium ${
                        chartValueMode === 'nominal'
                          ? 'bg-gray-800 dark:bg-gray-200 text-white dark:text-gray-900'
                          : 'bg-white dark:bg-gray-950 text-gray-600 dark:text-gray-400'
                      }`}
                    >
                      {ui.chartValueNominal}
                    </button>
                    <button
                      type="button"
                      onClick={() => setChartValueMode('real')}
                      className={`px-2.5 py-1.5 font-medium ${
                        chartValueMode === 'real'
                          ? 'bg-gray-800 dark:bg-gray-200 text-white dark:text-gray-900'
                          : 'bg-white dark:bg-gray-950 text-gray-600 dark:text-gray-400'
                      }`}
                    >
                      {ui.chartValueReal}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs">
                {(['deposit', 'bond', 'mmf', 'wmp'] as InvestmentProductId[]).map(id => (
                  <div key={id} className="flex items-center gap-1.5 text-gray-700 dark:text-gray-300">
                    <span
                      className="w-3 h-1 rounded-full inline-block"
                      style={{ backgroundColor: PRODUCT_COLORS[id] }}
                    />
                    <span>{ui.productNames[id]}</span>
                  </div>
                ))}
                <div className="flex items-center gap-1.5 text-gray-400">
                  <span className="w-3 border-t border-dashed border-gray-400 inline-block" />
                  <span>{ui.chartPrincipalRef}</span>
                </div>
              </div>

              <RolloverCurveChart
                points={chartMode === 'horizon' ? result.horizonCurve : result.longTermCurve}
                principal={result.input.principal}
                useReal={chartValueMode === 'real'}
                isMonthlyX={chartMode === 'horizon'}
                ui={ui}
              />
            </div>

            {/* Key Principles & Disclaimer */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/60 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-gray-800 dark:text-gray-200">
                <Info className="w-4 h-4 text-blue-500 flex-shrink-0" />
                <span>{ui.principlesTitle}</span>
              </div>
              <ul className="space-y-1 text-xs text-gray-600 dark:text-gray-400 list-disc pl-5">
                {ui.principles.map((p, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {p}
                  </li>
                ))}
              </ul>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 border-t border-gray-200 dark:border-gray-800 pt-2.5 leading-relaxed">
                {ui.disclaimer}
              </p>
            </div>
          </div>
        )}
      </div>
    </ToolPage>
  )
}
