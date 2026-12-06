import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  BROADBAND_MOBILE_PRESETS,
  BROADBAND_SPEED_ORDER,
  BROADBAND_TIER_REFERENCES,
  MAX_BUNDLE_INCLUDED_LINES,
  MAX_MOBILE_LINES,
  MAX_MONEY_INPUT,
  MAX_OVERAGE_GB,
  MIN_MOBILE_LINES,
  MOBILE_TIER_ORDER,
  MOBILE_TIER_REFERENCES,
  makeLineFromTier,
  parseAndCalculateBroadbandMobile,
  type BroadbandMobilePreset,
  type BroadbandMobileRawInput,
  type BroadbandSpeedTier,
  type MobilePlanTierId,
  type PlannerErrorCode,
} from '../../lib/broadbandMobilePlanCostComparison'
import {
  Activity,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Gauge,
  Info,
  Layers,
  RotateCcw,
  Scale,
  Smartphone,
  Sparkles,
  Wifi,
} from 'lucide-react'

const DEFAULT_PRESET = BROADBAND_MOBILE_PRESETS[1] // couple_balanced

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatCompactMoney(value: number): string {
  if (Math.abs(value) >= 1000) {
    return `${(value / 1000).toFixed(1)}k`
  }
  return String(Math.round(value))
}

interface UiCopy {
  presetsTitle: string
  presetLabels: Record<BroadbandMobilePreset['id'], { title: string; subtitle: string }>
  resetBtn: string
  copyReport: string
  yuanUnit: string
  yuanPerMonth: string
  yuanPerYear: string
  gbUnit: string
  minUnit: string
  cardUnit: string
  broadbandSectionTitle: string
  speedTierLabel: string
  speedTierHint: string
  standaloneBroadbandFeeLabel: string
  standaloneContractTitle: string
  discountPctLabel: string
  discountPctHint: string
  rebateLabel: string
  mobileSectionTitle: string
  lineCountLabel: string
  batchSetTierLabel: string
  lineCardTitle: (idx: number) => string
  mobileTiers: Record<MobilePlanTierId, { title: string; badge: string }>
  lineFeeLabel: string
  lineDataLabel: string
  lineVoiceLabel: string
  bundleSectionTitle: string
  bundleBaseFeeLabel: string
  bundleIncludedLinesLabel: string
  bundleExtraCountLabel: (count: number) => string
  bundleExtraSimFeeLabel: string
  bundleSharedDataLabel: string
  bundleSharedVoiceLabel: string
  bundleContractTitle: string
  overageSectionTitle: string
  overageUnitPriceLabel: string
  annualOverageGbLabel: string
  overageZeroBtn: string
  overageHint: string
  validationTitle: string
  errors: Record<PlannerErrorCode, string>
  kpiStandaloneTitle: string
  kpiBundleTitle: string
  kpiMonthlySub: (monthly: string) => string
  kpiWinnerTitle: string
  kpiWinnerStandalone: string
  kpiWinnerBundle: string
  kpiWinnerTie: string
  kpiWinnerSaveSub: (annual: string, monthly: string) => string
  kpiWinnerTieSub: string
  kpiBreakevenTitle: string
  kpiBreakevenAt1: string
  kpiBreakevenAtK: (k: number) => string
  kpiBreakevenNever: string
  kpiBreakevenSubAt1: string
  kpiBreakevenSubAtK: (k: number) => string
  kpiBreakevenSubNever: string
  formulaBanner: (
    sAnnual: string,
    bAnnual: string,
    sDiscount: string,
    bDiscount: string,
    overage: string
  ) => string
  breakdownTitle: string
  breakdownSubtitle: string
  colItem: string
  colStandalone: string
  colBundle: string
  colDiff: string
  rowBroadbandOrBase: string
  rowMobilePrimary: string
  rowExtraSim: (count: number) => string
  rowGrossAnnual: string
  rowContractDiscount: string
  rowAfterContract: string
  rowOverageCost: string
  rowTotalAnnual: string
  rowMonthlyAvg: string
  rowMonthlyDataQuota: string
  rowMonthlyVoiceQuota: string
  curveTitle: string
  curveSubtitle: string
  curveXAxis: string
  curveCurrentMarker: string
  curveColCards: string
  curveColExtraSims: string
  curveColStandalone: string
  curveColBundle: string
  curveColDiff: string
  curveColOrder: string
  cheapestBadge: string
  crossoverBadge: string
  currentCountBadge: string
  orderBundleFirst: string
  orderStandaloneFirst: string
  tieText: string
  bundleSavesLabel: (amt: string) => string
  standaloneSavesLabel: (amt: string) => string
  sensitivityTitle: string
  sensitivitySubtitle: string
  sensColOverageGb: string
  sensColOverageCost: string
  sensColStandalone: string
  sensColBundle: string
  sensColWinner: string
  sensCurrentTag: string
  disclaimerTitle: string
  disclaimerBody: string
  relatedToolsLabel: string
  subscriptionLink: string
  monthlyBudgetLink: string
  reportTitle: string
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    presetsTitle: '常见家庭宽带与手机组合预设（点击一键填入）',
    presetLabels: {
      single_starter: { title: '单人租房 · 1 张卡', subtitle: '300M 宽带 · 分开办更省钱' },
      couple_balanced: { title: '双人小家 · 2 张卡', subtitle: '300M 宽带 · 融合套餐刚好反超' },
      family_three: { title: '三口之家 · 3 张卡', subtitle: '500M 宽带 · 融合套餐省得多' },
      multi_gen_gigabit: { title: '多代同堂 · 5 张卡', subtitle: '1000M 千兆 · 多副卡家庭方案' },
    },
    resetBtn: '恢复默认',
    copyReport: '复制对比报告',
    yuanUnit: '¥',
    yuanPerMonth: '元/月',
    yuanPerYear: '元/年',
    gbUnit: 'GB',
    minUnit: '分钟',
    cardUnit: '张',
    broadbandSectionTitle: '1. 宽带速率档位与分开办设置',
    speedTierLabel: '宽带速率档位（点击切换可带入参考月费）',
    speedTierHint: '分开办与融合套餐均按同一宽带速率档位进行横向对比',
    standaloneBroadbandFeeLabel: '分开办 · 单宽带月费（元/月）',
    standaloneContractTitle: '分开办 · 合约期优惠',
    discountPctLabel: '首年折扣减免（%）',
    discountPctHint: '填 10 表示首年套餐费减免 10%（即 9 折）',
    rebateLabel: '首年返费/立减（元/年）',
    mobileSectionTitle: '2. 手机卡数量与各卡单独办理档位（1–6 张）',
    lineCountLabel: '家庭手机卡总数量',
    batchSetTierLabel: '全部设为同档位：',
    lineCardTitle: idx => `第 ${idx} 张卡（主卡/成员卡）`,
    mobileTiers: {
      light: { title: '轻量卡', badge: '20GB·100分·¥29' },
      standard: { title: '标准卡', badge: '40GB·300分·¥49' },
      plus: { title: '大流量', badge: '80GB·500分·¥79' },
      unlimited: { title: '畅享卡', badge: '150GB·1000分·¥119' },
      custom: { title: '自定义', badge: '自由设定' },
    },
    lineFeeLabel: '月费（元/月）',
    lineDataLabel: '流量（GB/月）',
    lineVoiceLabel: '通话（分钟/月）',
    bundleSectionTitle: '3. 融合套餐方案（宽带 + 手机打包办）',
    bundleBaseFeeLabel: '融合套餐打包基础月费（元/月）',
    bundleIncludedLinesLabel: '打包价内已含卡数',
    bundleExtraCountLabel: count => `当前需加办付费副卡：${count} 张`,
    bundleExtraSimFeeLabel: '每张额外副卡月费（元/月）',
    bundleSharedDataLabel: '套餐共享流量（GB/月）',
    bundleSharedVoiceLabel: '套餐共享通话（分钟/月）',
    bundleContractTitle: '融合套餐 · 合约期优惠',
    overageSectionTitle: '4. 超量流量单价与年均超量流量预估',
    overageUnitPriceLabel: '超量流量单价（元/GB）',
    annualOverageGbLabel: '年均超量流量预估（GB/年）',
    overageZeroBtn: '设为 0（无超量）',
    overageHint: '超量流量费用 = 超量单价 × 年均超量流量，直接叠加到两种方案年度总费用中（不参与套餐首年折扣）',
    validationTitle: '请检查输入参数',
    errors: {
      INVALID_LINE_COUNT: '手机卡数量必须为 1 至 6 之间的整数。',
      INVALID_BUNDLE_INCLUDED_LINES: '融合套餐已含卡数必须为 1 至 3 之间的整数。',
      INVALID_BROADBAND_FEE: '单宽带月费必须为大于等于 0 的有效数字。',
      INVALID_MOBILE_LINE_FEE: '每张手机卡月费必须为大于等于 0 的有效数字。',
      INVALID_MOBILE_LINE_QUOTA: '手机卡流量与通话分钟数必须为大于等于 0 的有效数字。',
      INVALID_BUNDLE_FEE: '融合套餐基础月费与副卡月费必须为大于等于 0 的有效数字。',
      INVALID_BUNDLE_QUOTA: '融合套餐共享流量与通话分钟数必须为大于等于 0 的有效数字。',
      INVALID_DISCOUNT_PCT: '首年折扣减免百分比必须在 0 至 100 之间。',
      INVALID_REBATE: '首年返费/立减金额必须为大于等于 0 的有效数字。',
      INVALID_OVERAGE_PRICE: '超量流量单价必须为大于等于 0 的有效数字。',
      INVALID_OVERAGE_GB: `年均超量流量预估必须在 0 至 ${MAX_OVERAGE_GB} GB 之间。`,
      OUT_OF_RANGE: `单次输入的金额不能超过 ${MAX_MONEY_INPUT.toLocaleString('en-US')} 元。`,
    },
    kpiStandaloneTitle: '分开办年度总费用',
    kpiBundleTitle: '融合套餐年度总费用',
    kpiMonthlySub: monthly => `折合每月均摊 ¥${monthly}/月`,
    kpiWinnerTitle: '当前组合推荐方案',
    kpiWinnerStandalone: '分开办更划算',
    kpiWinnerBundle: '融合套餐更划算',
    kpiWinnerTie: '两方案费用持平',
    kpiWinnerSaveSub: (annual, monthly) => `每年省 ¥${annual}（约 ¥${monthly}/月）`,
    kpiWinnerTieSub: '年度总花费完全相同，可按含流量与权益选择',
    kpiBreakevenTitle: '融合套餐盈亏临界点',
    kpiBreakevenAt1: '1 张卡即划算',
    kpiBreakevenAtK: k => `达到 ${k} 张卡时反超`,
    kpiBreakevenNever: '1–6 张内未反超',
    kpiBreakevenSubAt1: '从第 1 张卡起融合套餐总费就低于分开办',
    kpiBreakevenSubAtK: k => `1–${k - 1} 张卡分开办更省，第 ${k} 张起融合反超`,
    kpiBreakevenSubNever: '在当前资费下，1–6 张卡均建议分开办（或持平）',
    formulaBanner: (sAnnual, bAnnual, sDiscount, bDiscount, overage) =>
      `年度净费用公式 = 12 个月基础与副卡月费 − 首年合约折扣/返费（分开办抵扣 ¥${sDiscount}，融合抵扣 ¥${bDiscount}）+ 超量流量费 ¥${overage} ⇒ 分开办 ¥${sAnnual} vs 融合套餐 ¥${bAnnual}。`,
    breakdownTitle: '分开办 vs 融合套餐 · 年度费用明细对比',
    breakdownSubtitle: '按 12 个月计费周期拆分基础月租、副卡、合约优惠抵扣与超量流量费用',
    colItem: '费用/资源项目',
    colStandalone: '分开办（单宽带+多卡）',
    colBundle: '融合套餐（打包+副卡）',
    colDiff: '差额（分开办 − 融合）',
    rowBroadbandOrBase: '宽带 / 融合主套餐基础年费（12 个月）',
    rowMobilePrimary: '各张手机卡独立年费（12 个月）',
    rowExtraSim: count => `融合付费副卡年费（${count} 张 × 12 个月）`,
    rowGrossAnnual: '优惠前套餐年费合计',
    rowContractDiscount: '合约期首年折扣与返费抵扣',
    rowAfterContract: '优惠后套餐净年费',
    rowOverageCost: '年均超量流量费用',
    rowTotalAnnual: '年度总花费（含优惠与超量）',
    rowMonthlyAvg: '每月均摊花费',
    rowMonthlyDataQuota: '月含总流量对比',
    rowMonthlyVoiceQuota: '月含总通话对比',
    curveTitle: '不同手机卡数量下的费用曲线（1–6 张卡排序变化）',
    curveSubtitle: '横轴为手机卡数量（1–6 张），观察分开办与融合套餐的费用走势、排序反转及盈亏临界点',
    curveXAxis: '手机卡数量（张）',
    curveCurrentMarker: '当前卡数',
    curveColCards: '卡数',
    curveColExtraSims: '融合副卡数',
    curveColStandalone: '分开办年费',
    curveColBundle: '融合套餐年费',
    curveColDiff: '融合对比分开办',
    curveColOrder: '方案排序（低 → 高）',
    cheapestBadge: '当前更省',
    crossoverBadge: '临界反转点',
    currentCountBadge: '当前配置',
    orderBundleFirst: '融合 < 分开办',
    orderStandaloneFirst: '分开办 < 融合',
    tieText: '费用持平',
    bundleSavesLabel: amt => `融合省 ¥${amt}`,
    standaloneSavesLabel: amt => `分开办省 ¥${amt}`,
    sensitivityTitle: '超量流量敏感度分析表',
    sensitivitySubtitle: '测算不同年均超量流量（GB/年）对两方案年度总费与每月均摊的影响',
    sensColOverageGb: '年均超量流量',
    sensColOverageCost: '超量附加费用',
    sensColStandalone: '分开办总费（月均）',
    sensColBundle: '融合套餐总费（月均）',
    sensColWinner: '优劣对比',
    sensCurrentTag: '当前预估',
    disclaimerTitle: '资费差异说明与免责声明',
    disclaimerBody:
      '不同运营商（电信/移动/联通/广电）与各省市营业厅的宽带安装费（光猫调试费）、老用户专享折扣、合约期违约金、副卡数量上限及超量限速/计费规则差异较大。本计算器基于通用费用模型测算，结果仅供参考，办理前请以当地运营商最新资费协议为准。',
    relatedToolsLabel: '关联家庭固定开支工具：',
    subscriptionLink: '订阅服务年度成本计算器',
    monthlyBudgetLink: '家庭月度预算规划器',
    reportTitle: '家庭宽带与手机套餐年费对比报告',
  },
  'en-US': {
    presetsTitle: 'Common Household Broadband & Mobile Presets (Click to Apply)',
    presetLabels: {
      single_starter: { title: 'Single Renter · 1 Line', subtitle: '300M · Separate plans win' },
      couple_balanced: { title: 'Couple · 2 Lines', subtitle: '300M · Bundle flips ahead' },
      family_three: { title: 'Family of 3 · 3 Lines', subtitle: '500M · Bundle saves significantly' },
      multi_gen_gigabit: { title: 'Multi-Gen · 5 Lines', subtitle: '1000M Gigabit · Family add-on lines' },
    },
    resetBtn: 'Reset',
    copyReport: 'Copy Report',
    yuanUnit: '¥',
    yuanPerMonth: '/mo',
    yuanPerYear: '/yr',
    gbUnit: 'GB',
    minUnit: 'min',
    cardUnit: 'lines',
    broadbandSectionTitle: '1. Broadband Speed Tier & Standalone Setup',
    speedTierLabel: 'Broadband Speed Tier (Click to populate reference fees)',
    speedTierHint: 'Both standalone and bundle options are compared at the same bandwidth tier',
    standaloneBroadbandFeeLabel: 'Standalone Broadband Monthly Fee',
    standaloneContractTitle: 'Standalone Contract Promotions',
    discountPctLabel: 'First-Year Discount (%)',
    discountPctHint: 'e.g., 10 means 10% off the first-year plan fee',
    rebateLabel: 'First-Year Cashback / Rebate (Annual)',
    mobileSectionTitle: '2. Mobile Lines (1–6) & Individual Plan Tiers',
    lineCountLabel: 'Number of Mobile Lines',
    batchSetTierLabel: 'Set all lines to:',
    lineCardTitle: idx => `Line #${idx}`,
    mobileTiers: {
      light: { title: 'Light', badge: '20GB·100m·¥29' },
      standard: { title: 'Standard', badge: '40GB·300m·¥49' },
      plus: { title: 'Plus', badge: '80GB·500m·¥79' },
      unlimited: { title: 'Max', badge: '150GB·1000m·¥119' },
      custom: { title: 'Custom', badge: 'Custom' },
    },
    lineFeeLabel: 'Monthly Fee',
    lineDataLabel: 'Data (GB/mo)',
    lineVoiceLabel: 'Voice (min/mo)',
    bundleSectionTitle: '3. Converged Bundle Plan (Broadband + Mobile)',
    bundleBaseFeeLabel: 'Bundle Base Monthly Fee',
    bundleIncludedLinesLabel: 'Lines Included in Base Price',
    bundleExtraCountLabel: count => `Paid extra sub-lines needed: ${count}`,
    bundleExtraSimFeeLabel: 'Extra Sub-Line Monthly Fee (per line)',
    bundleSharedDataLabel: 'Bundle Shared Data (GB/mo)',
    bundleSharedVoiceLabel: 'Bundle Shared Voice (min/mo)',
    bundleContractTitle: 'Bundle Contract Promotions',
    overageSectionTitle: '4. Data Overage Unit Price & Annual Estimate',
    overageUnitPriceLabel: 'Overage Unit Price (per GB)',
    annualOverageGbLabel: 'Estimated Annual Overage (GB/yr)',
    overageZeroBtn: 'Set to 0 (No Overage)',
    overageHint: 'Overage cost = Unit Price × Annual Overage GB, added directly on top of both plans after contract discounts',
    validationTitle: 'Please check your inputs',
    errors: {
      INVALID_LINE_COUNT: 'Mobile line count must be an integer between 1 and 6.',
      INVALID_BUNDLE_INCLUDED_LINES: 'Included lines in bundle must be an integer between 1 and 3.',
      INVALID_BROADBAND_FEE: 'Standalone broadband monthly fee must be a valid number >= 0.',
      INVALID_MOBILE_LINE_FEE: 'Mobile line monthly fee must be a valid number >= 0.',
      INVALID_MOBILE_LINE_QUOTA: 'Data and voice quotas must be valid numbers >= 0.',
      INVALID_BUNDLE_FEE: 'Bundle base and extra line fees must be valid numbers >= 0.',
      INVALID_BUNDLE_QUOTA: 'Bundle shared data and voice quotas must be valid numbers >= 0.',
      INVALID_DISCOUNT_PCT: 'First-year discount percentage must be between 0 and 100.',
      INVALID_REBATE: 'First-year rebate must be a valid number >= 0.',
      INVALID_OVERAGE_PRICE: 'Overage unit price must be a valid number >= 0.',
      INVALID_OVERAGE_GB: `Estimated annual overage must be between 0 and ${MAX_OVERAGE_GB} GB.`,
      OUT_OF_RANGE: `Individual money inputs cannot exceed ${MAX_MONEY_INPUT.toLocaleString('en-US')}.`,
    },
    kpiStandaloneTitle: 'Standalone Annual Total',
    kpiBundleTitle: 'Bundle Annual Total',
    kpiMonthlySub: monthly => `Avg ${monthly}/mo`,
    kpiWinnerTitle: 'Recommended Option',
    kpiWinnerStandalone: 'Separate Plans Win',
    kpiWinnerBundle: 'Bundle Plan Wins',
    kpiWinnerTie: 'Exact Tie',
    kpiWinnerSaveSub: (annual, monthly) => `Saves ${annual}/yr (${monthly}/mo)`,
    kpiWinnerTieSub: 'Identical annual cost; compare included data & perks',
    kpiBreakevenTitle: 'Bundle Breakeven Point',
    kpiBreakevenAt1: 'Cheaper from 1 Line',
    kpiBreakevenAtK: k => `Flips at ${k} Lines`,
    kpiBreakevenNever: 'Never flips (1–6 lines)',
    kpiBreakevenSubAt1: 'Bundle beats standalone starting at just 1 mobile line',
    kpiBreakevenSubAtK: k => `Standalone wins for 1–${k - 1} lines; bundle wins from ${k}+`,
    kpiBreakevenSubNever: 'Standalone remains cheaper or tied across 1–6 lines',
    formulaBanner: (sAnnual, bAnnual, sDiscount, bDiscount, overage) =>
      `Annual Net = 12 × Monthly Fees − Contract Discounts/Rebates (Standalone −${sDiscount}, Bundle −${bDiscount}) + Overage ${overage} ⇒ Standalone ${sAnnual} vs Bundle ${bAnnual}.`,
    breakdownTitle: 'Standalone vs Bundle · Annual Cost Breakdown',
    breakdownSubtitle: '12-month breakdown of base fees, extra sub-lines, contract promos, and overage data',
    colItem: 'Cost / Quota Item',
    colStandalone: 'Standalone (Separate)',
    colBundle: 'Converged Bundle',
    colDiff: 'Diff (Standalone − Bundle)',
    rowBroadbandOrBase: 'Broadband / Bundle Base Fee (12 mo)',
    rowMobilePrimary: 'Individual Mobile Line Fees (12 mo)',
    rowExtraSim: count => `Paid Extra Sub-Lines (${count} × 12 mo)`,
    rowGrossAnnual: 'Gross Annual Plan Fee (Before Promos)',
    rowContractDiscount: 'First-Year Contract Discount & Rebate',
    rowAfterContract: 'Net Annual Plan Fee (After Promos)',
    rowOverageCost: 'Annual Data Overage Cost',
    rowTotalAnnual: 'Total Annual Cost',
    rowMonthlyAvg: 'Monthly Equivalent Average',
    rowMonthlyDataQuota: 'Monthly Included Data',
    rowMonthlyVoiceQuota: 'Monthly Included Voice',
    curveTitle: 'Annual Cost Curve by Mobile Line Count (1–6 Lines Ranking)',
    curveSubtitle: 'Compare total annual cost and ranking flips across 1 to 6 mobile lines',
    curveXAxis: 'Number of Mobile Lines',
    curveCurrentMarker: 'Current',
    curveColCards: 'Lines',
    curveColExtraSims: 'Extra Sub-Lines',
    curveColStandalone: 'Standalone / yr',
    curveColBundle: 'Bundle / yr',
    curveColDiff: 'Bundle vs Standalone',
    curveColOrder: 'Ranking (Low → High)',
    cheapestBadge: 'Cheaper',
    crossoverBadge: 'Breakeven Flip',
    currentCountBadge: 'Current',
    orderBundleFirst: 'Bundle < Standalone',
    orderStandaloneFirst: 'Standalone < Bundle',
    tieText: 'Tie',
    bundleSavesLabel: amt => `Bundle saves ${amt}`,
    standaloneSavesLabel: amt => `Standalone saves ${amt}`,
    sensitivityTitle: 'Data Overage Sensitivity Table',
    sensitivitySubtitle: 'Impact of varying annual overage GB on total annual and monthly average costs',
    sensColOverageGb: 'Annual Overage',
    sensColOverageCost: 'Overage Fee',
    sensColStandalone: 'Standalone (Monthly Avg)',
    sensColBundle: 'Bundle (Monthly Avg)',
    sensColWinner: 'Comparison',
    sensCurrentTag: 'Current',
    disclaimerTitle: 'Carrier Tariff Disclaimer',
    disclaimerBody:
      'Actual broadband installation fees, legacy-user discounts, contract termination penalties, sub-line caps, and overage throttling/billing rules vary widely by carrier and region. Results are for planning reference only.',
    relatedToolsLabel: 'Related Household Expense Tools:',
    subscriptionLink: 'Subscription Cost Calculator',
    monthlyBudgetLink: 'Monthly Budget Planner',
    reportTitle: 'Household Broadband & Mobile Plan Cost Comparison Report',
  },
  'ja-JP': {
    presetsTitle: 'よくある世帯回線・スマホ組み合わせ（クリックで入力）',
    presetLabels: {
      single_starter: { title: '一人暮らし · 1回線', subtitle: '300M · 個別契約がお得' },
      couple_balanced: { title: '二人暮らし · 2回線', subtitle: '300M · セット割が逆転' },
      family_three: { title: '三人家族 · 3回線', subtitle: '500M · セット割で大幅節約' },
      multi_gen_gigabit: { title: '大家族 · 5回線', subtitle: '1000M · 家族サブ回線構成' },
    },
    resetBtn: 'リセット',
    copyReport: '比較レポートをコピー',
    yuanUnit: '¥',
    yuanPerMonth: '/月',
    yuanPerYear: '/年',
    gbUnit: 'GB',
    minUnit: '分',
    cardUnit: '回線',
    broadbandSectionTitle: '1. 光回線速度プランと個別契約の設定',
    speedTierLabel: '回線速度ランク（クリックで参考月額を反映）',
    speedTierHint: '個別契約とセットプランを同一の回線速度条件で比較します',
    standaloneBroadbandFeeLabel: '個別契約 · 光回線月額料金',
    standaloneContractTitle: '個別契約 · 契約特典・割引',
    discountPctLabel: '初年度割引率（%）',
    discountPctHint: '例：10 を入力すると初年度基本料が 10% 割引',
    rebateLabel: '初年度キャッシュバック・還元（年額）',
    mobileSectionTitle: '2. モバイル回線数（1〜6回線）と各回線の個別プラン',
    lineCountLabel: '家族のモバイル回線数',
    batchSetTierLabel: '全回線を一括設定：',
    lineCardTitle: idx => `${idx}回線目`,
    mobileTiers: {
      light: { title: 'ライト', badge: '20GB·100分·¥29' },
      standard: { title: '標準', badge: '40GB·300分·¥49' },
      plus: { title: '大容量', badge: '80GB·500分·¥79' },
      unlimited: { title: '無制限級', badge: '150GB·1000分·¥119' },
      custom: { title: 'カスタム', badge: '自由設定' },
    },
    lineFeeLabel: '月額料金',
    lineDataLabel: 'データ容量 (GB/月)',
    lineVoiceLabel: '通話 (分/月)',
    bundleSectionTitle: '3. 光＋モバイル セットプラン設定',
    bundleBaseFeeLabel: 'セット基本月額料金（光＋主回線）',
    bundleIncludedLinesLabel: '基本料金に含まれる回線数',
    bundleExtraCountLabel: count => `追加の有料家族回線数：${count} 回線`,
    bundleExtraSimFeeLabel: '追加家族回線 1回線あたり月額',
    bundleSharedDataLabel: 'セット共有データ容量 (GB/月)',
    bundleSharedVoiceLabel: 'セット共有通話時間 (分/月)',
    bundleContractTitle: 'セットプラン · 契約特典・割引',
    overageSectionTitle: '4. 超過データ単価と年間超過データ見込み',
    overageUnitPriceLabel: '超過データ単価（1GBあたり）',
    annualOverageGbLabel: '年間超過データ見込み（GB/年）',
    overageZeroBtn: '0 に設定（超過なし）',
    overageHint: '超過料金 = 超過単価 × 年間超過GB。初年度割引の対象外として両プランの年額に直接加算されます',
    validationTitle: '入力値を確認してください',
    errors: {
      INVALID_LINE_COUNT: '回線数は 1〜6 の整数を指定してください。',
      INVALID_BUNDLE_INCLUDED_LINES: 'セット基本料金に含まれる回線数は 1〜3 の整数を指定してください。',
      INVALID_BROADBAND_FEE: '光回線月額は 0 以上の有効な数値を入力してください。',
      INVALID_MOBILE_LINE_FEE: '各モバイル回線の月額は 0 以上の有効な数値を入力してください。',
      INVALID_MOBILE_LINE_QUOTA: 'データ容量・通話時間は 0 以上の有効な数値を入力してください。',
      INVALID_BUNDLE_FEE: 'セット基本月額・追加回線月額は 0 以上の数値を入力してください。',
      INVALID_BUNDLE_QUOTA: '共有データ容量・通話時間は 0 以上の数値を入力してください。',
      INVALID_DISCOUNT_PCT: '初年度割引率は 0〜100 の数値を入力してください。',
      INVALID_REBATE: '初年度還元額は 0 以上の有効な数値を入力してください。',
      INVALID_OVERAGE_PRICE: '超過データ単価は 0 以上の数値を入力してください。',
      INVALID_OVERAGE_GB: `年間超過データ見込みは 0〜${MAX_OVERAGE_GB} GB の範囲で入力してください。`,
      OUT_OF_RANGE: `1項目の金額は ${MAX_MONEY_INPUT.toLocaleString('en-US')} 以下にしてください。`,
    },
    kpiStandaloneTitle: '個別契約 年間総額',
    kpiBundleTitle: 'セットプラン 年間総額',
    kpiMonthlySub: monthly => `月平均 ${monthly}/月`,
    kpiWinnerTitle: 'おすすめプラン',
    kpiWinnerStandalone: '個別契約がお得',
    kpiWinnerBundle: 'セットプランがお得',
    kpiWinnerTie: '同額',
    kpiWinnerSaveSub: (annual, monthly) => `年間 ${annual} 節約（約 ${monthly}/月）`,
    kpiWinnerTieSub: '年間総額が同額のため、データ容量や特典で比較してください',
    kpiBreakevenTitle: 'セット割の損益分岐点',
    kpiBreakevenAt1: '1回線目からお得',
    kpiBreakevenAtK: k => `${k}回線以上で逆転`,
    kpiBreakevenNever: '1〜6回線では逆転せず',
    kpiBreakevenSubAt1: '1回線のみの契約でもセットプランが最安です',
    kpiBreakevenSubAtK: k => `1〜${k - 1}回線は個別がお得、${k}回線以上でセットが逆転`,
    kpiBreakevenSubNever: '現在の料金設定では 1〜6回線すべて個別契約が有利（または同額）',
    formulaBanner: (sAnnual, bAnnual, sDiscount, bDiscount, overage) =>
      `年間実質費用 = 12ヶ月基本・追加料 − 初年度割引/還元（個別 −${sDiscount}、セット −${bDiscount}）+ 超過料 ${overage} ⇒ 個別 ${sAnnual} vs セット ${bAnnual}。`,
    breakdownTitle: '個別契約 vs セットプラン · 年間費用内訳比較',
    breakdownSubtitle: '12ヶ月ベースの基本料・追加回線・初年度割引・超過データ料を横並びで比較',
    colItem: '項目',
    colStandalone: '個別契約（光＋各SIM）',
    colBundle: 'セットプラン（光＋家族割）',
    colDiff: '差額（個別 − セット）',
    rowBroadbandOrBase: '光回線 / セット基本料金（12ヶ月）',
    rowMobilePrimary: '個別モバイル回線料金合計（12ヶ月）',
    rowExtraSim: count => `セット追加回線料金（${count}回線 × 12ヶ月）`,
    rowGrossAnnual: '割引前 年間基本料合計',
    rowContractDiscount: '初年度契約割引・キャッシュバック控除',
    rowAfterContract: '割引後 プラン年額',
    rowOverageCost: '年間超過データ料金',
    rowTotalAnnual: '年間総費用',
    rowMonthlyAvg: '月平均実質負担額',
    rowMonthlyDataQuota: '月間合計データ容量',
    rowMonthlyVoiceQuota: '月間合計通話時間',
    curveTitle: '回線数別 年間コスト推移（1〜6回線の順位変化）',
    curveSubtitle: '1〜6回線での年間総額の推移と、セット割が個別契約を逆転する分岐点を確認',
    curveXAxis: 'モバイル回線数',
    curveCurrentMarker: '現在',
    curveColCards: '回線数',
    curveColExtraSims: '追加回線',
    curveColStandalone: '個別年額',
    curveColBundle: 'セット年額',
    curveColDiff: '差額比較',
    curveColOrder: '安い順',
    cheapestBadge: '最安',
    crossoverBadge: '分岐逆転点',
    currentCountBadge: '現在値',
    orderBundleFirst: 'セット < 個別',
    orderStandaloneFirst: '個別 < セット',
    tieText: '同額',
    bundleSavesLabel: amt => `セットで ${amt} 得`,
    standaloneSavesLabel: amt => `個別で ${amt} 得`,
    sensitivityTitle: '超過データ容量 感度分析テーブル',
    sensitivitySubtitle: '年間超過データ量（GB/年）が変化した場合の両プラン年額と月平均を確認',
    sensColOverageGb: '年間超過容量',
    sensColOverageCost: '超過追加料金',
    sensColStandalone: '個別年額（月平均）',
    sensColBundle: 'セット年額（月平均）',
    sensColWinner: '優劣判定',
    sensCurrentTag: '現在想定',
    disclaimerTitle: '通信料金に関するご注意',
    disclaimerBody:
      '実際の通信料金はキャリア・地域・キャンペーン・解約金・家族割上限・速度制限条件により大きく異なります。本ツールの試算結果は参考目安であり、契約前に各社の最新料金表をご確認ください。',
    relatedToolsLabel: '関連する固定費管理ツール：',
    subscriptionLink: 'サブスク年間コスト計算機',
    monthlyBudgetLink: '月間家計予算プランナー',
    reportTitle: '光回線・スマホプラン年間コスト比較レポート',
  },
}

export default function BroadbandMobilePlanCostComparison() {
  const { language } = useI18n()
  const ui = UI_COPY[language] ?? UI_COPY['zh-CN']

  const [rawInput, setRawInput] = useState<BroadbandMobileRawInput>(DEFAULT_PRESET.input)
  const [activePreset, setActivePreset] = useState<BroadbandMobilePreset['id'] | null>(
    DEFAULT_PRESET.id
  )

  const parsed = useMemo(() => parseAndCalculateBroadbandMobile(rawInput), [rawInput])
  const result = 'data' in parsed ? parsed.data : null
  const errorCode = 'error' in parsed ? parsed.error : null

  const applyPreset = (preset: BroadbandMobilePreset) => {
    setActivePreset(preset.id)
    setRawInput(preset.input)
  }

  const updateField = <K extends keyof BroadbandMobileRawInput>(
    key: K,
    value: BroadbandMobileRawInput[K]
  ) => {
    setActivePreset(null)
    setRawInput(prev => ({ ...prev, [key]: value }))
  }

  const handleSpeedTierChange = (tier: BroadbandSpeedTier) => {
    const ref = BROADBAND_TIER_REFERENCES[tier]
    setActivePreset(null)
    setRawInput(prev => ({
      ...prev,
      broadbandSpeed: tier,
      standaloneBroadbandMonthlyFee: String(ref.standaloneMonthlyFee),
      bundleBaseMonthlyFee: String(ref.bundleBaseMonthlyFee),
      bundleSharedDataGb: String(ref.bundleSharedDataGb),
      bundleSharedVoiceMinutes: String(ref.bundleSharedVoiceMinutes),
    }))
  }

  const handleLineTierChange = (
    index: number,
    tier: Exclude<MobilePlanTierId, 'custom'>
  ) => {
    setActivePreset(null)
    setRawInput(prev => {
      const nextLines = prev.mobileLines.map((line, i) =>
        i === index ? makeLineFromTier(tier) : line
      )
      return { ...prev, mobileLines: nextLines }
    })
  }

  const handleBatchLineTier = (tier: Exclude<MobilePlanTierId, 'custom'>) => {
    setActivePreset(null)
    setRawInput(prev => ({
      ...prev,
      mobileLines: prev.mobileLines.map(() => makeLineFromTier(tier)),
    }))
  }

  const handleLineFieldChange = (
    index: number,
    field: 'monthlyFee' | 'dataGb' | 'voiceMinutes',
    value: string
  ) => {
    setActivePreset(null)
    setRawInput(prev => {
      const nextLines = prev.mobileLines.map((line, i) =>
        i === index ? { ...line, tier: 'custom' as const, [field]: value } : line
      )
      return { ...prev, mobileLines: nextLines }
    })
  }

  const copyReportText = useMemo(() => {
    if (!result) return ''
    const winnerText =
      result.cheaperPlan === 'bundle'
        ? ui.kpiWinnerBundle
        : result.cheaperPlan === 'standalone'
          ? ui.kpiWinnerStandalone
          : ui.kpiWinnerTie
    const lines = [
      `=== ${ui.reportTitle} ===`,
      `${result.broadbandSpeed} · ${result.mobileLineCount} ${ui.cardUnit}`,
      `${ui.kpiStandaloneTitle}: ${ui.yuanUnit}${formatMoney(result.standalone.totalAnnualCost)} (${ui.yuanUnit}${formatMoney(result.standalone.monthlyAverageCost)}${ui.yuanPerMonth})`,
      `${ui.kpiBundleTitle}: ${ui.yuanUnit}${formatMoney(result.bundle.totalAnnualCost)} (${ui.yuanUnit}${formatMoney(result.bundle.monthlyAverageCost)}${ui.yuanPerMonth})`,
      `${ui.kpiWinnerTitle}: ${winnerText} (${ui.yuanUnit}${formatMoney(result.annualDifference)}${ui.yuanPerYear})`,
      `${ui.kpiBreakevenTitle}: ${
        result.breakevenStatus === 'already_at_1'
          ? ui.kpiBreakevenAt1
          : result.breakevenStatus === 'switches_at_k' && result.breakevenCardCount !== null
            ? ui.kpiBreakevenAtK(result.breakevenCardCount)
            : ui.kpiBreakevenNever
      }`,
      '',
      `--- ${ui.curveTitle} ---`,
      ...result.cardCountCurve.map(
        pt =>
          `${pt.cardCount} ${ui.cardUnit}: Standalone ${ui.yuanUnit}${formatMoney(pt.standaloneAnnualCost)} | Bundle ${ui.yuanUnit}${formatMoney(pt.bundleAnnualCost)}`
      ),
      '',
      ui.disclaimerBody,
    ]
    return lines.join('\n')
  }, [result, ui])

  // SVG chart for 1-6 card count curve
  const curveSvg = useMemo(() => {
    if (!result || result.cardCountCurve.length === 0) return null
    const pts = result.cardCountCurve
    const width = 640
    const height = 240
    const padL = 56
    const padR = 24
    const padT = 20
    const padB = 38
    const plotW = width - padL - padR
    const plotH = height - padT - padB

    const allYs = pts.flatMap(p => [p.standaloneAnnualCost, p.bundleAnnualCost])
    const minY = Math.max(0, Math.min(...allYs) * 0.85)
    const maxY = Math.max(minY + 100, ...allYs) * 1.06

    const mapX = (cardCount: number) =>
      padL + ((cardCount - MIN_MOBILE_LINES) / (MAX_MOBILE_LINES - MIN_MOBILE_LINES)) * plotW
    const mapY = (y: number) => padT + plotH - ((y - minY) / (maxY - minY)) * plotH

    const standalonePolyline = pts
      .map(p => `${mapX(p.cardCount).toFixed(1)},${mapY(p.standaloneAnnualCost).toFixed(1)}`)
      .join(' ')
    const bundlePolyline = pts
      .map(p => `${mapX(p.cardCount).toFixed(1)},${mapY(p.bundleAnnualCost).toFixed(1)}`)
      .join(' ')

    return {
      width,
      height,
      padL,
      padR,
      padT,
      padB,
      plotW,
      plotH,
      minY,
      maxY,
      mapX,
      mapY,
      standalonePolyline,
      bundlePolyline,
    }
  }, [result])

  const currentPaidExtraSims = Math.max(0, rawInput.mobileLineCount - rawInput.bundleIncludedLines)

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Presets & Quick Actions */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
              <Sparkles className="w-4 h-4 text-teal-500" />
              <span>{ui.presetsTitle}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => applyPreset(DEFAULT_PRESET)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {ui.resetBtn}
              </button>
              {result && <CopyButton text={copyReportText} label={ui.copyReport} />}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {BROADBAND_MOBILE_PRESETS.map(preset => {
              const active = activePreset === preset.id
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`text-left p-3 rounded-lg border transition-colors ${
                    active
                      ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/40'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
                >
                  <div
                    className={`text-xs font-semibold ${
                      active
                        ? 'text-teal-700 dark:text-teal-300'
                        : 'text-gray-900 dark:text-gray-100'
                    }`}
                  >
                    {ui.presetLabels[preset.id].title}
                  </div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.presetLabels[preset.id].subtitle}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* 1. Broadband Tier & Standalone Setup */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Wifi className="w-4 h-4 text-teal-500" />
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {ui.broadbandSectionTitle}
            </h2>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
              {ui.speedTierLabel}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {BROADBAND_SPEED_ORDER.map(speed => {
                const active = rawInput.broadbandSpeed === speed
                const ref = BROADBAND_TIER_REFERENCES[speed]
                return (
                  <button
                    key={speed}
                    type="button"
                    onClick={() => handleSpeedTierChange(speed)}
                    className={`p-3 rounded-lg border text-left transition-colors ${
                      active
                        ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/40'
                        : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                    }`}
                  >
                    <div
                      className={`text-sm font-bold ${
                        active
                          ? 'text-teal-700 dark:text-teal-300'
                          : 'text-gray-900 dark:text-gray-100'
                      }`}
                    >
                      {speed}
                    </div>
                    <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5 tabular-nums">
                      {ui.yuanUnit}
                      {ref.standaloneMonthlyFee}
                      {ui.yuanPerMonth} · {ui.yuanUnit}
                      {ref.bundleBaseMonthlyFee}
                      {ui.yuanPerMonth}
                    </div>
                  </button>
                )
              })}
            </div>
            <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1.5">
              {ui.speedTierHint}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-gray-100 dark:border-gray-800">
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                {ui.standaloneBroadbandFeeLabel}
              </label>
              <input
                type="number"
                min={0}
                step="5"
                value={rawInput.standaloneBroadbandMonthlyFee}
                onChange={e => updateField('standaloneBroadbandMonthlyFee', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                {ui.standaloneContractTitle} · {ui.discountPctLabel}
              </label>
              <input
                type="number"
                min={0}
                max={100}
                step="1"
                value={rawInput.standaloneFirstYearDiscountPct}
                onChange={e => updateField('standaloneFirstYearDiscountPct', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
              />
              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                {ui.discountPctHint}
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                {ui.standaloneContractTitle} · {ui.rebateLabel}
              </label>
              <input
                type="number"
                min={0}
                step="10"
                value={rawInput.standaloneFirstYearRebate}
                onChange={e => updateField('standaloneFirstYearRebate', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
              />
            </div>
          </div>
        </div>

        {/* 2. Mobile Line Count & Individual Card Plans */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-teal-500" />
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.mobileSectionTitle}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-gray-500 dark:text-gray-400">{ui.batchSetTierLabel}</span>
              {MOBILE_TIER_ORDER.map(tier => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => handleBatchLineTier(tier)}
                  className="px-2 py-1 rounded border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 text-[11px]"
                >
                  {ui.mobileTiers[tier].title} (¥{MOBILE_TIER_REFERENCES[tier].monthlyFee})
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
              {ui.lineCountLabel}
            </label>
            <div className="grid grid-cols-6 gap-2 max-w-md">
              {[1, 2, 3, 4, 5, 6].map(n => {
                const active = rawInput.mobileLineCount === n
                return (
                  <button
                    key={n}
                    type="button"
                    onClick={() => updateField('mobileLineCount', n)}
                    className={`py-2 rounded-lg border text-xs font-semibold transition-colors ${
                      active
                        ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300'
                        : 'border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                    }`}
                  >
                    {n} {ui.cardUnit}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {rawInput.mobileLines.slice(0, rawInput.mobileLineCount).map((line, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/30 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                    {ui.lineCardTitle(idx + 1)}
                  </span>
                  <span className="text-[11px] px-1.5 py-0.5 rounded bg-gray-200/70 dark:bg-gray-700 text-gray-700 dark:text-gray-200">
                    {ui.mobileTiers[line.tier].title}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1">
                  {MOBILE_TIER_ORDER.map(tier => {
                    const active = line.tier === tier
                    return (
                      <button
                        key={tier}
                        type="button"
                        onClick={() => handleLineTierChange(idx, tier)}
                        className={`px-2 py-1 rounded text-[11px] border transition-colors ${
                          active
                            ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 font-medium'
                            : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-300'
                        }`}
                      >
                        {ui.mobileTiers[tier].title}
                      </button>
                    )
                  })}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] text-gray-600 dark:text-gray-400 mb-1">
                      {ui.lineFeeLabel}
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="1"
                      value={line.monthlyFee}
                      onChange={e => handleLineFieldChange(idx, 'monthlyFee', e.target.value)}
                      className="w-full px-2 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-gray-600 dark:text-gray-400 mb-1">
                      {ui.lineDataLabel}
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="5"
                      value={line.dataGb}
                      onChange={e => handleLineFieldChange(idx, 'dataGb', e.target.value)}
                      className="w-full px-2 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-gray-600 dark:text-gray-400 mb-1">
                      {ui.lineVoiceLabel}
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="50"
                      value={line.voiceMinutes}
                      onChange={e => handleLineFieldChange(idx, 'voiceMinutes', e.target.value)}
                      className="w-full px-2 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 3. Bundle Plan & 4. Data Overage */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Bundle Plan */}
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-teal-500" />
                <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {ui.bundleSectionTitle}
                </h2>
              </div>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 font-medium">
                {ui.bundleExtraCountLabel(currentPaidExtraSims)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {ui.bundleBaseFeeLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  step="10"
                  value={rawInput.bundleBaseMonthlyFee}
                  onChange={e => updateField('bundleBaseMonthlyFee', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {ui.bundleExtraSimFeeLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  step="5"
                  value={rawInput.bundleExtraSimMonthlyFee}
                  onChange={e => updateField('bundleExtraSimMonthlyFee', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.bundleIncludedLinesLabel}
              </label>
              <div className="grid grid-cols-3 gap-2 max-w-xs">
                {Array.from({ length: MAX_BUNDLE_INCLUDED_LINES }, (_, i) => i + 1).map(n => {
                  const active = rawInput.bundleIncludedLines === n
                  return (
                    <button
                      key={n}
                      type="button"
                      onClick={() => updateField('bundleIncludedLines', n)}
                      className={`py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                        active
                          ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300'
                          : 'border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                      }`}
                    >
                      {n} {ui.cardUnit}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {ui.bundleSharedDataLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  step="10"
                  value={rawInput.bundleSharedDataGb}
                  onChange={e => updateField('bundleSharedDataGb', e.target.value)}
                  className="w-full px-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {ui.bundleSharedVoiceLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  step="100"
                  value={rawInput.bundleSharedVoiceMinutes}
                  onChange={e => updateField('bundleSharedVoiceMinutes', e.target.value)}
                  className="w-full px-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-gray-100 dark:border-gray-800">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {ui.bundleContractTitle} · {ui.discountPctLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step="1"
                  value={rawInput.bundleFirstYearDiscountPct}
                  onChange={e => updateField('bundleFirstYearDiscountPct', e.target.value)}
                  className="w-full px-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {ui.bundleContractTitle} · {ui.rebateLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  step="10"
                  value={rawInput.bundleFirstYearRebate}
                  onChange={e => updateField('bundleFirstYearRebate', e.target.value)}
                  className="w-full px-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                />
              </div>
            </div>
          </div>

          {/* Data Overage */}
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Gauge className="w-4 h-4 text-teal-500" />
                <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {ui.overageSectionTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => updateField('annualOverageGb', '0')}
                className="px-2.5 py-1 text-[11px] font-medium rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                {ui.overageZeroBtn}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {ui.overageUnitPriceLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  step="1"
                  value={rawInput.overageUnitPricePerGb}
                  onChange={e => updateField('overageUnitPricePerGb', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {ui.annualOverageGbLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  max={MAX_OVERAGE_GB}
                  step="2"
                  value={rawInput.annualOverageGb}
                  onChange={e => updateField('annualOverageGb', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                />
              </div>
            </div>

            <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/40 text-xs text-gray-600 dark:text-gray-400">
              {ui.overageHint}
            </div>
          </div>
        </div>

        {/* Validation Error */}
        {errorCode && (
          <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-semibold text-red-700 dark:text-red-300">
                {ui.validationTitle}
              </div>
              <p className="text-xs text-red-600 dark:text-red-400 mt-0.5">
                {ui.errors[errorCode]}
              </p>
            </div>
          </div>
        )}

        {/* Results */}
        {result && (
          <>
            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiStandaloneTitle}
                </div>
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100 mt-1 tabular-nums">
                  {ui.yuanUnit}
                  {formatMoney(result.standalone.totalAnnualCost)}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 tabular-nums">
                  {ui.kpiMonthlySub(`${ui.yuanUnit}${formatMoney(result.standalone.monthlyAverageCost)}`)}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-teal-200 dark:border-teal-800/70 rounded-xl p-4">
                <div className="text-xs text-teal-600 dark:text-teal-400 font-medium">
                  {ui.kpiBundleTitle}
                </div>
                <div className="text-2xl font-bold text-teal-600 dark:text-teal-400 mt-1 tabular-nums">
                  {ui.yuanUnit}
                  {formatMoney(result.bundle.totalAnnualCost)}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 tabular-nums">
                  {ui.kpiMonthlySub(`${ui.yuanUnit}${formatMoney(result.bundle.monthlyAverageCost)}`)}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-emerald-200 dark:border-emerald-800/70 rounded-xl p-4">
                <div className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                  {ui.kpiWinnerTitle}
                </div>
                <div className="text-lg font-bold text-emerald-700 dark:text-emerald-300 mt-1.5">
                  {result.cheaperPlan === 'bundle'
                    ? ui.kpiWinnerBundle
                    : result.cheaperPlan === 'standalone'
                      ? ui.kpiWinnerStandalone
                      : ui.kpiWinnerTie}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 tabular-nums">
                  {result.cheaperPlan === 'tie'
                    ? ui.kpiWinnerTieSub
                    : ui.kpiWinnerSaveSub(
                        `${ui.yuanUnit}${formatMoney(result.annualDifference)}`,
                        `${ui.yuanUnit}${formatMoney(result.monthlyDifference)}`
                      )}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiBreakevenTitle}
                </div>
                <div className="text-xl font-bold text-gray-900 dark:text-gray-100 mt-1.5">
                  {result.breakevenStatus === 'already_at_1'
                    ? ui.kpiBreakevenAt1
                    : result.breakevenStatus === 'switches_at_k' &&
                        result.breakevenCardCount !== null
                      ? ui.kpiBreakevenAtK(result.breakevenCardCount)
                      : ui.kpiBreakevenNever}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                  {result.breakevenStatus === 'already_at_1'
                    ? ui.kpiBreakevenSubAt1
                    : result.breakevenStatus === 'switches_at_k' &&
                        result.breakevenCardCount !== null
                      ? ui.kpiBreakevenSubAtK(result.breakevenCardCount)
                      : ui.kpiBreakevenSubNever}
                </div>
              </div>
            </div>

            {/* Formula Transparency Banner */}
            <div className="p-3.5 rounded-xl border border-teal-200 dark:border-teal-900/50 bg-teal-50/70 dark:bg-teal-950/20 flex items-start gap-2.5 text-xs text-teal-800 dark:text-teal-200">
              <Info className="w-4 h-4 text-teal-600 dark:text-teal-400 flex-shrink-0 mt-0.5" />
              <span>
                {ui.formulaBanner(
                  formatMoney(result.standalone.totalAnnualCost),
                  formatMoney(result.bundle.totalAnnualCost),
                  formatMoney(result.standalone.contractDiscountTotal),
                  formatMoney(result.bundle.contractDiscountTotal),
                  formatMoney(result.standalone.overageAnnualCost)
                )}
              </span>
            </div>

            {/* Side-by-Side Annual Cost Breakdown */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
              <div>
                <div className="flex items-center gap-2">
                  <Scale className="w-4 h-4 text-teal-500" />
                  <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {ui.breakdownTitle}
                  </h2>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.breakdownSubtitle}
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-3 text-left font-medium">{ui.colItem}</th>
                      <th className="py-2 px-3 text-right font-medium">{ui.colStandalone}</th>
                      <th className="py-2 px-3 text-right font-medium">{ui.colBundle}</th>
                      <th className="py-2 pl-3 text-right font-medium">{ui.colDiff}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    <tr>
                      <td className="py-2.5 pr-3 text-gray-700 dark:text-gray-300">
                        {ui.rowBroadbandOrBase}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums">
                        {ui.yuanUnit}
                        {formatMoney(result.standalone.broadbandAnnualBeforeDiscount)}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums">
                        {ui.yuanUnit}
                        {formatMoney(result.bundle.broadbandAnnualBeforeDiscount)}
                      </td>
                      <td className="py-2.5 pl-3 text-right tabular-nums text-gray-500">
                        {ui.yuanUnit}
                        {formatMoney(
                          result.standalone.broadbandAnnualBeforeDiscount -
                            result.bundle.broadbandAnnualBeforeDiscount
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-3 text-gray-700 dark:text-gray-300">
                        {ui.rowMobilePrimary}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums">
                        {ui.yuanUnit}
                        {formatMoney(result.standalone.mobilePrimaryAnnualBeforeDiscount)}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-gray-400">
                        {ui.yuanUnit}0.00
                      </td>
                      <td className="py-2.5 pl-3 text-right tabular-nums text-gray-500">
                        {ui.yuanUnit}
                        {formatMoney(result.standalone.mobilePrimaryAnnualBeforeDiscount)}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-3 text-gray-700 dark:text-gray-300">
                        {ui.rowExtraSim(result.paidExtraSimCount)}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-gray-400">
                        {ui.yuanUnit}0.00
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums">
                        {ui.yuanUnit}
                        {formatMoney(result.bundle.extraSimAnnualBeforeDiscount)}
                      </td>
                      <td className="py-2.5 pl-3 text-right tabular-nums text-gray-500">
                        {ui.yuanUnit}
                        {formatMoney(-result.bundle.extraSimAnnualBeforeDiscount)}
                      </td>
                    </tr>
                    <tr className="bg-gray-50/50 dark:bg-gray-800/25">
                      <td className="py-2.5 pr-3 font-medium text-gray-800 dark:text-gray-200">
                        {ui.rowGrossAnnual}
                      </td>
                      <td className="py-2.5 px-3 text-right font-medium tabular-nums">
                        {ui.yuanUnit}
                        {formatMoney(result.standalone.grossAnnualPlanFee)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-medium tabular-nums">
                        {ui.yuanUnit}
                        {formatMoney(result.bundle.grossAnnualPlanFee)}
                      </td>
                      <td className="py-2.5 pl-3 text-right tabular-nums">
                        {ui.yuanUnit}
                        {formatMoney(
                          result.standalone.grossAnnualPlanFee -
                            result.bundle.grossAnnualPlanFee
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-3 text-gray-700 dark:text-gray-300">
                        {ui.rowContractDiscount}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-emerald-600 dark:text-emerald-400">
                        -{ui.yuanUnit}
                        {formatMoney(result.standalone.contractDiscountTotal)}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-emerald-600 dark:text-emerald-400">
                        -{ui.yuanUnit}
                        {formatMoney(result.bundle.contractDiscountTotal)}
                      </td>
                      <td className="py-2.5 pl-3 text-right tabular-nums text-gray-500">
                        {ui.yuanUnit}
                        {formatMoney(
                          -(
                            result.standalone.contractDiscountTotal -
                            result.bundle.contractDiscountTotal
                          )
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-3 text-gray-700 dark:text-gray-300">
                        {ui.rowOverageCost}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums">
                        {ui.yuanUnit}
                        {formatMoney(result.standalone.overageAnnualCost)}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums">
                        {ui.yuanUnit}
                        {formatMoney(result.bundle.overageAnnualCost)}
                      </td>
                      <td className="py-2.5 pl-3 text-right tabular-nums text-gray-400">
                        {ui.yuanUnit}0.00
                      </td>
                    </tr>
                    <tr className="bg-teal-50/40 dark:bg-teal-950/20 font-bold">
                      <td className="py-3 pr-3 text-gray-900 dark:text-gray-100">
                        {ui.rowTotalAnnual}
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums text-gray-900 dark:text-gray-100">
                        {ui.yuanUnit}
                        {formatMoney(result.standalone.totalAnnualCost)}
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums text-teal-700 dark:text-teal-300">
                        {ui.yuanUnit}
                        {formatMoney(result.bundle.totalAnnualCost)}
                      </td>
                      <td
                        className={`py-3 pl-3 text-right tabular-nums ${
                          result.bundleSavings > 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : result.bundleSavings < 0
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-gray-500'
                        }`}
                      >
                        {result.bundleSavings >= 0 ? '+' : '-'}
                        {ui.yuanUnit}
                        {formatMoney(Math.abs(result.bundleSavings))}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-3 text-gray-700 dark:text-gray-300">
                        {ui.rowMonthlyAvg}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold tabular-nums">
                        {ui.yuanUnit}
                        {formatMoney(result.standalone.monthlyAverageCost)}
                        {ui.yuanPerMonth}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold tabular-nums">
                        {ui.yuanUnit}
                        {formatMoney(result.bundle.monthlyAverageCost)}
                        {ui.yuanPerMonth}
                      </td>
                      <td className="py-2.5 pl-3 text-right tabular-nums text-gray-500">
                        {ui.yuanUnit}
                        {formatMoney(result.monthlyDifference)}
                        {ui.yuanPerMonth}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-3 text-gray-500 dark:text-gray-400">
                        {ui.rowMonthlyDataQuota}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-gray-600 dark:text-gray-300">
                        {result.standalone.totalDataGbPerMonth} {ui.gbUnit}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-gray-600 dark:text-gray-300">
                        {result.bundle.totalDataGbPerMonth} {ui.gbUnit}
                      </td>
                      <td className="py-2.5 pl-3 text-right tabular-nums text-gray-400">
                        {result.bundle.totalDataGbPerMonth -
                          result.standalone.totalDataGbPerMonth >
                        0
                          ? '+'
                          : ''}
                        {result.bundle.totalDataGbPerMonth -
                          result.standalone.totalDataGbPerMonth}{' '}
                        {ui.gbUnit}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-3 text-gray-500 dark:text-gray-400">
                        {ui.rowMonthlyVoiceQuota}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-gray-600 dark:text-gray-300">
                        {result.standalone.totalVoiceMinutesPerMonth} {ui.minUnit}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-gray-600 dark:text-gray-300">
                        {result.bundle.totalVoiceMinutesPerMonth} {ui.minUnit}
                      </td>
                      <td className="py-2.5 pl-3 text-right tabular-nums text-gray-400">
                        {result.bundle.totalVoiceMinutesPerMonth -
                          result.standalone.totalVoiceMinutesPerMonth >
                        0
                          ? '+'
                          : ''}
                        {result.bundle.totalVoiceMinutesPerMonth -
                          result.standalone.totalVoiceMinutesPerMonth}{' '}
                        {ui.minUnit}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* 1-6 Card Count Curve + Ranking Flip Table */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-teal-500" />
                    <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {ui.curveTitle}
                    </h2>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.curveSubtitle}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[11px]">
                  <span className="flex items-center gap-1.5 text-gray-600 dark:text-gray-300">
                    <span className="w-3 h-0.5 bg-slate-500 inline-block" />
                    {ui.colStandalone}
                  </span>
                  <span className="flex items-center gap-1.5 text-gray-600 dark:text-gray-300">
                    <span className="w-3 h-0.5 bg-teal-500 inline-block" />
                    {ui.colBundle}
                  </span>
                </div>
              </div>

              {curveSvg && (
                <div className="overflow-x-auto">
                  <svg
                    viewBox={`0 0 ${curveSvg.width} ${curveSvg.height}`}
                    className="w-full min-w-[480px] max-h-64"
                    role="img"
                    aria-label={ui.curveTitle}
                  >
                    {[0, 0.25, 0.5, 0.75, 1].map(ratio => {
                      const val = curveSvg.minY + (curveSvg.maxY - curveSvg.minY) * ratio
                      const y = curveSvg.mapY(val)
                      return (
                        <g key={ratio}>
                          <line
                            x1={curveSvg.padL}
                            y1={y}
                            x2={curveSvg.width - curveSvg.padR}
                            y2={y}
                            stroke="currentColor"
                            className="text-gray-200 dark:text-gray-800"
                            strokeDasharray="3 3"
                          />
                          <text
                            x={curveSvg.padL - 6}
                            y={y + 3}
                            textAnchor="end"
                            className="fill-gray-400 text-[10px]"
                          >
                            {formatCompactMoney(val)}
                          </text>
                        </g>
                      )
                    })}

                    {/* Current line count marker */}
                    <line
                      x1={curveSvg.mapX(result.mobileLineCount)}
                      y1={curveSvg.padT}
                      x2={curveSvg.mapX(result.mobileLineCount)}
                      y2={curveSvg.height - curveSvg.padB}
                      stroke="#f59e0b"
                      strokeWidth="1.5"
                      strokeDasharray="4 3"
                    />
                    <text
                      x={Math.min(
                        curveSvg.width - 70,
                        curveSvg.mapX(result.mobileLineCount) + 4
                      )}
                      y={curveSvg.padT + 11}
                      className="fill-amber-600 dark:fill-amber-400 text-[10px] font-medium"
                    >
                      {ui.curveCurrentMarker}: {result.mobileLineCount}
                    </text>

                    <polyline
                      fill="none"
                      stroke="#64748b"
                      strokeWidth="2.3"
                      points={curveSvg.standalonePolyline}
                    />
                    <polyline
                      fill="none"
                      stroke="#14b8a6"
                      strokeWidth="2.3"
                      points={curveSvg.bundlePolyline}
                    />

                    {result.cardCountCurve.map(pt => {
                      const cx = curveSvg.mapX(pt.cardCount)
                      const cyS = curveSvg.mapY(pt.standaloneAnnualCost)
                      const cyB = curveSvg.mapY(pt.bundleAnnualCost)
                      return (
                        <g key={pt.cardCount}>
                          <circle cx={cx} cy={cyS} r="3.5" fill="#64748b" />
                          <circle cx={cx} cy={cyB} r="3.5" fill="#14b8a6" />
                          <text
                            x={cx}
                            y={curveSvg.height - 16}
                            textAnchor="middle"
                            className="fill-gray-500 text-[10px]"
                          >
                            {pt.cardCount} {ui.cardUnit}
                          </text>
                        </g>
                      )
                    })}

                    <text
                      x={curveSvg.padL + curveSvg.plotW / 2}
                      y={curveSvg.height - 2}
                      textAnchor="middle"
                      className="fill-gray-500 text-[10px]"
                    >
                      {ui.curveXAxis}
                    </text>
                  </svg>
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-3 text-left font-medium">{ui.curveColCards}</th>
                      <th className="py-2 px-3 text-right font-medium">{ui.curveColExtraSims}</th>
                      <th className="py-2 px-3 text-right font-medium">{ui.curveColStandalone}</th>
                      <th className="py-2 px-3 text-right font-medium">{ui.curveColBundle}</th>
                      <th className="py-2 px-3 text-right font-medium">{ui.curveColDiff}</th>
                      <th className="py-2 pl-3 text-right font-medium">{ui.curveColOrder}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {result.cardCountCurve.map(pt => {
                      const isCurrent = pt.cardCount === result.mobileLineCount
                      return (
                        <tr
                          key={pt.cardCount}
                          className={
                            isCurrent
                              ? 'bg-teal-50/50 dark:bg-teal-950/20'
                              : pt.isCrossoverToBundle
                                ? 'bg-emerald-50/40 dark:bg-emerald-950/15'
                                : ''
                          }
                        >
                          <td className="py-2.5 pr-3 font-semibold text-gray-900 dark:text-gray-100">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span>
                                {pt.cardCount} {ui.cardUnit}
                              </span>
                              {isCurrent && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-teal-100 dark:bg-teal-900/50 text-teal-700 dark:text-teal-300 font-medium">
                                  {ui.currentCountBadge}
                                </span>
                              )}
                              {pt.isCrossoverToBundle && (
                                <span className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 font-medium">
                                  <CheckCircle2 className="w-3 h-3" />
                                  {ui.crossoverBadge}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right tabular-nums text-gray-600 dark:text-gray-400">
                            {pt.paidExtraSimCount} {ui.cardUnit}
                          </td>
                          <td className="py-2.5 px-3 text-right tabular-nums">
                            {ui.yuanUnit}
                            {formatMoney(pt.standaloneAnnualCost)}
                          </td>
                          <td className="py-2.5 px-3 text-right tabular-nums font-medium text-teal-700 dark:text-teal-300">
                            {ui.yuanUnit}
                            {formatMoney(pt.bundleAnnualCost)}
                          </td>
                          <td className="py-2.5 px-3 text-right tabular-nums">
                            {pt.cheaperPlan === 'tie' ? (
                              <span className="text-gray-400">{ui.tieText}</span>
                            ) : pt.bundleSavings > 0 ? (
                              <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                                {ui.bundleSavesLabel(formatMoney(pt.bundleSavings))}
                              </span>
                            ) : (
                              <span className="text-amber-600 dark:text-amber-400 font-medium">
                                {ui.standaloneSavesLabel(formatMoney(-pt.bundleSavings))}
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 pl-3 text-right font-medium">
                            {pt.cheaperPlan === 'tie' ? (
                              <span className="text-gray-400">{ui.tieText}</span>
                            ) : pt.cheaperPlan === 'bundle' ? (
                              <span className="text-teal-600 dark:text-teal-400">
                                {ui.orderBundleFirst}
                              </span>
                            ) : (
                              <span className="text-slate-600 dark:text-slate-300">
                                {ui.orderStandaloneFirst}
                              </span>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Overage Sensitivity Table */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
              <div>
                <div className="flex items-center gap-2">
                  <Gauge className="w-4 h-4 text-teal-500" />
                  <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {ui.sensitivityTitle}
                  </h2>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.sensitivitySubtitle}
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-3 text-left font-medium">{ui.sensColOverageGb}</th>
                      <th className="py-2 px-3 text-right font-medium">
                        {ui.sensColOverageCost}
                      </th>
                      <th className="py-2 px-3 text-right font-medium">{ui.sensColStandalone}</th>
                      <th className="py-2 px-3 text-right font-medium">{ui.sensColBundle}</th>
                      <th className="py-2 pl-3 text-right font-medium">{ui.sensColWinner}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {result.overageSensitivity.map(row => (
                      <tr
                        key={row.annualOverageGb}
                        className={row.isCurrent ? 'bg-teal-50/40 dark:bg-teal-950/20' : ''}
                      >
                        <td className="py-2.5 pr-3 font-medium text-gray-900 dark:text-gray-100">
                          <div className="flex items-center gap-1.5">
                            <span className="tabular-nums">
                              {row.annualOverageGb} {ui.gbUnit}
                            </span>
                            {row.isCurrent && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-teal-100 dark:bg-teal-900/50 text-teal-700 dark:text-teal-300">
                                {ui.sensCurrentTag}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums text-gray-600 dark:text-gray-300">
                          +{ui.yuanUnit}
                          {formatMoney(row.overageAnnualCost)}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums">
                          {ui.yuanUnit}
                          {formatMoney(row.standaloneAnnualCost)}{' '}
                          <span className="text-gray-400">
                            ({ui.yuanUnit}
                            {formatMoney(row.standaloneMonthlyAvg)}
                            {ui.yuanPerMonth})
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums font-medium text-teal-700 dark:text-teal-300">
                          {ui.yuanUnit}
                          {formatMoney(row.bundleAnnualCost)}{' '}
                          <span className="text-gray-400 font-normal">
                            ({ui.yuanUnit}
                            {formatMoney(row.bundleMonthlyAvg)}
                            {ui.yuanPerMonth})
                          </span>
                        </td>
                        <td className="py-2.5 pl-3 text-right tabular-nums">
                          {row.cheaperPlan === 'tie' ? (
                            <span className="text-gray-400">{ui.tieText}</span>
                          ) : row.bundleSavings > 0 ? (
                            <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                              {ui.bundleSavesLabel(formatMoney(row.bundleSavings))}
                            </span>
                          ) : (
                            <span className="text-amber-600 dark:text-amber-400 font-medium">
                              {ui.standaloneSavesLabel(formatMoney(-row.bundleSavings))}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* Disclaimer & Related Links */}
        <div className="bg-gray-50 dark:bg-gray-900/60 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-2.5">
          <div className="flex items-start gap-2 text-xs text-gray-600 dark:text-gray-400">
            <Info className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-gray-800 dark:text-gray-200">
                {ui.disclaimerTitle}：
              </span>
              {ui.disclaimerBody}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs pt-1">
            <span className="text-gray-500 dark:text-gray-400">{ui.relatedToolsLabel}</span>
            <Link
              to="/misc/subscription-cost-calculator"
              className="inline-flex items-center gap-1 text-teal-600 dark:text-teal-400 hover:underline font-medium"
            >
              {ui.subscriptionLink}
              <ArrowRight className="w-3 h-3" />
            </Link>
            <Link
              to="/misc/monthly-budget-planner"
              className="inline-flex items-center gap-1 text-teal-600 dark:text-teal-400 hover:underline font-medium"
            >
              {ui.monthlyBudgetLink}
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
