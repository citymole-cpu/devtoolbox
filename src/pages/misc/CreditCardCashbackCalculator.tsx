import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  MAX_CARDS,
  calculateCreditCardCashback,
  type CardEvaluationResult,
  type CashbackError,
  type CashbackErrorCode,
  type CreditCardCashbackInput,
  type CreditCardCashbackResult,
  type CreditCardInput,
  type ExpiryRiskLevel,
  type FeeWaiverStatus,
  type SpendCategory,
  type WaiverMode,
} from '../../lib/creditCardCashbackCalculator'
import {
  AlertCircle,
  AlertTriangle,
  Award,
  BarChart3,
  CheckCircle2,
  CreditCard,
  Info,
  Layers,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
} from 'lucide-react'

interface ScenarioPreset {
  id: string
  input: CreditCardCashbackInput
  label: Record<Language, string>
}

const DEFAULT_CARDS: CreditCardInput[] = [
  {
    id: 'card-1',
    name: '日常免年费返现卡',
    annualFee: '0',
    diningCashbackPct: '1.5',
    groceryCashbackPct: '1.5',
    transportCashbackPct: '1.0',
    otherCashbackPct: '1.0',
    pointsPerYuan: '1',
    yuanPer10kPoints: '10',
    pointsExpiryMonths: '36',
    waiverSpendThreshold: '0',
    waiverSwipeThreshold: '0',
  },
  {
    id: 'card-2',
    name: '高返现年费主力卡',
    annualFee: '480',
    diningCashbackPct: '3.0',
    groceryCashbackPct: '2.0',
    transportCashbackPct: '2.0',
    otherCashbackPct: '1.5',
    pointsPerYuan: '2',
    yuanPer10kPoints: '20',
    pointsExpiryMonths: '12',
    waiverSpendThreshold: '60000',
    waiverSwipeThreshold: '0',
  },
  {
    id: 'card-3',
    name: '餐饮商旅权益卡',
    annualFee: '300',
    diningCashbackPct: '5.0',
    groceryCashbackPct: '0.5',
    transportCashbackPct: '3.0',
    otherCashbackPct: '0.5',
    pointsPerYuan: '1.5',
    yuanPer10kPoints: '15',
    pointsExpiryMonths: '24',
    waiverSpendThreshold: '30000',
    waiverSwipeThreshold: '120',
  },
]

const DEFAULT_INPUT: CreditCardCashbackInput = {
  monthlySpend: '4500',
  monthlySwipes: '18',
  diningSharePct: '35',
  grocerySharePct: '25',
  transportSharePct: '15',
  otherSharePct: '25',
  waiverMode: 'either',
  cards: DEFAULT_CARDS,
}

const PRESETS: ScenarioPreset[] = [
  {
    id: 'balanced-3-cards',
    input: DEFAULT_INPUT,
    label: {
      'zh-CN': '三卡均衡对比 (月消费 4,500)',
      'en-US': '3-Card Balanced (4,500/mo)',
      'ja-JP': '3枚バランス比較 (月4,500)',
    },
  },
  {
    id: 'low-spend-free-wins',
    input: {
      monthlySpend: '1500',
      monthlySwipes: '6',
      diningSharePct: '30',
      grocerySharePct: '30',
      transportSharePct: '15',
      otherSharePct: '25',
      waiverMode: 'either',
      cards: [
        { ...DEFAULT_CARDS[0], name: '免年费基础卡' },
        {
          ...DEFAULT_CARDS[1],
          name: '刚性年费高端卡',
          annualFee: '600',
          waiverSpendThreshold: '0',
          waiverSwipeThreshold: '0',
        },
      ],
    },
    label: {
      'zh-CN': '低消费场景 (免年费反超)',
      'en-US': 'Low Spend (No-Fee Wins)',
      'ja-JP': '少額利用 (年会費無料が優位)',
    },
  },
  {
    id: 'dining-heavy',
    input: {
      monthlySpend: '6000',
      monthlySwipes: '22',
      diningSharePct: '60',
      grocerySharePct: '15',
      transportSharePct: '15',
      otherSharePct: '10',
      waiverMode: 'either',
      cards: DEFAULT_CARDS,
    },
    label: {
      'zh-CN': '餐饮高频 (分类返现胜出)',
      'en-US': 'Dining Heavy (Category Bonus)',
      'ja-JP': '外食多め (カテゴリ高還元)',
    },
  },
  {
    id: 'high-spend-waiver',
    input: {
      monthlySpend: '12000',
      monthlySwipes: '30',
      diningSharePct: '30',
      grocerySharePct: '25',
      transportSharePct: '20',
      otherSharePct: '25',
      waiverMode: 'either',
      cards: DEFAULT_CARDS,
    },
    label: {
      'zh-CN': '高消费达标免年费',
      'en-US': 'High Spend (Fee Waived)',
      'ja-JP': '高額利用 (年会費免除達成)',
    },
  },
  {
    id: 'single-card-zero-pts',
    input: {
      monthlySpend: '3000',
      monthlySwipes: '12',
      diningSharePct: '35',
      grocerySharePct: '25',
      transportSharePct: '15',
      otherSharePct: '25',
      waiverMode: 'either',
      cards: [
        {
          id: 'card-1',
          name: '纯返现卡 (积分价值为 0)',
          annualFee: '0',
          diningCashbackPct: '2.0',
          groceryCashbackPct: '1.5',
          transportCashbackPct: '1.0',
          otherCashbackPct: '1.0',
          pointsPerYuan: '1',
          yuanPer10kPoints: '0',
          pointsExpiryMonths: '0',
          waiverSpendThreshold: '0',
          waiverSwipeThreshold: '0',
        },
      ],
    },
    label: {
      'zh-CN': '单卡纯返现 (积分值 0)',
      'en-US': 'Single Cashback Card (0-Pt Value)',
      'ja-JP': '単体キャッシュバック (ポイント価値0)',
    },
  },
]

const MONTHLY_SPEND_CHIPS = ['0', '1500', '3000', '5000', '10000', '15000']
const EXPIRY_CHIPS = ['0', '12', '24', '36']

const CARD_ACCENTS = [
  {
    border: 'border-brand-200 dark:border-brand-800/60',
    badge: 'bg-brand-100 dark:bg-brand-900/50 text-brand-700 dark:text-brand-300',
    bar: 'bg-brand-500',
  },
  {
    border: 'border-emerald-200 dark:border-emerald-800/60',
    badge: 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300',
    bar: 'bg-emerald-500',
  },
  {
    border: 'border-amber-200 dark:border-amber-800/60',
    badge: 'bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300',
    bar: 'bg-amber-500',
  },
]

function formatMoney(v: number): string {
  const abs = Math.abs(v).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  return v < 0 ? `-${abs}` : abs
}

function formatInt(v: number): string {
  return Math.round(v).toLocaleString('en-US')
}

interface UiStrings {
  presetsTitle: string
  resetBtn: string
  clearBtn: string
  copyReport: string
  spendSectionTitle: string
  monthlySpendLabel: string
  monthlySwipesLabel: string
  waiverModeLabel: string
  waiverModeEither: string
  waiverModeBoth: string
  categorySharesTitle: string
  shareSumLabel: (sum: number) => string
  autoBalanceBtn: string
  categories: Record<SpendCategory, string>
  cardsSectionTitle: string
  addCardBtn: string
  removeCardBtn: string
  cardLabel: (idx: number) => string
  cardNameLabel: string
  annualFeeLabel: string
  cashbackSectionLabel: string
  pointsPerYuanLabel: string
  yuanPer10kPointsLabel: string
  pointsExpiryLabel: string
  expiryNever: string
  expiryMonthsUnit: (m: number) => string
  waiverSpendLabel: string
  waiverSwipesLabel: string
  waiverHint: string
  kpiBestTitle: string
  kpiBestSub: (gap: string | null) => string
  kpiNetTitle: string
  kpiNetSub: (monthly: string, netRate: string) => string
  kpiAnnualSpendTitle: string
  kpiAnnualSpendSub: (swipes: string) => string
  kpiComboTitle: string
  kpiComboSub: (gain: string, hasGain: boolean) => string
  unitPerYear: string
  chartTitle: string
  chartSubtitle: string
  grossLabel: string
  feeLabel: string
  netLabel: string
  recommendedBadge: string
  rankBadge: (rank: number) => string
  tableTitle: string
  tableSubtitle: string
  thCard: string
  thGrossRate: string
  thCashback: string
  thPoints: string
  thEffectiveFee: string
  thNetBenefit: string
  thWaiverStatus: string
  pointsDetailLine: (pts: string, val: string) => string
  waiverStatuses: Record<FeeWaiverStatus, string>
  waiverGapLine: (spendGap: string, swipeGap: number) => string
  waiverUnfavorableWarn: (spendGap: string, fee: string) => string
  expiryTitle: string
  expirySubtitle: string
  expiryRiskBadges: Record<ExpiryRiskLevel, string>
  expiryZeroPointsNote: string
  expiryNeverNote: string
  expiryWindowLine: (months: number, earned: string, riskPts: string, riskVal: string) => string
  expiryAdviceHigh: string
  expiryAdviceModerate: string
  expiryAdviceLow: string
  breakevenTitle: string
  breakevenSubtitle: string
  crossoverHeader: string
  crossoverRateReason: string
  crossoverWaiverReason: string
  crossoverLine: (spend: string, fromName: string, toName: string, reason: string) => string
  noCrossoverNote: (winnerName: string) => string
  segmentLine: (from: string, to: string | null, winner: string) => string
  thMonthlySpend: string
  thRecommended: string
  comboTitle: string
  comboSubtitle: string
  comboGainNote: (comboTotal: string, gain: string) => string
  comboSingleEnoughNote: string
  adviceTitle: string
  adviceLowSpend: string
  adviceZeroSpend: string
  adviceCombo: string
  adviceWaiverTrap: string
  adviceGeneral: string
  disclaimer: string
  formatError: (err: CashbackError) => string
  defaultNewCardName: (idx: number) => string
  reportHeader: string
}

const UI_TEXT: Record<Language, UiStrings> = {
  'zh-CN': {
    presetsTitle: '快捷场景',
    resetBtn: '重置',
    clearBtn: '清空',
    copyReport: '复制对比报告',
    spendSectionTitle: '月均消费与分类占比',
    monthlySpendLabel: '月均消费总额（元）',
    monthlySwipesLabel: '月均刷卡次数（次）',
    waiverModeLabel: '双条件免年费判定',
    waiverModeEither: '满足金额或次数任一即免',
    waiverModeBoth: '需同时满足金额与次数',
    categorySharesTitle: '消费分类占比（总和须为 100%）',
    shareSumLabel: sum => `当前合计：${sum}%`,
    autoBalanceBtn: '自动配平「其他」',
    categories: {
      dining: '餐饮',
      grocery: '超市',
      transport: '交通',
      other: '其他',
    },
    cardsSectionTitle: '信用卡方案设置（最多 3 张）',
    addCardBtn: '添加信用卡',
    removeCardBtn: '移除',
    cardLabel: idx => `卡片 ${idx + 1}`,
    cardNameLabel: '卡片名称',
    annualFeeLabel: '标称年费（元/年）',
    cashbackSectionLabel: '分类返现比例（%）',
    pointsPerYuanLabel: '每消费 1 元得积分',
    yuanPer10kPointsLabel: '每万分估值（元）',
    pointsExpiryLabel: '积分有效期（月，0=长期）',
    expiryNever: '长期有效',
    expiryMonthsUnit: m => `${m}个月`,
    waiverSpendLabel: '免年费年消费额（元，0=无）',
    waiverSwipesLabel: '免年费年刷卡次数（次，0=无）',
    waiverHint: '若年费>0且两个免除条件均填 0，则视为刚性年费。',
    kpiBestTitle: '最划算推荐',
    kpiBestSub: gap => (gap !== null ? `领先第二名 ${gap}/年` : '当前仅对比 1 张卡'),
    kpiNetTitle: '最优卡扣费后年净收益',
    kpiNetSub: (monthly, netRate) => `月均 ${monthly} · 净回馈率 ${netRate}%`,
    kpiAnnualSpendTitle: '测算年消费总额',
    kpiAnnualSpendSub: swipes => `年刷卡约 ${swipes} 次`,
    kpiComboTitle: '分卡搭配潜力',
    kpiComboSub: (gain, hasGain) =>
      hasGain ? `分卡刷可多赚 ${gain}/年` : '单刷最优卡已覆盖最佳分类',
    unitPerYear: '/年',
    chartTitle: '各卡年收益与年费对比',
    chartSubtitle: '直观对比年返现+积分总价值、实际年费及扣费后净收益',
    grossLabel: '年总价值',
    feeLabel: '实际年费',
    netLabel: '年净收益',
    recommendedBadge: '最优推荐',
    rankBadge: r => `第 ${r} 名`,
    tableTitle: '信用卡详细收益与免年费判定表',
    tableSubtitle: '汇总各卡分类返现、积分估值、实际年费、免年费缺口与净收益',
    thCard: '卡片名称',
    thGrossRate: '综合毛回馈率',
    thCashback: '年返现金额',
    thPoints: '年积分 / 估值',
    thEffectiveFee: '实际年费',
    thNetBenefit: '年净收益',
    thWaiverStatus: '免年费判定与缺口',
    pointsDetailLine: (pts, val) => `${pts} 分（约 ${val} 元）`,
    waiverStatuses: {
      no_fee: '无年费',
      rigid_fee: '刚性年费（不可免）',
      waived: '已达标免年费',
      unmet: '未达标（需缴年费）',
    },
    waiverGapLine: (spendGap, swipeGap) => {
      const parts: string[] = []
      if (Number(spendGap.replace(/,/g, '')) > 0) parts.push(`金额差 ${spendGap} 元`)
      if (swipeGap > 0) parts.push(`次数差 ${swipeGap} 笔`)
      return parts.length > 0 ? `缺口：${parts.join(' / ')}` : ''
    },
    waiverUnfavorableWarn: (spendGap, fee) =>
      `还需多刷 ${spendGap} 元才能免 ${fee} 元年费，硬凑消费并不划算`,
    expiryTitle: '积分过期浪费提醒（按积分有效期估算）',
    expirySubtitle: '以每万分（10,000 分）为典型兑换门槛，估算有效期内可能因不足整档而浪费的积分',
    expiryRiskBadges: {
      none: '无过期风险',
      low: '低风险',
      moderate: '需留意到期',
      high: '高浪费风险',
    },
    expiryZeroPointsNote: '当前无有效积分价值（每 1 元积分=0 或每万分估值=0，或消费为 0）。',
    expiryNeverNote: '该卡积分长期有效，不会因过期造成浪费。',
    expiryWindowLine: (months, earned, riskPts, riskVal) =>
      `${months} 个月内预计累积 ${earned} 分；按万分起兑估算，约 ${riskPts} 分（约 ${riskVal} 元）可能面临过期/零头浪费。`,
    expiryAdviceHigh: '有效期内累计积分不足 10,000 分兑换门槛，可能整批过期作废，建议改用纯返现卡或长期有效积分卡。',
    expiryAdviceModerate: '有效期仅 1 年且存在零头余数，建议年底前关注小额兑换（如抵扣年费/咖啡券/里程零存）避免清零。',
    expiryAdviceLow: '积分有效期较充裕，定期按万分整档兑换即可把损耗降到最低。',
    breakevenTitle: '不同月消费额下的卡优劣临界点',
    breakevenSubtitle: '测算月均消费额变化时，哪张卡综合净收益最高及发生反超的临界点',
    crossoverHeader: '优劣反转临界点',
    crossoverRateReason: '回馈率差与年费抵消反超',
    crossoverWaiverReason: '达到免年费消费门槛',
    crossoverLine: (spend, fromName, toName, reason) =>
      `月消费达到 ${spend} 元时，「${toName}」反超「${fromName}」（${reason}）`,
    noCrossoverNote: winnerName =>
      `在 0–30,000+ 元常见月消费区间内，「${winnerName}」始终保持领先。`,
    segmentLine: (from, to, winner) =>
      to === null
        ? `月消费 ≥ ${from} 元：「${winner}」最优`
        : `月消费 ${from} – ${to} 元：「${winner}」最优`,
    thMonthlySpend: '月消费额',
    thRecommended: '最优卡',
    comboTitle: '分类返现分卡搭配建议',
    comboSubtitle: '不同消费场景使用该分类综合回报率最高的卡，对比单卡刷全场的收益差',
    comboGainNote: (comboTotal, gain) =>
      `若按上述各分类分别刷对应最优卡，年总毛回馈可达 ${comboTotal} 元，比单刷主卡多赚 ${gain} 元/年（未计分卡后对免年费门槛的影响）。`,
    comboSingleEnoughNote: '当前主推卡在主要消费分类上已足够领先，集中刷一张卡更省心且更易达到免年费门槛。',
    adviceTitle: '使用建议与避坑提示',
    adviceLowSpend: '消费较低时免年费卡优先：低消费额下返现总额有限，刚性年费或高门槛年费卡容易出现“倒贴年费”的负收益。',
    adviceZeroSpend: '当前月消费为 0：请优先保留免年费卡片，避免无消费却白白扣缴刚性年费。',
    adviceCombo: '多卡分类搭配：餐饮、商超、交通高返现比例差距较大时，可留一张高倍餐饮/商旅卡配一张通用免年费打底卡，但分卡后需注意每张卡是否仍能达标免年费。',
    adviceWaiverTrap: '警惕“为免年费而硬凑消费”：刷卡返现率通常在 0.5%–3%，若距离免年费还差上万元缺口，为省几百元年费而产生非必要支出绝对得不偿失，可直接致电客服询问积分抵年费或考虑销卡/降级。',
    adviceGeneral: '刷卡返现与积分规则常受商户类别码（MCC）、单月封顶上限及银行活动调整影响；建议每季度核对一次积分到期日与实际入账比例。',
    disclaimer: '注：以上测算基于静态比例与理想兑换估值估算，未包含单月返现上限、MCC 黑名单或分期利息，结果仅供参考。',
    formatError: err => formatErrorZh(err),
    defaultNewCardName: idx => `信用卡 ${idx + 1}`,
    reportHeader: '【信用卡返现与积分价值对比报告】',
  },
  'en-US': {
    presetsTitle: 'Quick Presets',
    resetBtn: 'Reset',
    clearBtn: 'Clear',
    copyReport: 'Copy Report',
    spendSectionTitle: 'Monthly Spend & Category Mix',
    monthlySpendLabel: 'Total Monthly Spend',
    monthlySwipesLabel: 'Monthly Swipes',
    waiverModeLabel: 'Dual-Condition Waiver Rule',
    waiverModeEither: 'Waive if either spend OR swipes met',
    waiverModeBoth: 'Require BOTH spend AND swipes',
    categorySharesTitle: 'Category Spend Shares (must sum to 100%)',
    shareSumLabel: sum => `Current sum: ${sum}%`,
    autoBalanceBtn: 'Auto-balance "Other"',
    categories: {
      dining: 'Dining',
      grocery: 'Grocery',
      transport: 'Transit',
      other: 'Other',
    },
    cardsSectionTitle: 'Credit Cards (Up to 3)',
    addCardBtn: 'Add Card',
    removeCardBtn: 'Remove',
    cardLabel: idx => `Card ${idx + 1}`,
    cardNameLabel: 'Card Name',
    annualFeeLabel: 'Annual Fee',
    cashbackSectionLabel: 'Category Cashback Rates (%)',
    pointsPerYuanLabel: 'Points per 1 Unit Spent',
    yuanPer10kPointsLabel: 'Value per 10,000 Pts',
    pointsExpiryLabel: 'Points Expiry (mos, 0=never)',
    expiryNever: 'Never',
    expiryMonthsUnit: m => `${m}m`,
    waiverSpendLabel: 'Waiver Annual Spend (0=none)',
    waiverSwipesLabel: 'Waiver Annual Swipes (0=none)',
    waiverHint: 'If annual fee > 0 and both waiver fields are 0, the fee is non-waivable.',
    kpiBestTitle: 'Best Card',
    kpiBestSub: gap => (gap !== null ? `Leads #2 by ${gap}/yr` : 'Single card evaluated'),
    kpiNetTitle: 'Best Annual Net Benefit',
    kpiNetSub: (monthly, netRate) => `${monthly}/mo · Net rate ${netRate}%`,
    kpiAnnualSpendTitle: 'Annual Spend',
    kpiAnnualSpendSub: swipes => `~${swipes} swipes/yr`,
    kpiComboTitle: 'Category Split Potential',
    kpiComboSub: (gain, hasGain) =>
      hasGain ? `+${gain}/yr by splitting categories` : 'Best single card already optimal',
    unitPerYear: '/yr',
    chartTitle: 'Annual Rewards vs. Fee Comparison',
    chartSubtitle: 'Compare gross rewards (cashback + points), effective annual fee, and net benefit',
    grossLabel: 'Gross Value',
    feeLabel: 'Effective Fee',
    netLabel: 'Net Benefit',
    recommendedBadge: 'Best Choice',
    rankBadge: r => `Rank #${r}`,
    tableTitle: 'Detailed Card Breakdown & Fee Waiver Check',
    tableSubtitle: 'Category cashback, points valuation, effective fee, waiver gap, and net gain',
    thCard: 'Card',
    thGrossRate: 'Gross Rate',
    thCashback: 'Cashback',
    thPoints: 'Points / Value',
    thEffectiveFee: 'Effective Fee',
    thNetBenefit: 'Net Benefit',
    thWaiverStatus: 'Fee Waiver Status',
    pointsDetailLine: (pts, val) => `${pts} pts (~${val})`,
    waiverStatuses: {
      no_fee: 'No Annual Fee',
      rigid_fee: 'Non-Waivable Fee',
      waived: 'Fee Waived',
      unmet: 'Not Waived (Fee Charged)',
    },
    waiverGapLine: (spendGap, swipeGap) => {
      const parts: string[] = []
      if (Number(spendGap.replace(/,/g, '')) > 0) parts.push(`Spend gap ${spendGap}`)
      if (swipeGap > 0) parts.push(`Swipe gap ${swipeGap}`)
      return parts.length > 0 ? `Gap: ${parts.join(' / ')}` : ''
    },
    waiverUnfavorableWarn: (spendGap, fee) =>
      `Needs ${spendGap} more spend just to waive ${fee} fee — overspending is not worth it`,
    expiryTitle: 'Points Expiry & Waste Reminder',
    expirySubtitle: 'Estimated against a 10,000-point redemption block within the validity window',
    expiryRiskBadges: {
      none: 'No Expiry Risk',
      low: 'Low Risk',
      moderate: 'Watch Expiry',
      high: 'High Waste Risk',
    },
    expiryZeroPointsNote: 'No active points value (points rate = 0, valuation = 0, or zero spend).',
    expiryNeverNote: 'Points do not expire on this card.',
    expiryWindowLine: (months, earned, riskPts, riskVal) =>
      `Earns ~${earned} pts over ${months} mos; ~${riskPts} pts (~${riskVal}) may expire unredeemed.`,
    expiryAdviceHigh: 'Points earned within validity fall below 10,000 pts — consider a cashback or non-expiring card.',
    expiryAdviceModerate: 'Short 12-month validity with leftover points — redeem small vouchers before year-end.',
    expiryAdviceLow: 'Validity window is generous; redeem in 10,000-point blocks periodically.',
    breakevenTitle: 'Monthly Spend Breakeven & Crossover Points',
    breakevenSubtitle: 'Shows which card wins across monthly spending tiers and where rankings flip',
    crossoverHeader: 'Crossover Thresholds',
    crossoverRateReason: 'Higher return offsets fee difference',
    crossoverWaiverReason: 'Annual spend unlocks fee waiver',
    crossoverLine: (spend, fromName, toName, reason) =>
      `At ${spend}/mo, "${toName}" overtakes "${fromName}" (${reason})`,
    noCrossoverNote: winnerName =>
      `"${winnerName}" stays #1 across the 0–30,000+ monthly spend range.`,
    segmentLine: (from, to, winner) =>
      to === null
        ? `≥ ${from}/mo: "${winner}" wins`
        : `${from} – ${to}/mo: "${winner}" wins`,
    thMonthlySpend: 'Monthly Spend',
    thRecommended: 'Winner',
    comboTitle: 'Category-by-Category Card Pairing',
    comboSubtitle: 'Top-earning card per category vs. putting everything on one card',
    comboGainNote: (comboTotal, gain) =>
      `Splitting categories earns ${comboTotal}/yr gross (+${gain}/yr vs. best single card, before checking split impact on waiver thresholds).`,
    comboSingleEnoughNote: 'Your top single card already covers the best categories cleanly while keeping fee waiver easier.',
    adviceTitle: 'Practical Takeaways',
    adviceLowSpend: 'Prioritize no-fee cards at low spend: fixed annual fees easily wipe out small cashback totals.',
    adviceZeroSpend: 'With zero spending, keep no-annual-fee cards so you do not pay a fee for zero rewards.',
    adviceCombo: 'Pair high-category cards with a flat no-fee card, while making sure split spend still meets fee-waiver thresholds.',
    adviceWaiverTrap: 'Do not force extra purchases solely to waive an annual fee — spending thousands extra to save a modest fee is a net loss.',
    adviceGeneral: 'Actual rewards depend on MCC coding, monthly caps, and issuer terms; check points expiry quarterly.',
    disclaimer: 'Note: Estimates assume constant category shares and static point valuations; caps, MCC exclusions, and interest are excluded. For reference only.',
    formatError: err => formatErrorEn(err),
    defaultNewCardName: idx => `Card ${idx + 1}`,
    reportHeader: '[Credit Card Cashback & Points Comparison Report]',
  },
  'ja-JP': {
    presetsTitle: 'プリセット',
    resetBtn: 'リセット',
    clearBtn: 'クリア',
    copyReport: 'レポートをコピー',
    spendSectionTitle: '月間利用額とカテゴリ構成比',
    monthlySpendLabel: '月平均利用総額',
    monthlySwipesLabel: '月平均利用回数',
    waiverModeLabel: '年会費免除条件の判定',
    waiverModeEither: '金額または回数のいずれかを満たせば免除',
    waiverModeBoth: '金額と回数の両方を満たす必要あり',
    categorySharesTitle: 'カテゴリ構成比（合計 100%）',
    shareSumLabel: sum => `現在の合計：${sum}%`,
    autoBalanceBtn: '「その他」で自動調整',
    categories: {
      dining: '外食',
      grocery: 'スーパー',
      transport: '交通',
      other: 'その他',
    },
    cardsSectionTitle: 'クレジットカード設定（最大3枚）',
    addCardBtn: 'カード追加',
    removeCardBtn: '削除',
    cardLabel: idx => `カード ${idx + 1}`,
    cardNameLabel: 'カード名',
    annualFeeLabel: '年会費（年額）',
    cashbackSectionLabel: 'カテゴリ別キャッシュバック率（%）',
    pointsPerYuanLabel: '1単位あたりの獲得ポイント',
    yuanPer10kPointsLabel: '10,000ptあたりの価値',
    pointsExpiryLabel: 'ポイント有効期限（月, 0=無期限）',
    expiryNever: '無期限',
    expiryMonthsUnit: m => `${m}ヶ月`,
    waiverSpendLabel: '免除条件：年間利用額（0=なし）',
    waiverSwipesLabel: '免除条件：年間利用回数（0=なし）',
    waiverHint: '年会費>0で両方の免除条件が0の場合、固定年会費となります。',
    kpiBestTitle: '最もお得なカード',
    kpiBestSub: gap => (gap !== null ? `2位との差 +${gap}/年` : '1枚のみ評価中'),
    kpiNetTitle: '最適カードの年間純利益',
    kpiNetSub: (monthly, netRate) => `月平均 ${monthly} ・ 実質還元率 ${netRate}%`,
    kpiAnnualSpendTitle: '年間利用総額',
    kpiAnnualSpendSub: swipes => `年間約 ${swipes} 回利用`,
    kpiComboTitle: 'カテゴリ使い分け効果',
    kpiComboSub: (gain, hasGain) =>
      hasGain ? `使い分けで年間 +${gain} 増` : '1枚集約で十分最適',
    unitPerYear: '/年',
    chartTitle: '年間還元価値と実質年会費の比較',
    chartSubtitle: '総還元額（キャッシュバック＋ポイント）、実質年会費、純利益を比較',
    grossLabel: '年間総還元',
    feeLabel: '実質年会費',
    netLabel: '年間純利益',
    recommendedBadge: '最優秀',
    rankBadge: r => `${r}位`,
    tableTitle: 'カード別収益・年会費免除判定一覧',
    tableSubtitle: 'カテゴリ還元、ポイント価値、実質年会費、免除不足分、純利益を集計',
    thCard: 'カード名',
    thGrossRate: '総還元率',
    thCashback: '年間キャッシュバック',
    thPoints: '年間ポイント / 価値',
    thEffectiveFee: '実質年会費',
    thNetBenefit: '年間純利益',
    thWaiverStatus: '年会費免除状況',
    pointsDetailLine: (pts, val) => `${pts} pt（約 ${val}）`,
    waiverStatuses: {
      no_fee: '年会費無料',
      rigid_fee: '固定年会費（免除なし）',
      waived: '免除条件達成',
      unmet: '未達成（年会費発生）',
    },
    waiverGapLine: (spendGap, swipeGap) => {
      const parts: string[] = []
      if (Number(spendGap.replace(/,/g, '')) > 0) parts.push(`利用額不足 ${spendGap}`)
      if (swipeGap > 0) parts.push(`回数不足 ${swipeGap} 回`)
      return parts.length > 0 ? `不足：${parts.join(' / ')}` : ''
    },
    waiverUnfavorableWarn: (spendGap, fee) =>
      `年会費 ${fee} を免除するためにあと ${spendGap} の追加利用が必要で、無理な利用は損になります`,
    expiryTitle: 'ポイント失効リスク試算（有効期限ベース）',
    expirySubtitle: '10,000ポイント交換単位を目安に、有効期限内の未交換・端数失効リスクを推計',
    expiryRiskBadges: {
      none: '失効リスクなし',
      low: '低リスク',
      moderate: '期限注意',
      high: '失効リスク高',
    },
    expiryZeroPointsNote: '有効なポイント価値がありません（付与率0、価値0、または利用額0）。',
    expiryNeverNote: '無期限ポイントのため失効リスクはありません。',
    expiryWindowLine: (months, earned, riskPts, riskVal) =>
      `${months}ヶ月で約 ${earned} pt獲得；1万pt単位交換想定で約 ${riskPts} pt（約 ${riskVal}）が失効する恐れがあります。`,
    expiryAdviceHigh: '有効期限内に1万ptに届かない見込みです。キャッシュバック型または無期限カードが向いています。',
    expiryAdviceModerate: '有効期限1年で端数が残るため、年末までに少額交換や充当での消化がおすすめです。',
    expiryAdviceLow: '有効期限に余裕があります。定期的にまとめて交換すれば無駄が出ません。',
    breakevenTitle: '月間利用額別の損益分岐・逆転ポイント',
    breakevenSubtitle: '月間利用額が増減した際に最もお得になるカードと逆転ラインを表示',
    crossoverHeader: '逆転の分岐点',
    crossoverRateReason: '還元率差が年会費差を上回る',
    crossoverWaiverReason: '年会費免除ライン達成',
    crossoverLine: (spend, fromName, toName, reason) =>
      `月利用 ${spend} で「${toName}」が「${fromName}」を逆転（${reason}）`,
    noCrossoverNote: winnerName =>
      `月利用 0〜30,000+ の範囲では常に「${winnerName}」が1位です。`,
    segmentLine: (from, to, winner) =>
      to === null
        ? `月利用 ${from} 以上：「${winner}」が最適`
        : `月利用 ${from} 〜 ${to}：「${winner}」が最適`,
    thMonthlySpend: '月利用額',
    thRecommended: '最適カード',
    comboTitle: 'カテゴリ別カード使い分け提案',
    comboSubtitle: 'カテゴリごとの最高還元カードを組み合わせた場合と1枚集約時の比較',
    comboGainNote: (comboTotal, gain) =>
      `カテゴリ別に使い分けると年間総還元は ${comboTotal}（1枚集約より +${gain}/年、免除条件への影響は別途確認が必要）。`,
    comboSingleEnoughNote: '主軸カード1枚で主要カテゴリを十分カバーでき、年会費免除も狙いやすくなります。',
    adviceTitle: '選び方の結論と注意点',
    adviceLowSpend: '利用額が少ない場合は年会費無料カードが有利です。固定年会費は少額の還元を簡単に相殺します。',
    adviceZeroSpend: '利用額が0の場合、年会費無料カード以外では年会費分のマイナスが発生します。',
    adviceCombo: '外食や交通の還元率差が大きい場合は特化カードと無料汎用カードの2枚持ちも有効ですが、各カードの免除条件達成に注意してください。',
    adviceWaiverTrap: '年会費免除のためだけに不要な買い物を増やすのは本末転倒です。大幅な不足がある場合はグレードダウンや解約も検討しましょう。',
    adviceGeneral: '実際の付与は加盟店業種コード（MCC）、月間上限、改定内容に左右されます。定期的に有効期限を確認してください。',
    disclaimer: '※ 本試算は入力条件に基づく概算であり、月間付与上限・対象外加盟店・分割手数料等は考慮していません。参考情報としてご利用ください。',
    formatError: err => formatErrorJa(err),
    defaultNewCardName: idx => `カード ${idx + 1}`,
    reportHeader: '【クレジットカード還元・ポイント比較レポート】',
  },
}

function formatErrorZh(err: CashbackError): string {
  const prefix = err.cardIndex !== undefined ? `卡片 ${err.cardIndex + 1}：` : ''
  const catNames: Record<SpendCategory, string> = {
    dining: '餐饮',
    grocery: '超市',
    transport: '交通',
    other: '其他',
  }
  const cat = err.category ? catNames[err.category] : ''
  switch (err.code) {
    case 'no_cards':
      return '请至少保留 1 张信用卡进行测算。'
    case 'too_many_cards':
      return `最多支持对比 ${MAX_CARDS} 张信用卡。`
    case 'empty_monthly_spend':
      return '请输入月均消费总额（可填 0）。'
    case 'invalid_monthly_spend':
      return '月均消费总额格式无效。'
    case 'negative_monthly_spend':
      return '月均消费总额不能为负数。'
    case 'monthly_spend_out_of_range':
      return '月均消费总额超出合理范围。'
    case 'empty_monthly_swipes':
      return '请输入月均刷卡次数（可填 0）。'
    case 'invalid_monthly_swipes':
      return '月均刷卡次数格式无效。'
    case 'negative_monthly_swipes':
      return '月均刷卡次数不能为负数。'
    case 'monthly_swipes_out_of_range':
      return '月均刷卡次数超出合理范围。'
    case 'empty_share_pct':
      return `请输入「${cat}」消费占比。`
    case 'invalid_share_pct':
      return `「${cat}」消费占比格式无效。`
    case 'negative_share_pct':
      return `「${cat}」消费占比不能为负数。`
    case 'share_pct_out_of_range':
      return `「${cat}」消费占比须在 0%–100% 之间。`
    case 'share_sum_not_100':
      return `四项消费分类占比总和须等于 100%（当前为 ${err.shareSum}%）。`
    case 'empty_card_name':
      return `${prefix}请输入卡片名称。`
    case 'empty_annual_fee':
      return `${prefix}请输入年费（可填 0）。`
    case 'invalid_annual_fee':
      return `${prefix}年费格式无效。`
    case 'negative_annual_fee':
      return `${prefix}年费不能为负数。`
    case 'annual_fee_out_of_range':
      return `${prefix}年费超出合理范围。`
    case 'empty_cashback_pct':
      return `${prefix}请输入「${cat}」返现比例（可填 0）。`
    case 'invalid_cashback_pct':
      return `${prefix}「${cat}」返现比例格式无效。`
    case 'negative_cashback_pct':
      return `${prefix}「${cat}」返现比例不能为负数。`
    case 'cashback_pct_out_of_range':
      return `${prefix}「${cat}」返现比例须在 0%–100% 之间。`
    case 'empty_points_per_yuan':
      return `${prefix}请输入每消费 1 元可得积分数（可填 0）。`
    case 'invalid_points_per_yuan':
      return `${prefix}积分规则格式无效。`
    case 'negative_points_per_yuan':
      return `${prefix}每消费 1 元积分数不能为负数。`
    case 'points_per_yuan_out_of_range':
      return `${prefix}每消费 1 元积分数超出合理范围。`
    case 'empty_yuan_per_10k_points':
      return `${prefix}请输入每万分积分价值（可填 0）。`
    case 'invalid_yuan_per_10k_points':
      return `${prefix}每万分积分价值格式无效。`
    case 'negative_yuan_per_10k_points':
      return `${prefix}每万分积分价值不能为负数。`
    case 'yuan_per_10k_points_out_of_range':
      return `${prefix}每万分积分价值超出合理范围。`
    case 'empty_points_expiry_months':
      return `${prefix}请输入积分有效期月数（0 表示长期有效）。`
    case 'invalid_points_expiry_months':
      return `${prefix}积分有效期格式无效。`
    case 'negative_points_expiry_months':
      return `${prefix}积分有效期不能为负数。`
    case 'points_expiry_months_out_of_range':
      return `${prefix}积分有效期月数超出合理范围。`
    case 'empty_waiver_spend':
      return `${prefix}请输入免年费消费额门槛（可填 0）。`
    case 'invalid_waiver_spend':
      return `${prefix}免年费消费额门槛格式无效。`
    case 'negative_waiver_spend':
      return `${prefix}免年费消费额门槛不能为负数。`
    case 'waiver_spend_out_of_range':
      return `${prefix}免年费消费额门槛超出合理范围。`
    case 'empty_waiver_swipes':
      return `${prefix}请输入免年费刷卡次数门槛（可填 0）。`
    case 'invalid_waiver_swipes':
      return `${prefix}免年费刷卡次数门槛格式无效。`
    case 'negative_waiver_swipes':
      return `${prefix}免年费刷卡次数门槛不能为负数。`
    case 'waiver_swipes_out_of_range':
      return `${prefix}免年费刷卡次数门槛超出合理范围。`
  }
}

function formatErrorEn(err: CashbackError): string {
  const prefix = err.cardIndex !== undefined ? `Card ${err.cardIndex + 1}: ` : ''
  const catNames: Record<SpendCategory, string> = {
    dining: 'Dining',
    grocery: 'Grocery',
    transport: 'Transit',
    other: 'Other',
  }
  const cat = err.category ? catNames[err.category] : ''
  switch (err.code) {
    case 'no_cards':
      return 'Please keep at least 1 credit card.'
    case 'too_many_cards':
      return `At most ${MAX_CARDS} cards can be compared.`
    case 'empty_monthly_spend':
      return 'Please enter total monthly spend (0 allowed).'
    case 'invalid_monthly_spend':
      return 'Monthly spend must be a valid number.'
    case 'negative_monthly_spend':
      return 'Monthly spend cannot be negative.'
    case 'monthly_spend_out_of_range':
      return 'Monthly spend is out of range.'
    case 'empty_monthly_swipes':
      return 'Please enter monthly swipes (0 allowed).'
    case 'invalid_monthly_swipes':
      return 'Monthly swipes must be a valid number.'
    case 'negative_monthly_swipes':
      return 'Monthly swipes cannot be negative.'
    case 'monthly_swipes_out_of_range':
      return 'Monthly swipes is out of range.'
    case 'empty_share_pct':
      return `Please enter ${cat} spend share.`
    case 'invalid_share_pct':
      return `${cat} spend share is invalid.`
    case 'negative_share_pct':
      return `${cat} spend share cannot be negative.`
    case 'share_pct_out_of_range':
      return `${cat} spend share must be between 0% and 100%.`
    case 'share_sum_not_100':
      return `Category shares must sum to 100% (currently ${err.shareSum}%).`
    case 'empty_card_name':
      return `${prefix}Please enter a card name.`
    case 'empty_annual_fee':
      return `${prefix}Please enter annual fee (0 allowed).`
    case 'invalid_annual_fee':
      return `${prefix}Annual fee is invalid.`
    case 'negative_annual_fee':
      return `${prefix}Annual fee cannot be negative.`
    case 'annual_fee_out_of_range':
      return `${prefix}Annual fee is out of range.`
    case 'empty_cashback_pct':
      return `${prefix}Please enter ${cat} cashback rate (0 allowed).`
    case 'invalid_cashback_pct':
      return `${prefix}${cat} cashback rate is invalid.`
    case 'negative_cashback_pct':
      return `${prefix}${cat} cashback rate cannot be negative.`
    case 'cashback_pct_out_of_range':
      return `${prefix}${cat} cashback rate must be 0%–100%.`
    case 'empty_points_per_yuan':
      return `${prefix}Please enter points per unit spent (0 allowed).`
    case 'invalid_points_per_yuan':
      return `${prefix}Points per unit spent is invalid.`
    case 'negative_points_per_yuan':
      return `${prefix}Points per unit spent cannot be negative.`
    case 'points_per_yuan_out_of_range':
      return `${prefix}Points per unit spent is out of range.`
    case 'empty_yuan_per_10k_points':
      return `${prefix}Please enter value per 10,000 points (0 allowed).`
    case 'invalid_yuan_per_10k_points':
      return `${prefix}Value per 10,000 points is invalid.`
    case 'negative_yuan_per_10k_points':
      return `${prefix}Value per 10,000 points cannot be negative.`
    case 'yuan_per_10k_points_out_of_range':
      return `${prefix}Value per 10,000 points is out of range.`
    case 'empty_points_expiry_months':
      return `${prefix}Please enter points expiry months (0 = never).`
    case 'invalid_points_expiry_months':
      return `${prefix}Points expiry months is invalid.`
    case 'negative_points_expiry_months':
      return `${prefix}Points expiry months cannot be negative.`
    case 'points_expiry_months_out_of_range':
      return `${prefix}Points expiry months is out of range.`
    case 'empty_waiver_spend':
      return `${prefix}Please enter waiver annual spend (0 = none).`
    case 'invalid_waiver_spend':
      return `${prefix}Waiver annual spend is invalid.`
    case 'negative_waiver_spend':
      return `${prefix}Waiver annual spend cannot be negative.`
    case 'waiver_spend_out_of_range':
      return `${prefix}Waiver annual spend is out of range.`
    case 'empty_waiver_swipes':
      return `${prefix}Please enter waiver annual swipes (0 = none).`
    case 'invalid_waiver_swipes':
      return `${prefix}Waiver annual swipes is invalid.`
    case 'negative_waiver_swipes':
      return `${prefix}Waiver annual swipes cannot be negative.`
    case 'waiver_swipes_out_of_range':
      return `${prefix}Waiver annual swipes is out of range.`
  }
}

function formatErrorJa(err: CashbackError): string {
  const prefix = err.cardIndex !== undefined ? `カード ${err.cardIndex + 1}：` : ''
  const catNames: Record<SpendCategory, string> = {
    dining: '外食',
    grocery: 'スーパー',
    transport: '交通',
    other: 'その他',
  }
  const cat = err.category ? catNames[err.category] : ''
  switch (err.code) {
    case 'no_cards':
      return '比較するカードを1枚以上設定してください。'
    case 'too_many_cards':
      return `比較できるカードは最大 ${MAX_CARDS} 枚までです。`
    case 'empty_monthly_spend':
      return '月平均利用総額を入力してください（0可）。'
    case 'invalid_monthly_spend':
      return '月平均利用総額の形式が正しくありません。'
    case 'negative_monthly_spend':
      return '月平均利用総額は0以上を入力してください。'
    case 'monthly_spend_out_of_range':
      return '月平均利用総額が上限を超えています。'
    case 'empty_monthly_swipes':
      return '月平均利用回数を入力してください（0可）。'
    case 'invalid_monthly_swipes':
      return '月平均利用回数の形式が正しくありません。'
    case 'negative_monthly_swipes':
      return '月平均利用回数は0以上を入力してください。'
    case 'monthly_swipes_out_of_range':
      return '月平均利用回数が上限を超えています。'
    case 'empty_share_pct':
      return `「${cat}」の構成比を入力してください。`
    case 'invalid_share_pct':
      return `「${cat}」の構成比が不正です。`
    case 'negative_share_pct':
      return `「${cat}」の構成比は0以上にしてください。`
    case 'share_pct_out_of_range':
      return `「${cat}」の構成比は0%〜100%で入力してください。`
    case 'share_sum_not_100':
      return `4つのカテゴリ構成比の合計は100%である必要があります（現在 ${err.shareSum}%）。`
    case 'empty_card_name':
      return `${prefix}カード名を入力してください。`
    case 'empty_annual_fee':
      return `${prefix}年会費を入力してください（0可）。`
    case 'invalid_annual_fee':
      return `${prefix}年会費の形式が不正です。`
    case 'negative_annual_fee':
      return `${prefix}年会費は0以上を入力してください。`
    case 'annual_fee_out_of_range':
      return `${prefix}年会費が上限を超えています。`
    case 'empty_cashback_pct':
      return `${prefix}「${cat}」の還元率を入力してください（0可）。`
    case 'invalid_cashback_pct':
      return `${prefix}「${cat}」の還元率が不正です。`
    case 'negative_cashback_pct':
      return `${prefix}「${cat}」の還元率は0以上にしてください。`
    case 'cashback_pct_out_of_range':
      return `${prefix}「${cat}」の還元率は0%〜100%で入力してください。`
    case 'empty_points_per_yuan':
      return `${prefix}獲得ポイント数を入力してください（0可）。`
    case 'invalid_points_per_yuan':
      return `${prefix}獲得ポイント数の形式が不正です。`
    case 'negative_points_per_yuan':
      return `${prefix}獲得ポイント数は0以上にしてください。`
    case 'points_per_yuan_out_of_range':
      return `${prefix}獲得ポイント数が上限を超えています。`
    case 'empty_yuan_per_10k_points':
      return `${prefix}10,000ptあたりの価値を入力してください（0可）。`
    case 'invalid_yuan_per_10k_points':
      return `${prefix}ポイント価値の形式が不正です。`
    case 'negative_yuan_per_10k_points':
      return `${prefix}ポイント価値は0以上にしてください。`
    case 'yuan_per_10k_points_out_of_range':
      return `${prefix}ポイント価値が上限を超えています。`
    case 'empty_points_expiry_months':
      return `${prefix}有効期限月数を入力してください（0=無期限）。`
    case 'invalid_points_expiry_months':
      return `${prefix}有効期限月数の形式が不正です。`
    case 'negative_points_expiry_months':
      return `${prefix}有効期限月数は0以上にしてください。`
    case 'points_expiry_months_out_of_range':
      return `${prefix}有効期限月数が上限を超えています。`
    case 'empty_waiver_spend':
      return `${prefix}免除条件の年間利用額を入力してください（0=なし）。`
    case 'invalid_waiver_spend':
      return `${prefix}免除条件の年間利用額が不正です。`
    case 'negative_waiver_spend':
      return `${prefix}免除条件の年間利用額は0以上にしてください。`
    case 'waiver_spend_out_of_range':
      return `${prefix}免除条件の年間利用額が上限を超えています。`
    case 'empty_waiver_swipes':
      return `${prefix}免除条件の年間利用回数を入力してください（0=なし）。`
    case 'invalid_waiver_swipes':
      return `${prefix}免除条件の年間利用回数が不正です。`
    case 'negative_waiver_swipes':
      return `${prefix}免除条件の年間利用回数は0以上にしてください。`
    case 'waiver_swipes_out_of_range':
      return `${prefix}免除条件の年間利用回数が上限を超えています。`
  }
}

function buildReportText(data: CreditCardCashbackResult, ui: UiStrings): string {
  const lines: string[] = [
    ui.reportHeader,
    `${ui.kpiAnnualSpendTitle}: ${formatMoney(data.annualSpend)} (${formatMoney(data.monthlySpend)}/mo, ${formatInt(data.annualSwipes)} swipes)`,
    `${ui.kpiBestTitle}: ${data.bestCardName} (${ui.netLabel}: ${formatMoney(data.bestNetBenefit)})`,
    '',
  ]

  for (const c of data.cards) {
    lines.push(
      `- [${ui.rankBadge(c.rank)}] ${c.name}: ${ui.grossLabel} ${formatMoney(c.annualGrossReward)} (${ui.thCashback} ${formatMoney(c.annualCashback)} + ${ui.thPoints} ${formatMoney(c.annualPointsValue)}), ${ui.feeLabel} ${formatMoney(c.effectiveAnnualFee)}, ${ui.netLabel} ${formatMoney(c.netBenefit)} (${ui.waiverStatuses[c.waiverStatus]})`
    )
  }

  if (data.crossoverPoints.length > 0) {
    lines.push('', `${ui.crossoverHeader}:`)
    for (const cp of data.crossoverPoints) {
      const reason =
        cp.reason === 'fee_waiver_unlock'
          ? ui.crossoverWaiverReason
          : ui.crossoverRateReason
      lines.push(`- ${ui.crossoverLine(formatMoney(cp.monthlySpend), cp.fromCardName, cp.toCardName, reason)}`)
    }
  }

  lines.push('', ui.disclaimer)
  return lines.join('\n')
}

export default function CreditCardCashbackCalculator() {
  const { language } = useI18n()
  const ui = UI_TEXT[language] ?? UI_TEXT['zh-CN']

  const [input, setInput] = useState<CreditCardCashbackInput>(DEFAULT_INPUT)

  const outcome = useMemo(() => calculateCreditCardCashback(input), [input])

  const shareSumDisplay = useMemo(() => {
    const vals = [
      Number(input.diningSharePct) || 0,
      Number(input.grocerySharePct) || 0,
      Number(input.transportSharePct) || 0,
      Number(input.otherSharePct) || 0,
    ]
    return Math.round(vals.reduce((a, b) => a + b, 0) * 100) / 100
  }, [input.diningSharePct, input.grocerySharePct, input.transportSharePct, input.otherSharePct])

  const updateGlobal = (
    key: Exclude<keyof CreditCardCashbackInput, 'cards'>,
    value: string | WaiverMode
  ) => {
    setInput(prev => ({ ...prev, [key]: value }))
  }

  const updateCard = (
    cardId: string,
    key: keyof CreditCardInput,
    value: string
  ) => {
    setInput(prev => ({
      ...prev,
      cards: prev.cards.map(c => (c.id === cardId ? { ...c, [key]: value } : c)),
    }))
  }

  const handleAddCard = () => {
    setInput(prev => {
      if (prev.cards.length >= MAX_CARDS) return prev
      const idx = prev.cards.length
      const nextCard: CreditCardInput = {
        id: `card-${Date.now()}-${idx}`,
        name: ui.defaultNewCardName(idx),
        annualFee: '0',
        diningCashbackPct: '1.0',
        groceryCashbackPct: '1.0',
        transportCashbackPct: '1.0',
        otherCashbackPct: '1.0',
        pointsPerYuan: '1',
        yuanPer10kPoints: '10',
        pointsExpiryMonths: '24',
        waiverSpendThreshold: '0',
        waiverSwipeThreshold: '0',
      }
      return { ...prev, cards: [...prev.cards, nextCard] }
    })
  }

  const handleRemoveCard = (cardId: string) => {
    setInput(prev => {
      if (prev.cards.length <= 1) return prev
      return { ...prev, cards: prev.cards.filter(c => c.id !== cardId) }
    })
  }

  const handleAutoBalanceOther = () => {
    const d = Number(input.diningSharePct) || 0
    const g = Number(input.grocerySharePct) || 0
    const t = Number(input.transportSharePct) || 0
    const rem = Math.max(0, Math.round((100 - d - g - t) * 100) / 100)
    setInput(prev => ({ ...prev, otherSharePct: String(rem) }))
  }

  const handleReset = () => setInput(DEFAULT_INPUT)

  const handleClear = () =>
    setInput(prev => ({
      ...prev,
      monthlySpend: '',
      monthlySwipes: '',
      diningSharePct: '25',
      grocerySharePct: '25',
      transportSharePct: '25',
      otherSharePct: '25',
      cards: prev.cards.slice(0, 1).map(c => ({
        ...c,
        annualFee: '',
        diningCashbackPct: '',
        groceryCashbackPct: '',
        transportCashbackPct: '',
        otherCashbackPct: '',
        pointsPerYuan: '',
        yuanPer10kPoints: '',
        pointsExpiryMonths: '',
        waiverSpendThreshold: '',
        waiverSwipeThreshold: '',
      })),
    }))

  const reportText = useMemo(() => {
    if (!outcome.ok) return ''
    return buildReportText(outcome.data, ui)
  }, [outcome, ui])

  const maxBarScale = useMemo(() => {
    if (!outcome.ok) return 1
    return Math.max(
      1,
      ...outcome.data.cards.map(c =>
        Math.max(c.annualGrossReward, Math.abs(c.netBenefit), c.effectiveAnnualFee)
      )
    )
  }, [outcome])

  const expiryBadgeStyles: Record<ExpiryRiskLevel, string> = {
    none: 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300',
    low: 'bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300',
    moderate: 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300',
    high: 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300',
  }

  const waiverBadgeStyles: Record<FeeWaiverStatus, string> = {
    no_fee: 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300',
    waived: 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300',
    rigid_fee: 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300',
    unmet: 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300',
  }

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Presets & Actions */}
        <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mr-1">
              {ui.presetsTitle}:
            </span>
            {PRESETS.map(p => (
              <button
                key={p.id}
                type="button"
                onClick={() => setInput(p.input)}
                className="px-2.5 py-1 text-xs rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
              >
                {p.label[language]}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="btn-ghost btn-sm inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{ui.resetBtn}</span>
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="btn-ghost btn-sm inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{ui.clearBtn}</span>
            </button>
            {outcome.ok && <CopyButton text={reportText} label={ui.copyReport} />}
          </div>
        </div>

        {/* Global Spending & Category Shares */}
        <div className="card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
              <TrendingUp className="w-4 h-4 text-brand-500" />
              <h2>{ui.spendSectionTitle}</h2>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span
                className={`px-2 py-0.5 rounded font-medium ${
                  Math.abs(shareSumDisplay - 100) <= 0.05
                    ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                }`}
              >
                {ui.shareSumLabel(shareSumDisplay)}
              </span>
              <button
                type="button"
                onClick={handleAutoBalanceOther}
                className="px-2 py-0.5 rounded border border-gray-200 dark:border-gray-700 hover:border-brand-400 text-gray-700 dark:text-gray-300 transition-colors"
              >
                {ui.autoBalanceBtn}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.monthlySpendLabel}
              </label>
              <input
                type="number"
                min={0}
                step="100"
                value={input.monthlySpend}
                onChange={e => updateGlobal('monthlySpend', e.target.value)}
                className="input w-full"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {MONTHLY_SPEND_CHIPS.map(v => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => updateGlobal('monthlySpend', v)}
                    className={`px-2 py-0.5 text-xs rounded border transition-colors ${
                      input.monthlySpend === v
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400'
                        : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-brand-400'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.monthlySwipesLabel}
              </label>
              <input
                type="number"
                min={0}
                step="1"
                value={input.monthlySwipes}
                onChange={e => updateGlobal('monthlySwipes', e.target.value)}
                className="input w-full"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.waiverModeLabel}
              </label>
              <select
                value={input.waiverMode}
                onChange={e => updateGlobal('waiverMode', e.target.value as WaiverMode)}
                className="input w-full"
              >
                <option value="either">{ui.waiverModeEither}</option>
                <option value="both">{ui.waiverModeBoth}</option>
              </select>
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-2">
              {ui.categorySharesTitle}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(
                [
                  { cat: 'dining', field: 'diningSharePct' },
                  { cat: 'grocery', field: 'grocerySharePct' },
                  { cat: 'transport', field: 'transportSharePct' },
                  { cat: 'other', field: 'otherSharePct' },
                ] as const
              ).map(({ cat, field }) => (
                <div key={cat}>
                  <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
                    {ui.categories[cat]} (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="1"
                    value={input[field]}
                    onChange={e => updateGlobal(field, e.target.value)}
                    className="input w-full"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Cards Configuration */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
              <CreditCard className="w-4 h-4 text-brand-500" />
              <h2>{ui.cardsSectionTitle}</h2>
            </div>
            {input.cards.length < MAX_CARDS && (
              <button
                type="button"
                onClick={handleAddCard}
                className="btn-secondary btn-sm inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{ui.addCardBtn}</span>
              </button>
            )}
          </div>

          <div
            className={`grid grid-cols-1 gap-4 ${
              input.cards.length === 1
                ? 'lg:grid-cols-1'
                : input.cards.length === 2
                ? 'lg:grid-cols-2'
                : 'lg:grid-cols-3'
            }`}
          >
            {input.cards.map((card, idx) => {
              const accent = CARD_ACCENTS[idx % CARD_ACCENTS.length]
              return (
                <div key={card.id} className={`card p-4 space-y-3 border ${accent.border}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded ${accent.badge}`}>
                      {ui.cardLabel(idx)}
                    </span>
                    {input.cards.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveCard(card.id)}
                        className="text-xs text-rose-600 dark:text-rose-400 hover:underline inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>{ui.removeCardBtn}</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                        {ui.cardNameLabel}
                      </label>
                      <input
                        type="text"
                        value={card.name}
                        onChange={e => updateCard(card.id, 'name', e.target.value)}
                        className="input w-full"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                        {ui.annualFeeLabel}
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="10"
                        value={card.annualFee}
                        onChange={e => updateCard(card.id, 'annualFee', e.target.value)}
                        className="input w-full"
                      />
                    </div>
                  </div>

                  <div className="rounded-lg bg-gray-50/80 dark:bg-gray-900/50 p-3 space-y-2">
                    <p className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      {ui.cashbackSectionLabel}
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          { cat: 'dining', field: 'diningCashbackPct' },
                          { cat: 'grocery', field: 'groceryCashbackPct' },
                          { cat: 'transport', field: 'transportCashbackPct' },
                          { cat: 'other', field: 'otherCashbackPct' },
                        ] as const
                      ).map(({ cat, field }) => (
                        <div key={cat}>
                          <label className="block text-[11px] text-gray-500 dark:text-gray-400 mb-0.5">
                            {ui.categories[cat]} (%)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            step="0.1"
                            value={card[field]}
                            onChange={e => updateCard(card.id, field, e.target.value)}
                            className="input w-full text-sm"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                        {ui.pointsPerYuanLabel}
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="0.5"
                        value={card.pointsPerYuan}
                        onChange={e => updateCard(card.id, 'pointsPerYuan', e.target.value)}
                        className="input w-full"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                        {ui.yuanPer10kPointsLabel}
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="1"
                        value={card.yuanPer10kPoints}
                        onChange={e => updateCard(card.id, 'yuanPer10kPoints', e.target.value)}
                        className="input w-full"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                      {ui.pointsExpiryLabel}
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={0}
                        step="6"
                        value={card.pointsExpiryMonths}
                        onChange={e => updateCard(card.id, 'pointsExpiryMonths', e.target.value)}
                        className="input w-28"
                      />
                      <div className="flex flex-wrap gap-1">
                        {EXPIRY_CHIPS.map(v => (
                          <button
                            key={v}
                            type="button"
                            onClick={() => updateCard(card.id, 'pointsExpiryMonths', v)}
                            className={`px-2 py-0.5 text-[11px] rounded border transition-colors ${
                              card.pointsExpiryMonths === v
                                ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400'
                                : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'
                            }`}
                          >
                            {v === '0' ? ui.expiryNever : ui.expiryMonthsUnit(Number(v))}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-gray-100 dark:border-gray-800">
                    <div>
                      <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                        {ui.waiverSpendLabel}
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="1000"
                        value={card.waiverSpendThreshold}
                        onChange={e => updateCard(card.id, 'waiverSpendThreshold', e.target.value)}
                        className="input w-full"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                        {ui.waiverSwipesLabel}
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="1"
                        value={card.waiverSwipeThreshold}
                        onChange={e => updateCard(card.id, 'waiverSwipeThreshold', e.target.value)}
                        className="input w-full"
                      />
                    </div>
                  </div>
                  <p className="text-[11px] text-gray-400 dark:text-gray-500">{ui.waiverHint}</p>
                </div>
              )
            })}
          </div>
        </div>

        {/* Validation Error / Results */}
        {'error' in outcome ? (
          <div className="card p-4 border-rose-300 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30 text-rose-800 dark:text-rose-200 flex items-center gap-2.5 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{ui.formatError(outcome.error)}</span>
          </div>
        ) : (
          <ResultsSection
            data={outcome.data}
            ui={ui}
            maxBarScale={maxBarScale}
            expiryBadgeStyles={expiryBadgeStyles}
            waiverBadgeStyles={waiverBadgeStyles}
          />
        )}
      </div>
    </ToolPage>
  )
}

interface ResultsSectionProps {
  data: CreditCardCashbackResult
  ui: UiStrings
  maxBarScale: number
  expiryBadgeStyles: Record<ExpiryRiskLevel, string>
  waiverBadgeStyles: Record<FeeWaiverStatus, string>
}

function ResultsSection({
  data,
  ui,
  maxBarScale,
  expiryBadgeStyles,
  waiverBadgeStyles,
}: ResultsSectionProps) {
  const bestCard = data.cards.find(c => c.id === data.bestCardId)!

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-4 border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/50 dark:bg-emerald-950/20">
          <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
            <Award className="w-4 h-4" />
            <span>{ui.kpiBestTitle}</span>
          </div>
          <div className="mt-1.5 text-lg font-bold text-gray-900 dark:text-gray-100 truncate">
            {data.bestCardName}
          </div>
          <div className="mt-1 text-xs text-emerald-700 dark:text-emerald-300">
            {ui.kpiBestSub(data.secondBestGap !== null ? formatMoney(data.secondBestGap) : null)}
          </div>
        </div>

        <div className="card p-4">
          <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
            {ui.kpiNetTitle}
          </div>
          <div
            className={`mt-1.5 text-2xl font-bold ${
              data.bestNetBenefit >= 0
                ? 'text-brand-600 dark:text-brand-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatMoney(data.bestNetBenefit)}
            <span className="text-xs font-normal text-gray-500 ml-1">{ui.unitPerYear}</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            {ui.kpiNetSub(formatMoney(bestCard.monthlyNetBenefit), bestCard.netReturnRatePct.toFixed(2))}
          </div>
        </div>

        <div className="card p-4">
          <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
            {ui.kpiAnnualSpendTitle}
          </div>
          <div className="mt-1.5 text-2xl font-bold text-gray-900 dark:text-gray-100">
            {formatMoney(data.annualSpend)}
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            {ui.kpiAnnualSpendSub(formatInt(data.annualSwipes))}
          </div>
        </div>

        <div className="card p-4">
          <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
            {ui.kpiComboTitle}
          </div>
          <div className="mt-1.5 text-2xl font-bold text-gray-900 dark:text-gray-100">
            {formatMoney(data.optimalComboGrossReward)}
            <span className="text-xs font-normal text-gray-500 ml-1">{ui.unitPerYear}</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            {ui.kpiComboSub(formatMoney(data.optimalComboGainVsBestSingleGross), data.hasSplitBenefit)}
          </div>
        </div>
      </div>

      {/* Visual Bar Comparison */}
      <div className="card p-5 space-y-4">
        <div>
          <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
            <BarChart3 className="w-4 h-4 text-brand-500" />
            <h3>{ui.chartTitle}</h3>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{ui.chartSubtitle}</p>
        </div>

        <div className="space-y-4">
          {data.cards.map((card: CardEvaluationResult) => {
            const grossW = Math.min(100, Math.round((card.annualGrossReward / maxBarScale) * 100))
            const feeW = Math.min(100, Math.round((card.effectiveAnnualFee / maxBarScale) * 100))
            const netW = Math.min(100, Math.round((Math.abs(card.netBenefit) / maxBarScale) * 100))
            return (
              <div key={card.id} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <div className="flex items-center gap-2 font-medium text-gray-900 dark:text-gray-100">
                    <span>{card.name}</span>
                    {card.isRecommended ? (
                      <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                        {ui.recommendedBadge}
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 text-[11px] rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400">
                        {ui.rankBadge(card.rank)}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-gray-600 dark:text-gray-300 font-mono">
                    {ui.grossLabel}: {formatMoney(card.annualGrossReward)} | {ui.feeLabel}:{' '}
                    {formatMoney(card.effectiveAnnualFee)} | {ui.netLabel}:{' '}
                    <span
                      className={
                        card.netBenefit >= 0
                          ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                          : 'text-rose-600 dark:text-rose-400 font-semibold'
                      }
                    >
                      {formatMoney(card.netBenefit)}
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="h-2.5 w-full rounded bg-gray-100 dark:bg-gray-800 overflow-hidden">
                    <div
                      className="h-full bg-sky-500 rounded transition-all"
                      style={{ width: `${grossW}%` }}
                      title={`${ui.grossLabel}: ${formatMoney(card.annualGrossReward)}`}
                    />
                  </div>
                  {card.effectiveAnnualFee > 0 && (
                    <div className="h-2 w-full rounded bg-gray-100 dark:bg-gray-800 overflow-hidden">
                      <div
                        className="h-full bg-rose-400 rounded transition-all"
                        style={{ width: `${feeW}%` }}
                        title={`${ui.feeLabel}: ${formatMoney(card.effectiveAnnualFee)}`}
                      />
                    </div>
                  )}
                  <div className="h-2.5 w-full rounded bg-gray-100 dark:bg-gray-800 overflow-hidden">
                    <div
                      className={`h-full rounded transition-all ${
                        card.netBenefit >= 0 ? 'bg-emerald-500' : 'bg-rose-600'
                      }`}
                      style={{ width: `${netW}%` }}
                      title={`${ui.netLabel}: ${formatMoney(card.netBenefit)}`}
                    />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Detailed Comparison Table */}
      <div className="card p-5 space-y-3">
        <div>
          <h3 className="font-semibold text-gray-900 dark:text-gray-100">{ui.tableTitle}</h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{ui.tableSubtitle}</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                <th className="py-2 pr-3 font-medium">{ui.thCard}</th>
                <th className="py-2 px-3 font-medium">{ui.thGrossRate}</th>
                <th className="py-2 px-3 font-medium">{ui.thCashback}</th>
                <th className="py-2 px-3 font-medium">{ui.thPoints}</th>
                <th className="py-2 px-3 font-medium">{ui.thEffectiveFee}</th>
                <th className="py-2 px-3 font-medium">{ui.thNetBenefit}</th>
                <th className="py-2 pl-3 font-medium">{ui.thWaiverStatus}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70">
              {data.cards.map(c => {
                const gapText = ui.waiverGapLine(formatMoney(c.spendGapToWaive), c.swipeGapToWaive)
                return (
                  <tr key={c.id} className="align-top">
                    <td className="py-3 pr-3 font-medium text-gray-900 dark:text-gray-100">
                      <div>{c.name}</div>
                      {c.isRecommended && (
                        <span className="inline-block mt-1 px-1.5 py-0.5 text-[10px] rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                          {ui.recommendedBadge}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 font-mono text-gray-700 dark:text-gray-300">
                      {c.grossReturnRatePct.toFixed(2)}%
                    </td>
                    <td className="py-3 px-3 font-mono text-gray-700 dark:text-gray-300">
                      {formatMoney(c.annualCashback)}
                    </td>
                    <td className="py-3 px-3 font-mono text-gray-700 dark:text-gray-300">
                      {ui.pointsDetailLine(formatInt(c.annualPoints), formatMoney(c.annualPointsValue))}
                    </td>
                    <td className="py-3 px-3 font-mono text-gray-700 dark:text-gray-300">
                      {formatMoney(c.effectiveAnnualFee)}
                    </td>
                    <td
                      className={`py-3 px-3 font-mono font-semibold ${
                        c.netBenefit >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {formatMoney(c.netBenefit)}
                    </td>
                    <td className="py-3 pl-3 space-y-1">
                      <span
                        className={`inline-block px-2 py-0.5 text-xs rounded-full font-medium ${
                          waiverBadgeStyles[c.waiverStatus]
                        }`}
                      >
                        {ui.waiverStatuses[c.waiverStatus]}
                      </span>
                      {c.waiverStatus === 'unmet' && gapText && (
                        <div className="text-xs text-gray-500 dark:text-gray-400">{gapText}</div>
                      )}
                      {c.extraSpendUnfavorable && (
                        <div className="text-xs text-amber-700 dark:text-amber-300">
                          {ui.waiverUnfavorableWarn(
                            formatMoney(c.spendGapToWaive),
                            formatMoney(c.annualFee)
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Points Expiry Waste Reminder */}
      <div className="card p-5 space-y-3">
        <div>
          <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            <h3>{ui.expiryTitle}</h3>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{ui.expirySubtitle}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {data.cards.map(c => (
            <div
              key={c.id}
              className="rounded-xl border border-gray-200 dark:border-gray-800 p-3.5 space-y-2 bg-gray-50/50 dark:bg-gray-900/40"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-sm text-gray-900 dark:text-gray-100 truncate">
                  {c.name}
                </span>
                <span
                  className={`px-2 py-0.5 text-[11px] rounded-full font-medium shrink-0 ${
                    expiryBadgeStyles[c.expiryRiskLevel]
                  }`}
                >
                  {ui.expiryRiskBadges[c.expiryRiskLevel]}
                </span>
              </div>

              {c.pointsExpiryMonths === 0 ? (
                <p className="text-xs text-gray-600 dark:text-gray-400">{ui.expiryNeverNote}</p>
              ) : c.annualPoints === 0 || c.yuanPer10kPoints === 0 ? (
                <p className="text-xs text-gray-600 dark:text-gray-400">{ui.expiryZeroPointsNote}</p>
              ) : (
                <>
                  <p className="text-xs text-gray-700 dark:text-gray-300">
                    {ui.expiryWindowLine(
                      c.pointsExpiryMonths,
                      formatInt(c.pointsEarnedInValidity),
                      formatInt(c.estimatedAtRiskPoints),
                      formatMoney(c.estimatedAtRiskValue)
                    )}
                  </p>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">
                    {c.expiryRiskLevel === 'high'
                      ? ui.expiryAdviceHigh
                      : c.expiryRiskLevel === 'moderate'
                      ? ui.expiryAdviceModerate
                      : ui.expiryAdviceLow}
                  </p>
                </>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Breakeven & Category Combo Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Breakeven Analysis */}
        <div className="card p-5 space-y-3">
          <div>
            <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
              <Sparkles className="w-4 h-4 text-brand-500" />
              <h3>{ui.breakevenTitle}</h3>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              {ui.breakevenSubtitle}
            </p>
          </div>

          <div className="rounded-lg bg-brand-50/50 dark:bg-brand-950/20 border border-brand-200/70 dark:border-brand-800/50 p-3 space-y-1.5 text-xs">
            <div className="font-semibold text-brand-800 dark:text-brand-200">
              {ui.crossoverHeader}
            </div>
            {data.crossoverPoints.length > 0 ? (
              data.crossoverPoints.map((cp, i) => (
                <div key={i} className="text-brand-900 dark:text-brand-100">
                  •{' '}
                  {ui.crossoverLine(
                    formatMoney(cp.monthlySpend),
                    cp.fromCardName,
                    cp.toCardName,
                    cp.reason === 'fee_waiver_unlock'
                      ? ui.crossoverWaiverReason
                      : ui.crossoverRateReason
                  )}
                </div>
              ))
            ) : (
              <div className="text-brand-900 dark:text-brand-100">
                {ui.noCrossoverNote(data.bestCardName)}
              </div>
            )}
            <div className="pt-1 border-t border-brand-200/60 dark:border-brand-800/40 space-y-0.5 text-gray-700 dark:text-gray-300">
              {data.breakevenSegments.map((seg, i) => (
                <div key={i}>
                  {ui.segmentLine(
                    formatMoney(seg.fromMonthlySpend),
                    seg.toMonthlySpend !== null ? formatMoney(seg.toMonthlySpend) : null,
                    seg.winnerCardName
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto max-h-64">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                  <th className="py-1.5 pr-2 font-medium">{ui.thMonthlySpend}</th>
                  {data.cards.map(c => (
                    <th key={c.id} className="py-1.5 px-2 font-medium">
                      {c.name}
                    </th>
                  ))}
                  <th className="py-1.5 pl-2 font-medium">{ui.thRecommended}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70">
                {data.sampleMonthlyPoints.map(pt => {
                  const winner = data.cards.find(c => c.id === pt.winnerCardId)
                  const isCurrent = Math.abs(pt.monthlySpend - data.monthlySpend) < 0.5
                  return (
                    <tr
                      key={pt.monthlySpend}
                      className={isCurrent ? 'bg-brand-50/60 dark:bg-brand-950/30 font-semibold' : ''}
                    >
                      <td className="py-1.5 pr-2 font-mono">{formatMoney(pt.monthlySpend)}</td>
                      {pt.cardNets.map(cn => (
                        <td
                          key={cn.cardId}
                          className={`py-1.5 px-2 font-mono ${
                            cn.cardId === pt.winnerCardId
                              ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                              : 'text-gray-600 dark:text-gray-400'
                          }`}
                        >
                          {formatMoney(cn.netBenefit)}
                        </td>
                      ))}
                      <td className="py-1.5 pl-2 text-gray-800 dark:text-gray-200">
                        {winner?.name}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Category Combo Suggestion */}
        <div className="card p-5 space-y-3">
          <div>
            <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
              <Layers className="w-4 h-4 text-emerald-500" />
              <h3>{ui.comboTitle}</h3>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{ui.comboSubtitle}</p>
          </div>

          <div className="space-y-2">
            {data.categoryBestMatches.map(m => (
              <div
                key={m.category}
                className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 dark:border-gray-800 px-3 py-2 text-xs"
              >
                <div>
                  <span className="font-semibold text-gray-900 dark:text-gray-100">
                    {ui.categories[m.category]}
                  </span>
                  <span className="text-gray-500 dark:text-gray-400 ml-2">
                    ({formatMoney(m.annualSpend)}/yr)
                  </span>
                </div>
                <div className="text-right">
                  <div className="font-medium text-emerald-700 dark:text-emerald-300">
                    {m.bestCardName}
                  </div>
                  <div className="text-gray-500 dark:text-gray-400 font-mono">
                    {m.bestEffectiveRatePct.toFixed(2)}% → {formatMoney(m.bestReward)}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-lg bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-800/50 p-3 text-xs text-emerald-900 dark:text-emerald-200">
            {data.hasSplitBenefit
              ? ui.comboGainNote(
                  formatMoney(data.optimalComboGrossReward),
                  formatMoney(data.optimalComboGainVsBestSingleGross)
                )
              : ui.comboSingleEnoughNote}
          </div>
        </div>
      </div>

      {/* Actionable Advice & Disclaimer */}
      <div className="card p-5 space-y-3">
        <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
          <ShieldCheck className="w-4 h-4 text-brand-500" />
          <h3>{ui.adviceTitle}</h3>
        </div>
        <ul className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
          {data.hasZeroSpend && (
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <span>{ui.adviceZeroSpend}</span>
            </li>
          )}
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
            <span>{ui.adviceLowSpend}</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
            <span>{ui.adviceCombo}</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <span>{ui.adviceWaiverTrap}</span>
          </li>
          <li className="flex items-start gap-2">
            <Info className="w-4 h-4 text-gray-400 shrink-0 mt-0.5" />
            <span>{ui.adviceGeneral}</span>
          </li>
        </ul>

        <p className="text-xs text-gray-500 dark:text-gray-400 pt-2 border-t border-gray-100 dark:border-gray-800">
          {ui.disclaimer}
        </p>
      </div>
    </div>
  )
}
