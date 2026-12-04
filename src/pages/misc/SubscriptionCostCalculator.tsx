import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  DEFAULT_ANNUAL_DISCOUNT_PCT,
  QUICK_ADD_TEMPLATES,
  SUBSCRIPTION_CATEGORIES,
  SUBSCRIPTION_PRESETS,
  WEEKS_PER_MONTH,
  parseAndCalculateSubscriptionCost,
  type BillingMode,
  type IncomeShareRating,
  type RenewalCycle,
  type SubscriptionCategory,
  type SubscriptionCostCalculationOutput,
  type SubscriptionCostResult,
  type SubscriptionCostValidationFailure,
  type SubscriptionErrorCode,
  type SubscriptionPreset,
  type SubscriptionRawInput,
  type SubscriptionRawItem,
  type SubscriptionTemplate,
} from '../../lib/subscriptionCostCalculator'
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Cloud,
  Dumbbell,
  Film,
  Info,
  Laptop,
  Layers,
  Music,
  PieChart,
  Plus,
  Repeat,
  RotateCcw,
  Sparkles,
  Trash2,
  TrendingDown,
  Wallet,
} from 'lucide-react'

const STORAGE_KEY = 'devtoolbox:subscription-cost-calculator:v1'
const DEFAULT_PRESET = SUBSCRIPTION_PRESETS[0]
const QUICK_INCOMES = [5000, 10000, 12000, 20000, 30000]

const CATEGORY_STYLES: Record<
  SubscriptionCategory,
  { stroke: string; dot: string; badge: string; bar: string }
> = {
  video: {
    stroke: '#f43f5e',
    dot: 'bg-rose-500',
    badge: 'text-rose-600 dark:text-rose-400',
    bar: 'bg-rose-500',
  },
  music: {
    stroke: '#10b981',
    dot: 'bg-emerald-500',
    badge: 'text-emerald-600 dark:text-emerald-400',
    bar: 'bg-emerald-500',
  },
  cloud: {
    stroke: '#06b6d4',
    dot: 'bg-cyan-500',
    badge: 'text-cyan-600 dark:text-cyan-400',
    bar: 'bg-cyan-500',
  },
  software: {
    stroke: '#3b82f6',
    dot: 'bg-blue-500',
    badge: 'text-blue-600 dark:text-blue-400',
    bar: 'bg-blue-500',
  },
  fitness: {
    stroke: '#f59e0b',
    dot: 'bg-amber-500',
    badge: 'text-amber-600 dark:text-amber-400',
    bar: 'bg-amber-500',
  },
  magazine: {
    stroke: '#8b5cf6',
    dot: 'bg-violet-500',
    badge: 'text-violet-600 dark:text-violet-400',
    bar: 'bg-violet-500',
  },
  other: {
    stroke: '#64748b',
    dot: 'bg-slate-500',
    badge: 'text-slate-600 dark:text-slate-400',
    bar: 'bg-slate-500',
  },
}

let itemCounter = 1
function nextItemId(): string {
  itemCounter += 1
  return `sub-${Date.now().toString(36)}-${itemCounter}`
}

function templateToRawItem(tpl: SubscriptionTemplate, lang: Language): SubscriptionRawItem {
  return {
    id: nextItemId(),
    name: tpl.names[lang],
    category: tpl.category,
    billingMode: tpl.billingMode,
    price: String(tpl.price),
    renewalCycle: tpl.renewalCycle,
    usesPerWeek: String(tpl.usesPerWeek),
  }
}

function presetToRawInput(preset: SubscriptionPreset, lang: Language): SubscriptionRawInput {
  return {
    monthlyIncome: String(preset.monthlyIncome),
    annualDiscountPct: String(preset.annualDiscountPct),
    items: preset.items.map(tpl => templateToRawItem(tpl, lang)),
  }
}

function isValidCategory(value: unknown): value is SubscriptionCategory {
  return typeof value === 'string' && SUBSCRIPTION_CATEGORIES.includes(value as SubscriptionCategory)
}

function isValidBillingMode(value: unknown): value is BillingMode {
  return value === 'monthly' || value === 'yearly'
}

function isValidRenewalCycle(value: unknown): value is RenewalCycle {
  return value === 'monthly' || value === 'quarterly' || value === 'yearly'
}

function loadSavedRaw(lang: Language): SubscriptionRawInput {
  const fallback = presetToRawInput(DEFAULT_PRESET, lang)
  if (typeof window === 'undefined') return fallback
  try {
    const rawStr = window.localStorage.getItem(STORAGE_KEY)
    if (!rawStr) return fallback
    const parsed = JSON.parse(rawStr) as Record<string, unknown>
    if (!parsed || typeof parsed !== 'object') return fallback
    const items: SubscriptionRawItem[] = Array.isArray(parsed.items)
      ? parsed.items
          .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
          .map(item => ({
            id: typeof item.id === 'string' && item.id ? item.id : nextItemId(),
            name: typeof item.name === 'string' ? item.name : '',
            category: isValidCategory(item.category) ? item.category : 'other',
            billingMode: isValidBillingMode(item.billingMode) ? item.billingMode : 'monthly',
            price: typeof item.price === 'string' ? item.price : '0',
            renewalCycle: isValidRenewalCycle(item.renewalCycle) ? item.renewalCycle : 'monthly',
            usesPerWeek: typeof item.usesPerWeek === 'string' ? item.usesPerWeek : '1',
          }))
      : fallback.items

    return {
      monthlyIncome:
        typeof parsed.monthlyIncome === 'string' ? parsed.monthlyIncome : fallback.monthlyIncome,
      annualDiscountPct:
        typeof parsed.annualDiscountPct === 'string'
          ? parsed.annualDiscountPct
          : fallback.annualDiscountPct,
      items,
    }
  } catch {
    return fallback
  }
}

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function getCategoryIcon(category: SubscriptionCategory) {
  switch (category) {
    case 'video':
      return <Film className="w-3.5 h-3.5" />
    case 'music':
      return <Music className="w-3.5 h-3.5" />
    case 'cloud':
      return <Cloud className="w-3.5 h-3.5" />
    case 'software':
      return <Laptop className="w-3.5 h-3.5" />
    case 'fitness':
      return <Dumbbell className="w-3.5 h-3.5" />
    case 'magazine':
      return <BookOpen className="w-3.5 h-3.5" />
    case 'other':
      return <Layers className="w-3.5 h-3.5" />
  }
}

interface UiCopy {
  presetsTitle: string
  presetLabels: Record<string, { title: string; subtitle: string }>
  addBtn: string
  resetBtn: string
  clearBtn: string
  copyReport: string
  configTitle: string
  monthlyIncomeLabel: string
  monthlyIncomePlaceholder: string
  monthlyIncomeHint: string
  annualDiscountLabel: string
  annualDiscountHint: string
  quickAddTitle: string
  quickAddHint: string
  perMonthShort: string
  perYearShort: string
  listTitle: string
  listCountBadge: (count: number) => string
  emptyStateTitle: string
  emptyStateDesc: string
  emptyAddBtn: string
  emptyLoadPresetBtn: string
  colName: string
  colCategory: string
  colBillingMode: string
  colPrice: string
  colRenewalCycle: string
  colUsesPerWeek: string
  namePlaceholder: string
  billingMonthly: string
  billingYearly: string
  renewalLabels: Record<RenewalCycle, string>
  categoryLabels: Record<SubscriptionCategory, string>
  approxMonthlyUses: (uses: string) => string
  idleInlineBadge: string
  deleteRowLabel: string
  kpiMonthlyTotal: string
  kpiMonthlySub: (active: number, idle: number) => string
  kpiAnnualTotal: string
  kpiAnnualIncomeSub: (pct: string, rating: string) => string
  kpiAnnualNoIncomeSub: string
  kpiIdleCount: string
  kpiIdleSub: (monthlyWaste: string) => string
  kpiNoIdleSub: string
  kpiAnnualSavings: string
  kpiAnnualSavingsSub: (optimizedAnnual: string) => string
  incomeRatingLabels: Record<IncomeShareRating, string>
  donutTitle: string
  donutCenterLabel: string
  donutEmptyNote: string
  donutCountSub: (count: number, idleCount: number) => string
  tableTitle: string
  tableSubtitle: string
  thService: string
  thBilling: string
  thUsage: string
  thAnnualCost: string
  thCostPerUse: string
  thShare: string
  thStatus: string
  perRenewalText: (cycle: string, amount: string) => string
  usageSummaryText: (week: string, month: string) => string
  costPerUseUnused: string
  costPerUseFree: string
  statusIdle: string
  statusActive: string
  statusFree: string
  adviceTitle: string
  incomeGuideTitle: string
  incomeGuideRanges: string[]
  incomeGuideWithValue: (pct: string, rating: string, monthlyCost: string, income: string) => string
  incomeGuideNoValue: string
  idlePriorityTitle: (count: number) => string
  idlePriorityItem: (rank: number, name: string, annual: string, usesMonth: string) => string
  noIdleAdvice: string
  annualVsMonthlyTitle: string
  annualVsMonthlyStats: (
    monthlyCount: number,
    monthlyAnnual: string,
    yearlyCount: number,
    yearlyAnnual: string
  ) => string
  annualSwitchTip: (discountPct: string, activeMonthlyTotal: string, savings: string) => string
  annualSwitchNone: string
  idleAnnualWarning: (amount: string) => string
  budgetLinkTitle: string
  budgetLinkDescWithIncome: (
    monthlySub: string,
    wantsBudget: string,
    wantsShare: string,
    entBudget: string,
    entShare: string
  ) => string
  budgetLinkDescNoIncome: (monthlySub: string) => string
  budgetLinkSavingsNote: (monthlySave: string, annualSave: string) => string
  budgetLinkBtn: string
  disclaimerTitle: string
  disclaimerText: string
  errors: Record<SubscriptionErrorCode, string>
  report: {
    header: string
    monthlyTotal: string
    annualTotal: string
    itemCount: string
    idleCount: string
    idleSavings: string
    optimizedAnnual: string
    incomeShare: string
    breakdownTitle: string
    itemsTitle: string
    idlePriorityTitle: string
    disclaimer: string
  }
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    presetsTitle: '订阅场景预设',
    presetLabels: {
      typical_worker: {
        title: '典型上班族组合',
        subtitle: '6 项订阅 · 含 2 项低频闲置示例',
      },
      minimal_essentials: {
        title: '极简刚需组合',
        subtitle: '3 项高频刚需 · 无闲置浪费',
      },
      heavy_creator: {
        title: '数字创作者重度订阅',
        subtitle: '7 项软件/媒体组合 · 高额年费测算',
      },
    },
    addBtn: '新增订阅',
    resetBtn: '恢复示例',
    clearBtn: '清空列表',
    copyReport: '复制分析报告',
    configTitle: '收入参考与年付折扣设置',
    monthlyIncomeLabel: '税后月收入（选填，用于计算占比与预算联动）',
    monthlyIncomePlaceholder: '留空或填 0 表示暂不估算收入占比',
    monthlyIncomeHint: '参考区间：<3% 轻量健康 · 3%~5% 适中 · 5%~8% 偏高 · ≥8% 建议立即精简',
    annualDiscountLabel: '年付相比月付平均折扣（%）',
    annualDiscountHint: '常见年卡约省 15%~20%（如“买10送2”约省 17%），用于测算月付转年付可省金额',
    quickAddTitle: '常用订阅快捷添加（参考价，点击即加入列表）',
    quickAddHint: '添加后可自由修改名称、金额与每周使用次数',
    perMonthShort: '/月',
    perYearShort: '/年',
    listTitle: '我的订阅清单',
    listCountBadge: count => `${count} 项`,
    emptyStateTitle: '订阅列表为空',
    emptyStateDesc: '当前没有任何订阅项目，月/年总支出均为 0。你可以点击上方常用订阅快捷添加，或手动新增一行。',
    emptyAddBtn: '添加第一项订阅',
    emptyLoadPresetBtn: '载入示例组合',
    colName: '订阅名称',
    colCategory: '分类',
    colBillingMode: '月费/年费切换',
    colPrice: '价格',
    colRenewalCycle: '续费周期',
    colUsesPerWeek: '使用频率（每周几次）',
    namePlaceholder: '例如：视频会员 / 云盘 / 健身卡',
    billingMonthly: '月费',
    billingYearly: '年费',
    renewalLabels: {
      monthly: '每月续费',
      quarterly: '每季续费',
      yearly: '每年续费',
    },
    categoryLabels: {
      video: '视频影音',
      music: '音乐音频',
      cloud: '云盘存储',
      software: '效率软件',
      fitness: '健身运动',
      magazine: '杂志阅读',
      other: '其他服务',
    },
    approxMonthlyUses: uses => `约 ${uses} 次/月`,
    idleInlineBadge: '闲置 (<1次/月)',
    deleteRowLabel: '删除该订阅',
    kpiMonthlyTotal: '月总支出',
    kpiMonthlySub: (active, idle) => `高频活跃 ${active} 项 · 闲置 ${idle} 项`,
    kpiAnnualTotal: '年总支出',
    kpiAnnualIncomeSub: (pct, rating) => `占月收入 ${pct}%（${rating}）`,
    kpiAnnualNoIncomeSub: '填写月收入可查看支出占比评级',
    kpiIdleCount: '闲置订阅提醒',
    kpiIdleSub: monthlyWaste => `月均浪费 ${monthlyWaste}（月使用 <1 次）`,
    kpiNoIdleSub: '太棒了，当前没有月均使用 <1 次的闲置订阅',
    kpiAnnualSavings: '砍掉闲置后年省金额',
    kpiAnnualSavingsSub: optimizedAnnual => `优化后年总支出降至 ${optimizedAnnual}`,
    incomeRatingLabels: {
      none: '未设置收入',
      healthy: '轻量健康 (<3%)',
      moderate: '适中可控 (3%~5%)',
      high: '偏高需精简 (5%~8%)',
      excessive: '过高预警 (≥8%)',
    },
    donutTitle: '各分类年度支出占比',
    donutCenterLabel: '年总支出',
    donutEmptyNote: '当前年度总支出为 0，暂无可绘制的占比分布。',
    donutCountSub: (count, idleCount) =>
      idleCount > 0 ? `${count} 项（含 ${idleCount} 项闲置）` : `${count} 项`,
    tableTitle: '单项订阅年成本与单次使用成本明细',
    tableSubtitle: '按每周使用次数换算月均使用（×4.33 周），月均 <1 次自动标红提示',
    thService: '订阅项目',
    thBilling: '计费与续费',
    thUsage: '使用频率',
    thAnnualCost: '年成本 / 月均',
    thCostPerUse: '单次使用成本',
    thShare: '年支出占比',
    thStatus: '状态评估',
    perRenewalText: (cycle, amount) => `${cycle} · 每次扣款 ${amount}`,
    usageSummaryText: (week, month) => `${week} 次/周（约 ${month} 次/月）`,
    costPerUseUnused: '未使用 (∞)',
    costPerUseFree: '0.00（免费）',
    statusIdle: '闲置 · 建议取消',
    statusActive: '高频使用',
    statusFree: '免费体验',
    adviceTitle: '订阅优化结论与理财建议',
    incomeGuideTitle: '1. 订阅支出占月收入比例参考区间',
    incomeGuideRanges: [
      '健康区间 < 3%：订阅消费克制，不影响储蓄节奏',
      '适中区间 3% ~ 5%：整体可控，建议每季度复盘一次续费清单',
      '偏高区间 5% ~ 8%：存在多个可替代或低频会员，建议裁撤 1~2 项',
      '预警区间 ≥ 8%：固定刚性扣费偏重，需优先清理闲置并关闭自动续费',
    ],
    incomeGuideWithValue: (pct, rating, monthlyCost, income) =>
      `当前月订阅支出 ${monthlyCost}，占月收入 ${income} 的 ${pct}%，处于「${rating}」。`,
    incomeGuideNoValue: '当前未填写税后月收入；可在上方填入月收入以自动评估订阅负担水平。',
    idlePriorityTitle: count => `2. 闲置订阅优先取消清单（共 ${count} 项，按年省金额从高到低）`,
    idlePriorityItem: (rank, name, annual, usesMonth) =>
      `第 ${rank} 优先取消「${name}」：月均仅使用 ${usesMonth} 次，取消可年省 ${annual}`,
    noIdleAdvice: '2. 闲置订阅检查：当前所有订阅月均使用均 ≥ 1 次，暂无明显的“吃灰”扣费项。',
    annualVsMonthlyTitle: '3. 年付 vs 月付省钱对比',
    annualVsMonthlyStats: (monthlyCount, monthlyAnnual, yearlyCount, yearlyAnnual) =>
      `当前按月费录入 ${monthlyCount} 项（折合年支出 ${monthlyAnnual}），按年费录入 ${yearlyCount} 项（年支出 ${yearlyAnnual}）。`,
    annualSwitchTip: (discountPct, activeMonthlyTotal, savings) =>
      `对于仍在高频使用的月付订阅（年支出 ${activeMonthlyTotal}），若转为年付并享受约 ${discountPct}% 折扣，预计每年可额外节省约 ${savings}。`,
    annualSwitchNone: '当前没有高频使用的月付订阅可转年付；切勿为低频试用服务提前买年卡。',
    idleAnnualWarning: amount =>
      `注意：你的闲置订阅中有 ${amount}/年 采用了年付锁定，建议立即取消自动续费，避免到期再次扣款。`,
    budgetLinkTitle: '4. 与 077 家庭月度预算规划器联动',
    budgetLinkDescWithIncome: (monthlySub, wantsBudget, wantsShare, entBudget, entShare) =>
      `按 50/30/20 法则，月收入对应的「想要支出（30%）」参考预算为 ${wantsBudget}，「休闲娱乐（9%）」参考预算为 ${entBudget}。当前订阅月支出 ${monthlySub} 占想要预算的 ${wantsShare}%、占休闲娱乐参考预算的 ${entShare}%。`,
    budgetLinkDescNoIncome: monthlySub =>
      `当前订阅每月固定占用预算 ${monthlySub}，建议将其归入家庭月度预算中的「休闲娱乐 / 想要支出」分项统一管控。`,
    budgetLinkSavingsNote: (monthlySave, annualSave) =>
      `若砍掉闲置订阅，每月可立即释放 ${monthlySave}（全年 ${annualSave}）直接转入储蓄或应急金计划。`,
    budgetLinkBtn: '前往 077 家庭月度预算规划器',
    disclaimerTitle: '隐私与免责声明',
    disclaimerText:
      '本工具所有计算均在本地完成，订阅清单数据仅保存在您的浏览器本地存储（localStorage）中，绝不上传任何服务器；参考价格与占比区间仅供个人消费分析参考。',
    errors: {
      invalid_monthly_income: '月收入格式无效，请输入有效数字或留空。',
      negative_monthly_income: '月收入不能为负数。',
      monthly_income_too_large: '月收入数值过大，请控制在 1 亿以内。',
      invalid_annual_discount: '年付折扣率格式无效，请输入 0~60 之间的数字。',
      annual_discount_out_of_range: '年付折扣率需在 0% 到 60% 之间。',
      empty_name: '存在未填写名称的订阅行，请填写名称或删除空行。',
      invalid_price: '订阅价格格式无效，请输入有效数字（免费可填 0）。',
      negative_price: '订阅价格不能为负数（免费请填 0）。',
      price_too_large: '单项订阅价格过大，请检查输入金额。',
      invalid_uses_per_week: '每周使用次数格式无效，请输入数字（未用可填 0）。',
      negative_uses_per_week: '每周使用次数不能为负数。',
      uses_per_week_too_large: '每周使用次数过高（上限 100 次/周），请核对输入。',
    },
    report: {
      header: '订阅服务年度成本分析报告',
      monthlyTotal: '月总支出',
      annualTotal: '年总支出',
      itemCount: '订阅总项数',
      idleCount: '闲置订阅数',
      idleSavings: '砍掉闲置年省',
      optimizedAnnual: '优化后年支出',
      incomeShare: '占月收入比例',
      breakdownTitle: '分类年度支出占比：',
      itemsTitle: '订阅明细：',
      idlePriorityTitle: '优先取消清单：',
      disclaimer: '说明：数据仅保存在本地浏览器，不上传服务器，结果仅供参考。',
    },
  },
  'en-US': {
    presetsTitle: 'Scenario Presets',
    presetLabels: {
      typical_worker: {
        title: 'Typical Commuter Stack',
        subtitle: '6 subscriptions · includes 2 idle examples',
      },
      minimal_essentials: {
        title: 'Minimal Essentials',
        subtitle: '3 high-usage tools · zero idle waste',
      },
      heavy_creator: {
        title: 'Digital Creator Stack',
        subtitle: '7 software & media plans · high spend test',
      },
    },
    addBtn: 'Add Subscription',
    resetBtn: 'Reset Sample',
    clearBtn: 'Clear List',
    copyReport: 'Copy Report',
    configTitle: 'Income Benchmark & Annual Discount',
    monthlyIncomeLabel: 'Monthly After-Tax Income (Optional, for share & budget linkage)',
    monthlyIncomePlaceholder: 'Leave blank or 0 to skip income ratio',
    monthlyIncomeHint: 'Reference bands: <3% Healthy · 3%–5% Moderate · 5%–8% High · ≥8% Excessive',
    annualDiscountLabel: 'Avg Annual vs. Monthly Discount (%)',
    annualDiscountHint: 'Annual plans typically save 15%–20% (e.g. 2 months free ≈ 17%)',
    quickAddTitle: 'Quick-Add Common Subscriptions (Reference Prices)',
    quickAddHint: 'Click to append to your list; edit name, price, or frequency anytime',
    perMonthShort: '/mo',
    perYearShort: '/yr',
    listTitle: 'Your Subscriptions',
    listCountBadge: count => `${count} items`,
    emptyStateTitle: 'Your subscription list is empty',
    emptyStateDesc:
      'Total monthly and annual spending is currently 0. Use quick-add chips above or add a custom row below.',
    emptyAddBtn: 'Add First Subscription',
    emptyLoadPresetBtn: 'Load Sample Stack',
    colName: 'Service Name',
    colCategory: 'Category',
    colBillingMode: 'Fee Mode',
    colPrice: 'Price',
    colRenewalCycle: 'Renewal Cycle',
    colUsesPerWeek: 'Usage (times / week)',
    namePlaceholder: 'e.g. Streaming / Cloud / Gym',
    billingMonthly: 'Monthly',
    billingYearly: 'Yearly',
    renewalLabels: {
      monthly: 'Every Month',
      quarterly: 'Every Quarter',
      yearly: 'Every Year',
    },
    categoryLabels: {
      video: 'Video',
      music: 'Music',
      cloud: 'Cloud Storage',
      software: 'Software',
      fitness: 'Fitness',
      magazine: 'Magazines',
      other: 'Other',
    },
    approxMonthlyUses: uses => `≈ ${uses}/mo`,
    idleInlineBadge: 'Idle (<1/mo)',
    deleteRowLabel: 'Remove subscription',
    kpiMonthlyTotal: 'Total Monthly Spend',
    kpiMonthlySub: (active, idle) => `${active} active · ${idle} idle`,
    kpiAnnualTotal: 'Total Annual Spend',
    kpiAnnualIncomeSub: (pct, rating) => `${pct}% of monthly income (${rating})`,
    kpiAnnualNoIncomeSub: 'Enter monthly income to evaluate burden ratio',
    kpiIdleCount: 'Idle Subscriptions',
    kpiIdleSub: monthlyWaste => `${monthlyWaste}/mo wasted (<1 use/mo)`,
    kpiNoIdleSub: 'Great! No idle subscriptions (<1 use/month)',
    kpiAnnualSavings: 'Annual Savings If Idle Cut',
    kpiAnnualSavingsSub: optimizedAnnual => `Optimized annual spend: ${optimizedAnnual}`,
    incomeRatingLabels: {
      none: 'No Income Set',
      healthy: 'Healthy (<3%)',
      moderate: 'Moderate (3%–5%)',
      high: 'High (5%–8%)',
      excessive: 'Excessive (≥8%)',
    },
    donutTitle: 'Annual Spend by Category',
    donutCenterLabel: 'Annual Total',
    donutEmptyNote: 'Annual spend is currently 0, no category breakdown to chart.',
    donutCountSub: (count, idleCount) =>
      idleCount > 0 ? `${count} items (${idleCount} idle)` : `${count} items`,
    tableTitle: 'Per-Subscription Annual Cost & Cost-Per-Use',
    tableSubtitle:
      'Monthly uses = weekly uses × 4.33 weeks; subscriptions used <1 time/month are flagged red',
    thService: 'Subscription',
    thBilling: 'Billing & Renewal',
    thUsage: 'Frequency',
    thAnnualCost: 'Annual / Monthly',
    thCostPerUse: 'Cost per Use',
    thShare: 'Share',
    thStatus: 'Status',
    perRenewalText: (cycle, amount) => `${cycle} · ${amount} per charge`,
    usageSummaryText: (week, month) => `${week}/wk (≈ ${month}/mo)`,
    costPerUseUnused: 'Unused (∞)',
    costPerUseFree: '0.00 (Free)',
    statusIdle: 'Idle · Cancel',
    statusActive: 'Active',
    statusFree: 'Free Tier',
    adviceTitle: 'Insights & Action Plan',
    incomeGuideTitle: '1. Subscription Share of Monthly Income Reference',
    incomeGuideRanges: [
      'Healthy (< 3%): Lean digital spending with minimal impact on savings',
      'Moderate (3%–5%): Manageable; review auto-renewals quarterly',
      'High (5%–8%): Likely overlapping or underused plans; trim 1–2 items',
      'Excessive (≥ 8%): Heavy recurring drain; cancel idle plans immediately',
    ],
    incomeGuideWithValue: (pct, rating, monthlyCost, income) =>
      `Your monthly subscriptions (${monthlyCost}) equal ${pct}% of monthly income (${income}) — rated "${rating}".`,
    incomeGuideNoValue:
      'Monthly income is not set. Add it above to benchmark subscriptions against your income.',
    idlePriorityTitle: count =>
      `2. Priority Cancellation List (${count} idle items, ranked by annual savings)`,
    idlePriorityItem: (rank, name, annual, usesMonth) =>
      `#${rank} Cancel "${name}": used only ${usesMonth}×/month — saves ${annual}/year`,
    noIdleAdvice:
      '2. Idle Check: Every subscription is used at least once per month. No obvious shelfware detected.',
    annualVsMonthlyTitle: '3. Annual vs. Monthly Billing Comparison',
    annualVsMonthlyStats: (monthlyCount, monthlyAnnual, yearlyCount, yearlyAnnual) =>
      `Currently ${monthlyCount} monthly-billed items (${monthlyAnnual}/yr) and ${yearlyCount} annual-billed items (${yearlyAnnual}/yr).`,
    annualSwitchTip: (discountPct, activeMonthlyTotal, savings) =>
      `Switching actively used monthly plans (${activeMonthlyTotal}/yr) to annual billing at a ${discountPct}% discount could save about ${savings}/year.`,
    annualSwitchNone:
      'No actively used monthly-billed plans to convert; avoid locking uncertain low-usage apps into annual contracts.',
    idleAnnualWarning: amount =>
      `Heads up: ${amount}/yr of your idle subscriptions are billed annually—turn off auto-renewal right away.`,
    budgetLinkTitle: '4. Sync with 077 Monthly Household Budget Planner',
    budgetLinkDescWithIncome: (monthlySub, wantsBudget, wantsShare, entBudget, entShare) =>
      `Under the 50/30/20 rule, your suggested Wants budget (30%) is ${wantsBudget} and Entertainment sub-budget (9%) is ${entBudget}. Subscriptions (${monthlySub}/mo) take ${wantsShare}% of Wants and ${entShare}% of Entertainment.`,
    budgetLinkDescNoIncome: monthlySub =>
      `Subscriptions commit ${monthlySub}/mo of fixed spending—track them inside the Wants / Entertainment category of the Monthly Budget Planner.`,
    budgetLinkSavingsNote: (monthlySave, annualSave) =>
      `Cutting idle items frees ${monthlySave}/mo (${annualSave}/yr) directly toward your monthly savings goal.`,
    budgetLinkBtn: 'Open 077 Monthly Budget Planner',
    disclaimerTitle: 'Local Privacy & Disclaimer',
    disclaimerText:
      'All calculations run locally and your list is saved only in browser localStorage—never uploaded to any server. Reference benchmarks are for personal planning only.',
    errors: {
      invalid_monthly_income: 'Invalid monthly income. Enter a valid number or leave blank.',
      negative_monthly_income: 'Monthly income cannot be negative.',
      monthly_income_too_large: 'Monthly income exceeds the 100,000,000 limit.',
      invalid_annual_discount: 'Invalid annual discount percentage.',
      annual_discount_out_of_range: 'Annual discount must be between 0% and 60%.',
      empty_name: 'One or more subscription rows have an empty name.',
      invalid_price: 'Invalid subscription price. Enter a valid number (0 for free).',
      negative_price: 'Subscription price cannot be negative.',
      price_too_large: 'Subscription price exceeds the 1,000,000 limit.',
      invalid_uses_per_week: 'Invalid weekly usage frequency.',
      negative_uses_per_week: 'Weekly usage cannot be negative.',
      uses_per_week_too_large: 'Weekly usage cannot exceed 100 times/week.',
    },
    report: {
      header: 'Subscription Annual Cost Report',
      monthlyTotal: 'Monthly Total',
      annualTotal: 'Annual Total',
      itemCount: 'Subscriptions',
      idleCount: 'Idle Count',
      idleSavings: 'Idle Annual Savings',
      optimizedAnnual: 'Optimized Annual Cost',
      incomeShare: 'Share of Income',
      breakdownTitle: 'Category Breakdown:',
      itemsTitle: 'Subscription Items:',
      idlePriorityTitle: 'Priority Cancellations:',
      disclaimer: 'Note: Data is stored locally in your browser only; results are for reference.',
    },
  },
  'ja-JP': {
    presetsTitle: '利用シーン別プリセット',
    presetLabels: {
      typical_worker: {
        title: '一般的な会社員セット',
        subtitle: '6件のサブスク · 低頻度2件の例を含む',
      },
      minimal_essentials: {
        title: 'ミニマル厳選セット',
        subtitle: '高頻度の必須3件 · 無駄なし',
      },
      heavy_creator: {
        title: 'クリエイター向け構成',
        subtitle: 'ソフト・メディア7件 · 高額試算例',
      },
    },
    addBtn: 'サブスクを追加',
    resetBtn: '例に戻す',
    clearBtn: 'リストを空にする',
    copyReport: 'レポートをコピー',
    configTitle: '収入目安・年払い割引の設定',
    monthlyIncomeLabel: '手取り月収（任意：収入比率・家計予算連携用）',
    monthlyIncomePlaceholder: '空欄または 0 で収入比率を非表示',
    monthlyIncomeHint: '目安：<3% 健全 · 3%〜5% 適正 · 5%〜8% やや高め · ≥8% 要見直し',
    annualDiscountLabel: '年払い切替時の平均割引率（%）',
    annualDiscountHint: '年額プランは月払い比 15%〜20% 割引（2ヶ月無料≒17%）が一般的です',
    quickAddTitle: '定番サブスクをワンクリック追加（参考価格）',
    quickAddHint: '追加後に名称・金額・利用頻度を自由に編集できます',
    perMonthShort: '/月',
    perYearShort: '/年',
    listTitle: 'サブスクリプション一覧',
    listCountBadge: count => `${count} 件`,
    emptyStateTitle: 'サブスクが登録されていません',
    emptyStateDesc:
      '現在の月額・年額合計は 0 です。上の定番リストから追加するか、新しい行を追加してください。',
    emptyAddBtn: '最初のサブスクを追加',
    emptyLoadPresetBtn: 'サンプルを読み込む',
    colName: 'サービス名',
    colCategory: 'カテゴリ',
    colBillingMode: '月額/年額切替',
    colPrice: '料金',
    colRenewalCycle: '更新周期',
    colUsesPerWeek: '利用頻度（週あたり回数）',
    namePlaceholder: '例：動画配信 / クラウド / ジム',
    billingMonthly: '月額',
    billingYearly: '年額',
    renewalLabels: {
      monthly: '毎月更新',
      quarterly: '3ヶ月ごと',
      yearly: '毎年更新',
    },
    categoryLabels: {
      video: '動画配信',
      music: '音楽配信',
      cloud: 'クラウド容量',
      software: 'ソフト・アプリ',
      fitness: 'フィットネス',
      magazine: '雑誌・読み放題',
      other: 'その他',
    },
    approxMonthlyUses: uses => `月約 ${uses} 回`,
    idleInlineBadge: '休眠 (<1回/月)',
    deleteRowLabel: '削除',
    kpiMonthlyTotal: '月額合計',
    kpiMonthlySub: (active, idle) => `利用中 ${active} 件 · 休眠 ${idle} 件`,
    kpiAnnualTotal: '年額合計',
    kpiAnnualIncomeSub: (pct, rating) => `月収の ${pct}%（${rating}）`,
    kpiAnnualNoIncomeSub: '月収を入力すると負担率を評価できます',
    kpiIdleCount: '休眠サブスク警告',
    kpiIdleSub: monthlyWaste => `月あたり ${monthlyWaste} の無駄（月1回未満）`,
    kpiNoIdleSub: '月1回未満の休眠サブスクはありません',
    kpiAnnualSavings: '休眠解約での年間節約額',
    kpiAnnualSavingsSub: optimizedAnnual => `最適化後の年額合計：${optimizedAnnual}`,
    incomeRatingLabels: {
      none: '収入未設定',
      healthy: '健全 (<3%)',
      moderate: '適正 (3%〜5%)',
      high: 'やや高め (5%〜8%)',
      excessive: '過多警告 (≥8%)',
    },
    donutTitle: 'カテゴリ別年間支出割合',
    donutCenterLabel: '年額合計',
    donutEmptyNote: '年間支出が 0 のため、グラフを表示できません。',
    donutCountSub: (count, idleCount) =>
      idleCount > 0 ? `${count} 件（休眠 ${idleCount} 件）` : `${count} 件`,
    tableTitle: '項目別 年間コスト・1回あたり利用コスト',
    tableSubtitle: '週回数×4.33週で月平均回数を算出し、月1回未満を赤色で強調表示します',
    thService: 'サービス',
    thBilling: '課金・更新周期',
    thUsage: '利用頻度',
    thAnnualCost: '年額 / 月換算',
    thCostPerUse: '1回あたり単価',
    thShare: '構成比',
    thStatus: '判定',
    perRenewalText: (cycle, amount) => `${cycle} · 1回 ${amount}`,
    usageSummaryText: (week, month) => `週 ${week} 回（月約 ${month} 回）`,
    costPerUseUnused: '未使用 (∞)',
    costPerUseFree: '0.00（無料）',
    statusIdle: '休眠 · 解約候補',
    statusActive: '継続利用',
    statusFree: '無料プラン',
    adviceTitle: '見直し結論・節約アドバイス',
    incomeGuideTitle: '1. 月収に対するサブスク支出比率の目安',
    incomeGuideRanges: [
      '健全（< 3%）：無理のない範囲で貯蓄に影響しません',
      '適正（3%〜5%）：標準的ですが四半期ごとの棚卸しを推奨',
      'やや高め（5%〜8%）：重複や低頻度サービスを1〜2件整理すると効果的',
      '警告（≥ 8%）：固定費負担が過大です。休眠契約の自動更新を即停止しましょう',
    ],
    incomeGuideWithValue: (pct, rating, monthlyCost, income) =>
      `月額合計 ${monthlyCost} は月収 ${income} の ${pct}% で「${rating}」水準です。`,
    incomeGuideNoValue: '月収が未入力です。上で月収を入力すると負担水準を自動判定します。',
    idlePriorityTitle: count => `2. 解約優先リスト（休眠 ${count} 件 · 年間節約額が大きい順）`,
    idlePriorityItem: (rank, name, annual, usesMonth) =>
      `優先度 ${rank}「${name}」：月平均 ${usesMonth} 回利用 → 解約で年 ${annual} 節約`,
    noIdleAdvice: '2. 休眠チェック：すべて月1回以上利用されており、明確な無駄遣いは見当たりません。',
    annualVsMonthlyTitle: '3. 年払い vs 月払いの節約比較',
    annualVsMonthlyStats: (monthlyCount, monthlyAnnual, yearlyCount, yearlyAnnual) =>
      `現在 月額登録 ${monthlyCount} 件（年換算 ${monthlyAnnual}）、年額登録 ${yearlyCount} 件（年 ${yearlyAnnual}）です。`,
    annualSwitchTip: (discountPct, activeMonthlyTotal, savings) =>
      `よく使う月額プラン（年換算 ${activeMonthlyTotal}）を年払いに切り替え（約 ${discountPct}% 割引想定）すると、年約 ${savings} 節約できます。`,
    annualSwitchNone: '年払いに切り替えるべき高頻度な月額プランはありません。低頻度プランの年契約は避けましょう。',
    idleAnnualWarning: amount =>
      `注意：休眠サブスクのうち年額 ${amount} が年払いで固定されています。次回更新前に自動更新をオフにしてください。`,
    budgetLinkTitle: '4. 077 家計月間予算プランナーとの連携',
    budgetLinkDescWithIncome: (monthlySub, wantsBudget, wantsShare, entBudget, entShare) =>
      `50/30/20 ルールでは「ゆとり・欲しいもの（30%）」目安は ${wantsBudget}、「娯楽（9%）」目安は ${entBudget} です。サブスク月額 ${monthlySub} はゆとり予算の ${wantsShare}%、娯楽予算の ${entShare}% を占めています。`,
    budgetLinkDescNoIncome: monthlySub =>
      `サブスクで毎月 ${monthlySub} が固定費化しています。家計月間予算プランナーの「娯楽 / ゆとり支出」枠で管理しましょう。`,
    budgetLinkSavingsNote: (monthlySave, annualSave) =>
      `休眠サブスクを解約すると毎月 ${monthlySave}（年間 ${annualSave}）を貯蓄目標へ回せます。`,
    budgetLinkBtn: '077 家計月間予算プランナーを開く',
    disclaimerTitle: 'プライバシーと免責事項',
    disclaimerText:
      '計算はすべてブラウザ内で完結し、データは localStorage にのみ保存されサーバーへ送信されません。参考金額・目安区間は家計管理の参考用です。',
    errors: {
      invalid_monthly_income: '月収の数値が無効です。',
      negative_monthly_income: '月収は 0 以上で入力してください。',
      monthly_income_too_large: '月収が大きすぎます（1億以下にしてください）。',
      invalid_annual_discount: '年払い割引率の数値が無効です。',
      annual_discount_out_of_range: '年払い割引率は 0%〜60% の範囲で指定してください。',
      empty_name: 'サービス名が空の行があります。入力するか削除してください。',
      invalid_price: '料金の数値が無効です（無料は 0 を入力）。',
      negative_price: '料金は 0 以上で入力してください。',
      price_too_large: '料金が大きすぎます（1,000,000 以下にしてください）。',
      invalid_uses_per_week: '週あたり利用回数の数値が無効です。',
      negative_uses_per_week: '利用回数は 0 以上で入力してください。',
      uses_per_week_too_large: '週あたり利用回数は 100 以下で入力してください。',
    },
    report: {
      header: 'サブスク年間コスト分析レポート',
      monthlyTotal: '月額合計',
      annualTotal: '年額合計',
      itemCount: '契約件数',
      idleCount: '休眠件数',
      idleSavings: '休眠解約で年節約',
      optimizedAnnual: '見直し後の年額',
      incomeShare: '月収比率',
      breakdownTitle: 'カテゴリ別年間内訳：',
      itemsTitle: 'サブスク明細：',
      idlePriorityTitle: '解約優先リスト：',
      disclaimer: '注記：データはブラウザ内にのみ保存され、結果は参考値です。',
    },
  },
}

interface DonutSegment {
  id: SubscriptionCategory
  label: string
  amount: number
  ratio: number
  count: number
  idleCount: number
  stroke: string
  dot: string
}

function buildDonutSegments(result: SubscriptionCostResult, ui: UiCopy): DonutSegment[] {
  const denom = result.totalAnnualCost
  if (denom <= 0) return []
  return result.categoryBreakdown
    .filter(item => item.annualCost > 0)
    .map(item => ({
      id: item.category,
      label: ui.categoryLabels[item.category],
      amount: item.annualCost,
      ratio: item.annualCost / denom,
      count: item.count,
      idleCount: item.idleCount,
      stroke: CATEGORY_STYLES[item.category].stroke,
      dot: CATEGORY_STYLES[item.category].dot,
    }))
}

export default function SubscriptionCostCalculator() {
  const { language } = useI18n()
  const ui = UI_COPY[language]

  const [rawInput, setRawInput] = useState<SubscriptionRawInput>(() => loadSavedRaw(language))

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(rawInput))
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  }, [rawInput])

  const response = useMemo(() => parseAndCalculateSubscriptionCost(rawInput), [rawInput])
  const result = response.ok ? (response as SubscriptionCostCalculationOutput).result : null
  const validationFailure = response.ok ? null : (response as SubscriptionCostValidationFailure)

  const applyPreset = (presetId: string) => {
    const preset = SUBSCRIPTION_PRESETS.find(p => p.id === presetId)
    if (!preset) return
    setRawInput(presetToRawInput(preset, language))
  }

  const handleReset = () => applyPreset(DEFAULT_PRESET.id)

  const handleClear = () => {
    setRawInput(prev => ({
      ...prev,
      items: [],
    }))
  }

  const handleAddEmptyRow = () => {
    const defaultName =
      language === 'zh-CN'
        ? `新订阅 ${rawInput.items.length + 1}`
        : language === 'ja-JP'
          ? `新規サブスク ${rawInput.items.length + 1}`
          : `Subscription ${rawInput.items.length + 1}`
    setRawInput(prev => ({
      ...prev,
      items: [
        ...prev.items,
        {
          id: nextItemId(),
          name: defaultName,
          category: 'other',
          billingMode: 'monthly',
          price: '15',
          renewalCycle: 'monthly',
          usesPerWeek: '1',
        },
      ],
    }))
  }

  const handleQuickAdd = (tpl: SubscriptionTemplate) => {
    setRawInput(prev => ({
      ...prev,
      items: [...prev.items, templateToRawItem(tpl, language)],
    }))
  }

  const handleRemoveRow = (id: string) => {
    setRawInput(prev => ({
      ...prev,
      items: prev.items.filter(item => item.id !== id),
    }))
  }

  const updateItemField = <K extends keyof SubscriptionRawItem>(
    id: string,
    field: K,
    value: SubscriptionRawItem[K]
  ) => {
    setRawInput(prev => ({
      ...prev,
      items: prev.items.map(item => (item.id === id ? { ...item, [field]: value } : item)),
    }))
  }

  const handleToggleBillingMode = (id: string, mode: BillingMode) => {
    setRawInput(prev => ({
      ...prev,
      items: prev.items.map(item => {
        if (item.id !== id) return item
        const nextRenewal: RenewalCycle = mode === 'yearly' ? 'yearly' : 'monthly'
        return {
          ...item,
          billingMode: mode,
          renewalCycle: nextRenewal,
        }
      }),
    }))
  }

  const donutSegments = useMemo(() => {
    if (!result) return []
    return buildDonutSegments(result, ui)
  }, [result, ui])

  const reportText = useMemo(() => {
    if (!result) return ''
    const lines = [
      `=== ${ui.report.header} ===`,
      `${ui.report.monthlyTotal}: ${formatMoney(result.totalMonthlyCost)}`,
      `${ui.report.annualTotal}: ${formatMoney(result.totalAnnualCost)}`,
      `${ui.report.itemCount}: ${result.itemCount}`,
      `${ui.report.idleCount}: ${result.idleCount}`,
      `${ui.report.idleSavings}: ${formatMoney(result.idleAnnualSavings)}`,
      `${ui.report.optimizedAnnual}: ${formatMoney(result.optimizedAnnualCost)}`,
    ]
    if (result.incomeSharePct !== null) {
      lines.push(
        `${ui.report.incomeShare}: ${result.incomeSharePct.toFixed(1)}% (${ui.incomeRatingLabels[result.incomeShareRating]})`
      )
    }
    if (result.categoryBreakdown.length > 0) {
      lines.push('', ui.report.breakdownTitle)
      for (const cat of result.categoryBreakdown) {
        lines.push(
          `- ${ui.categoryLabels[cat.category]}: ${formatMoney(cat.annualCost)}/yr (${cat.sharePct.toFixed(1)}%)`
        )
      }
    }
    if (result.items.length > 0) {
      lines.push('', ui.report.itemsTitle)
      for (const item of result.items) {
        const cpu =
          item.costPerUse === null ? ui.costPerUseUnused : formatMoney(item.costPerUse)
        lines.push(
          `- ${item.name} [${ui.categoryLabels[item.category]}]: ${formatMoney(item.annualCost)}/yr | ${item.usesPerMonth.toFixed(1)}/mo | CPU: ${cpu}${item.isIdle ? ' [IDLE]' : ''}`
        )
      }
    }
    if (result.idleCancelPriority.length > 0) {
      lines.push('', ui.report.idlePriorityTitle)
      for (const item of result.idleCancelPriority) {
        lines.push(
          `- #${item.priorityRank} ${item.name}: ${formatMoney(item.annualCost)}/yr (${item.usesPerMonth.toFixed(2)}/mo)`
        )
      }
    }
    lines.push('', ui.report.disclaimer)
    return lines.join('\n')
  }, [result, ui])

  const ratingBadgeClass = (rating: IncomeShareRating) => {
    switch (rating) {
      case 'healthy':
        return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
      case 'moderate':
        return 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 border-sky-200 dark:border-sky-800'
      case 'high':
        return 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800'
      case 'excessive':
        return 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800'
      case 'none':
        return 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300 border-gray-200 dark:border-gray-700'
    }
  }

  return (
    <ToolPage>
      <div className="flex flex-col gap-6">
        {/* Presets & Action Toolbar */}
        <div className="card p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-gray-200">
              <Sparkles className="w-4 h-4 text-brand-500" />
              <span>{ui.presetsTitle}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleAddEmptyRow}
                className="btn-primary btn-sm inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{ui.addBtn}</span>
              </button>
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
              <CopyButton text={reportText} label={ui.copyReport} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {SUBSCRIPTION_PRESETS.map(preset => {
              const label = ui.presetLabels[preset.id]
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset.id)}
                  className="text-left p-2.5 rounded-lg border border-gray-200 dark:border-gray-800 hover:border-brand-400 dark:hover:border-brand-600 hover:bg-brand-50/40 dark:hover:bg-brand-950/20 transition-colors"
                >
                  <div className="text-xs font-semibold text-gray-900 dark:text-gray-100 truncate">
                    {label?.title ?? preset.id}
                  </div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5 truncate">
                    {label?.subtitle}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Income & Annual Discount Config */}
        <div className="card p-5 flex flex-col gap-4">
          <div className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100">
            <Wallet className="w-4 h-4 text-brand-500" />
            <h2>{ui.configTitle}</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="scc-income"
                className="text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                {ui.monthlyIncomeLabel}
              </label>
              <input
                id="scc-income"
                type="number"
                min="0"
                step="500"
                value={rawInput.monthlyIncome}
                onChange={e =>
                  setRawInput(prev => ({ ...prev, monthlyIncome: e.target.value }))
                }
                placeholder={ui.monthlyIncomePlaceholder}
                className={`input-field font-mono ${
                  validationFailure?.errorField === 'monthlyIncome'
                    ? 'border-rose-500 focus:ring-rose-500'
                    : ''
                }`}
              />
              <div className="flex flex-wrap items-center gap-1.5 mt-1">
                {QUICK_INCOMES.map(amt => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() =>
                      setRawInput(prev => ({ ...prev, monthlyIncome: String(amt) }))
                    }
                    className={`px-2 py-0.5 text-xs rounded border transition-colors font-mono ${
                      Number(rawInput.monthlyIncome) === amt &&
                      rawInput.monthlyIncome.trim() !== ''
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-brand-400'
                    }`}
                  >
                    {amt.toLocaleString()}
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">{ui.monthlyIncomeHint}</p>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="scc-discount"
                className="text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                {ui.annualDiscountLabel}
              </label>
              <input
                id="scc-discount"
                type="number"
                min="0"
                max="60"
                step="1"
                value={rawInput.annualDiscountPct}
                onChange={e =>
                  setRawInput(prev => ({ ...prev, annualDiscountPct: e.target.value }))
                }
                placeholder={String(DEFAULT_ANNUAL_DISCOUNT_PCT)}
                className={`input-field font-mono ${
                  validationFailure?.errorField === 'annualDiscountPct'
                    ? 'border-rose-500 focus:ring-rose-500'
                    : ''
                }`}
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {ui.annualDiscountHint}
              </p>
            </div>
          </div>
        </div>

        {/* Quick-Add Common Subscriptions */}
        <div className="card p-5 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
              <Plus className="w-4 h-4 text-brand-500" />
              <h2>{ui.quickAddTitle}</h2>
            </div>
            <span className="text-xs text-gray-500 dark:text-gray-400">{ui.quickAddHint}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {QUICK_ADD_TEMPLATES.map(tpl => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => handleQuickAdd(tpl)}
                className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-gray-200 dark:border-gray-800 hover:border-brand-400 dark:hover:border-brand-600 hover:bg-brand-50/40 dark:hover:bg-brand-950/20 transition-colors text-left"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-6 h-6 rounded-md flex items-center justify-center bg-gray-100 dark:bg-gray-800 flex-shrink-0 ${CATEGORY_STYLES[tpl.category].badge}`}
                  >
                    {getCategoryIcon(tpl.category)}
                  </span>
                  <span className="text-xs font-medium text-gray-800 dark:text-gray-200 truncate">
                    {tpl.names[language]}
                  </span>
                </div>
                <span className="text-xs font-mono font-semibold text-brand-600 dark:text-brand-400 flex-shrink-0">
                  {tpl.price}
                  {tpl.billingMode === 'monthly' ? ui.perMonthShort : ui.perYearShort}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Subscription Rows Editor */}
        <div className="card p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100">
              <Repeat className="w-4 h-4 text-brand-500" />
              <h2>{ui.listTitle}</h2>
              <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                {ui.listCountBadge(rawInput.items.length)}
              </span>
            </div>
            <button
              type="button"
              onClick={handleAddEmptyRow}
              className="btn-secondary btn-sm inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{ui.addBtn}</span>
            </button>
          </div>

          {rawInput.items.length === 0 ? (
            <div className="p-6 rounded-xl border border-dashed border-gray-300 dark:border-gray-700 text-center flex flex-col items-center gap-3">
              <div className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                {ui.emptyStateTitle}
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 max-w-md">
                {ui.emptyStateDesc}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={handleAddEmptyRow}
                  className="btn-primary btn-sm inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{ui.emptyAddBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="btn-secondary btn-sm inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{ui.emptyLoadPresetBtn}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {rawInput.items.map(item => {
                const usesNum = Number(item.usesPerWeek)
                const monthlyUsesPreview =
                  item.usesPerWeek.trim() !== '' && Number.isFinite(usesNum) && usesNum >= 0
                    ? usesNum * WEEKS_PER_MONTH
                    : null
                const isInlineIdle = monthlyUsesPreview !== null && monthlyUsesPreview < 1
                const isItemError = validationFailure?.errorItemId === item.id

                return (
                  <div
                    key={item.id}
                    className={`p-3.5 rounded-xl border transition-colors ${
                      isItemError
                        ? 'border-rose-400 dark:border-rose-700 bg-rose-50/40 dark:bg-rose-950/20'
                        : isInlineIdle
                          ? 'border-rose-200 dark:border-rose-900/70 bg-rose-50/30 dark:bg-rose-950/15'
                          : 'border-gray-200 dark:border-gray-800 bg-gray-50/40 dark:bg-gray-900/40'
                    }`}
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
                      {/* Name */}
                      <div className="lg:col-span-3 flex flex-col gap-1">
                        <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
                          {ui.colName}
                        </label>
                        <input
                          type="text"
                          value={item.name}
                          onChange={e => updateItemField(item.id, 'name', e.target.value)}
                          placeholder={ui.namePlaceholder}
                          className={`input-field text-sm ${
                            isItemError && validationFailure?.errorField === 'name'
                              ? 'border-rose-500 focus:ring-rose-500'
                              : ''
                          }`}
                        />
                      </div>

                      {/* Category */}
                      <div className="lg:col-span-2 flex flex-col gap-1">
                        <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
                          {ui.colCategory}
                        </label>
                        <select
                          value={item.category}
                          onChange={e =>
                            updateItemField(
                              item.id,
                              'category',
                              e.target.value as SubscriptionCategory
                            )
                          }
                          className="select-field w-full text-sm"
                        >
                          {SUBSCRIPTION_CATEGORIES.map(cat => (
                            <option key={cat} value={cat}>
                              {ui.categoryLabels[cat]}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Billing Mode Toggle (Monthly / Yearly) */}
                      <div className="lg:col-span-2 flex flex-col gap-1">
                        <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                          {ui.colBillingMode}
                        </span>
                        <div className="grid grid-cols-2 rounded-lg border border-gray-200 dark:border-gray-700 p-0.5 bg-white dark:bg-gray-900">
                          <button
                            type="button"
                            onClick={() => handleToggleBillingMode(item.id, 'monthly')}
                            className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                              item.billingMode === 'monthly'
                                ? 'bg-brand-600 text-white shadow-sm'
                                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                            }`}
                          >
                            {ui.billingMonthly}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleBillingMode(item.id, 'yearly')}
                            className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                              item.billingMode === 'yearly'
                                ? 'bg-brand-600 text-white shadow-sm'
                                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                            }`}
                          >
                            {ui.billingYearly}
                          </button>
                        </div>
                      </div>

                      {/* Price */}
                      <div className="lg:col-span-2 flex flex-col gap-1">
                        <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
                          {ui.colPrice} (
                          {item.billingMode === 'monthly' ? ui.perMonthShort : ui.perYearShort})
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={item.price}
                          onChange={e => updateItemField(item.id, 'price', e.target.value)}
                          className={`input-field font-mono text-sm ${
                            isItemError && validationFailure?.errorField === 'price'
                              ? 'border-rose-500 focus:ring-rose-500'
                              : ''
                          }`}
                        />
                      </div>

                      {/* Renewal Cycle */}
                      <div className="lg:col-span-1 flex flex-col gap-1 min-w-[92px]">
                        <label className="text-xs font-medium text-gray-600 dark:text-gray-400 truncate">
                          {ui.colRenewalCycle}
                        </label>
                        <select
                          value={item.renewalCycle}
                          onChange={e =>
                            updateItemField(
                              item.id,
                              'renewalCycle',
                              e.target.value as RenewalCycle
                            )
                          }
                          className="select-field w-full text-xs px-2"
                        >
                          <option value="monthly">{ui.renewalLabels.monthly}</option>
                          <option value="quarterly">{ui.renewalLabels.quarterly}</option>
                          <option value="yearly">{ui.renewalLabels.yearly}</option>
                        </select>
                      </div>

                      {/* Usage Frequency + Delete */}
                      <div className="lg:col-span-2 flex items-end gap-2">
                        <div className="flex-1 flex flex-col gap-1">
                          <label className="text-xs font-medium text-gray-600 dark:text-gray-400 flex items-center justify-between gap-1">
                            <span className="truncate">{ui.colUsesPerWeek}</span>
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="0.1"
                            value={item.usesPerWeek}
                            onChange={e =>
                              updateItemField(item.id, 'usesPerWeek', e.target.value)
                            }
                            className={`input-field font-mono text-sm ${
                              isItemError && validationFailure?.errorField === 'usesPerWeek'
                                ? 'border-rose-500 focus:ring-rose-500'
                                : ''
                            }`}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveRow(item.id)}
                          aria-label={ui.deleteRowLabel}
                          title={ui.deleteRowLabel}
                          className="btn-icon text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 mb-0.5 flex-shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Inline monthly usage & idle status pill */}
                    {monthlyUsesPreview !== null && (
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="text-gray-500 dark:text-gray-400 font-mono">
                          {ui.approxMonthlyUses(monthlyUsesPreview.toFixed(1))}
                        </span>
                        {isInlineIdle && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300">
                            <AlertTriangle className="w-3 h-3" />
                            {ui.idleInlineBadge}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Validation Error Alert */}
        {validationFailure && (
          <div className="p-4 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30 flex items-start gap-2.5 text-sm text-rose-700 dark:text-rose-300">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{ui.errors[validationFailure.error]}</span>
          </div>
        )}

        {/* Results Dashboard */}
        {result && (
          <>
            {/* KPI Summary Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Total Monthly Cost */}
              <div className="card p-4 flex flex-col gap-1.5">
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.kpiMonthlyTotal}
                </span>
                <div className="text-2xl font-extrabold font-mono text-gray-900 dark:text-gray-100">
                  {formatMoney(result.totalMonthlyCost)}
                </div>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiMonthlySub(result.activeCount, result.idleCount)}
                </span>
              </div>

              {/* Total Annual Cost */}
              <div className="card p-4 flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {ui.kpiAnnualTotal}
                  </span>
                  <span
                    className={`text-[11px] px-2 py-0.5 rounded-full border font-semibold ${ratingBadgeClass(
                      result.incomeShareRating
                    )}`}
                  >
                    {ui.incomeRatingLabels[result.incomeShareRating]}
                  </span>
                </div>
                <div className="text-2xl font-extrabold font-mono text-brand-600 dark:text-brand-400">
                  {formatMoney(result.totalAnnualCost)}
                </div>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {result.incomeSharePct !== null
                    ? ui.kpiAnnualIncomeSub(
                        result.incomeSharePct.toFixed(1),
                        ui.incomeRatingLabels[result.incomeShareRating]
                      )
                    : ui.kpiAnnualNoIncomeSub}
                </span>
              </div>

              {/* Idle Subscriptions Alert */}
              <div
                className={`card p-4 flex flex-col gap-1.5 ${
                  result.idleCount > 0 ? 'border-rose-300 dark:border-rose-800' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {ui.kpiIdleCount}
                  </span>
                  {result.idleCount > 0 && (
                    <AlertTriangle className="w-4 h-4 text-rose-500 flex-shrink-0" />
                  )}
                </div>
                <div
                  className={`text-2xl font-extrabold font-mono ${
                    result.idleCount > 0
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {result.idleCount}
                </div>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {result.idleCount > 0
                    ? ui.kpiIdleSub(formatMoney(result.idleMonthlyCost))
                    : ui.kpiNoIdleSub}
                </span>
              </div>

              {/* Annual Savings If Idle Cut */}
              <div className="card p-4 flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {ui.kpiAnnualSavings}
                  </span>
                  <TrendingDown className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                </div>
                <div className="text-2xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400">
                  {formatMoney(result.idleAnnualSavings)}
                </div>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiAnnualSavingsSub(formatMoney(result.optimizedAnnualCost))}
                </span>
              </div>
            </div>

            {/* Category Breakdown Donut Chart */}
            <div className="card p-5 flex flex-col gap-4">
              <div className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100">
                <PieChart className="w-4 h-4 text-brand-500" />
                <h3>{ui.donutTitle}</h3>
              </div>

              {donutSegments.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400 py-6 text-center">
                  {ui.donutEmptyNote}
                </p>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  <div className="lg:col-span-4 flex items-center justify-center">
                    <div className="relative w-52 h-52">
                      <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
                        <circle
                          cx="70"
                          cy="70"
                          r="54"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="18"
                          className="text-gray-100 dark:text-gray-800"
                        />
                        {(() => {
                          const circumference = 2 * Math.PI * 54
                          let offset = 0
                          return donutSegments.map(seg => {
                            const segLen = circumference * seg.ratio
                            const dashArray = `${segLen} ${Math.max(0, circumference - segLen)}`
                            const dashOffset = -offset
                            offset += segLen
                            return (
                              <circle
                                key={seg.id}
                                cx="70"
                                cy="70"
                                r="54"
                                fill="none"
                                stroke={seg.stroke}
                                strokeWidth="18"
                                strokeDasharray={dashArray}
                                strokeDashoffset={dashOffset}
                              />
                            )
                          })
                        })()}
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
                        <span className="text-[11px] text-gray-500 dark:text-gray-400">
                          {ui.donutCenterLabel}
                        </span>
                        <span className="text-base font-extrabold font-mono text-gray-900 dark:text-gray-100 mt-0.5">
                          {formatMoney(result.totalAnnualCost)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {donutSegments.map(seg => (
                      <div
                        key={seg.id}
                        className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${seg.dot}`} />
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-gray-700 dark:text-gray-300 truncate">
                              {seg.label}
                            </div>
                            <div className="text-[11px] text-gray-400 dark:text-gray-500">
                              {ui.donutCountSub(seg.count, seg.idleCount)}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 font-mono text-xs flex-shrink-0">
                          <span className="font-semibold text-gray-900 dark:text-gray-100">
                            {formatMoney(seg.amount)}
                          </span>
                          <span className="text-gray-500 dark:text-gray-400 w-12 text-right">
                            {(seg.ratio * 100).toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Per-Subscription Cost & Usage Breakdown Table */}
            {result.items.length > 0 && (
              <div className="card p-5 flex flex-col gap-4">
                <div>
                  <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                    {ui.tableTitle}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.tableSubtitle}
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                        <th className="py-2.5 px-3 text-left font-medium">{ui.thService}</th>
                        <th className="py-2.5 px-3 text-left font-medium">{ui.thBilling}</th>
                        <th className="py-2.5 px-3 text-left font-medium">{ui.thUsage}</th>
                        <th className="py-2.5 px-3 text-right font-medium">{ui.thAnnualCost}</th>
                        <th className="py-2.5 px-3 text-right font-medium">{ui.thCostPerUse}</th>
                        <th className="py-2.5 px-3 text-right font-medium">{ui.thShare}</th>
                        <th className="py-2.5 px-3 text-right font-medium">{ui.thStatus}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                      {result.items.map(item => (
                        <tr
                          key={item.id}
                          className={
                            item.isIdle
                              ? 'bg-rose-50/50 dark:bg-rose-950/20'
                              : 'hover:bg-gray-50/60 dark:hover:bg-gray-900/40'
                          }
                        >
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-2">
                              <span
                                className={`w-2 h-2 rounded-full flex-shrink-0 ${CATEGORY_STYLES[item.category].dot}`}
                              />
                              <div>
                                <div className="font-medium text-gray-900 dark:text-gray-100">
                                  {item.name}
                                </div>
                                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                                  {ui.categoryLabels[item.category]}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-xs text-gray-600 dark:text-gray-300">
                            <div>
                              {item.billingMode === 'monthly'
                                ? ui.billingMonthly
                                : ui.billingYearly}{' '}
                              ({formatMoney(item.price)}
                              {item.billingMode === 'monthly'
                                ? ui.perMonthShort
                                : ui.perYearShort}
                              )
                            </div>
                            <div className="text-[11px] text-gray-400 dark:text-gray-500">
                              {ui.perRenewalText(
                                ui.renewalLabels[item.renewalCycle],
                                formatMoney(item.perRenewalCost)
                              )}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-xs font-mono text-gray-700 dark:text-gray-300">
                            {ui.usageSummaryText(
                              item.usesPerWeek.toFixed(2).replace(/\.?0+$/, ''),
                              item.usesPerMonth.toFixed(1)
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono">
                            <div className="font-semibold text-gray-900 dark:text-gray-100">
                              {formatMoney(item.annualCost)}
                            </div>
                            <div className="text-[11px] text-gray-500 dark:text-gray-400">
                              {formatMoney(item.monthlyCost)}
                              {ui.perMonthShort}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-xs">
                            {item.isZeroCost ? (
                              <span className="text-emerald-600 dark:text-emerald-400">
                                {ui.costPerUseFree}
                              </span>
                            ) : item.costPerUse === null ? (
                              <span className="text-rose-600 dark:text-rose-400 font-semibold">
                                {ui.costPerUseUnused}
                              </span>
                            ) : (
                              <span className="text-gray-800 dark:text-gray-200">
                                {formatMoney(item.costPerUse)}
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-xs text-gray-600 dark:text-gray-300">
                            {item.shareOfAnnualPct.toFixed(1)}%
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            {item.isIdle ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300">
                                <AlertTriangle className="w-3 h-3" />
                                {ui.statusIdle}
                              </span>
                            ) : item.isZeroCost ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                                {ui.statusFree}
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                                {ui.statusActive}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Conclusions, Savings Comparison & 077 Budget Linkage */}
            <div className="card p-5 flex flex-col gap-4">
              <div className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <h3>{ui.adviceTitle}</h3>
              </div>

              {/* 1. Income share reference */}
              <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-900/40 flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {ui.incomeGuideTitle}
                  </span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full border font-semibold ${ratingBadgeClass(
                      result.incomeShareRating
                    )}`}
                  >
                    {ui.incomeRatingLabels[result.incomeShareRating]}
                  </span>
                </div>
                <p className="text-xs text-gray-700 dark:text-gray-300">
                  {result.incomeSharePct !== null
                    ? ui.incomeGuideWithValue(
                        result.incomeSharePct.toFixed(1),
                        ui.incomeRatingLabels[result.incomeShareRating],
                        formatMoney(result.totalMonthlyCost),
                        formatMoney(result.monthlyIncome)
                      )
                    : ui.incomeGuideNoValue}
                </p>
                <ul className="list-disc pl-5 flex flex-col gap-1 text-xs text-gray-500 dark:text-gray-400">
                  {ui.incomeGuideRanges.map((range, i) => (
                    <li key={i}>{range}</li>
                  ))}
                </ul>
              </div>

              {/* 2. Idle cancellation priority list */}
              {result.idleCancelPriority.length > 0 ? (
                <div className="p-4 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50/40 dark:bg-rose-950/20 flex flex-col gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-rose-700 dark:text-rose-300">
                    <AlertTriangle className="w-4 h-4" />
                    <span>{ui.idlePriorityTitle(result.idleCancelPriority.length)}</span>
                  </div>
                  <ul className="list-disc pl-5 flex flex-col gap-1 text-xs text-rose-700 dark:text-rose-300">
                    {result.idleCancelPriority.map(item => (
                      <li key={item.id}>
                        {ui.idlePriorityItem(
                          item.priorityRank ?? 1,
                          item.name,
                          formatMoney(item.annualCost),
                          item.usesPerMonth.toFixed(2)
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/20 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  <span>{ui.noIdleAdvice}</span>
                </div>
              )}

              {/* 3. Annual vs Monthly billing comparison */}
              <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-900/40 flex flex-col gap-2 text-xs text-gray-700 dark:text-gray-300">
                <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {ui.annualVsMonthlyTitle}
                </div>
                <p>
                  {ui.annualVsMonthlyStats(
                    result.annualVsMonthly.monthlyBilledCount,
                    formatMoney(result.annualVsMonthly.monthlyBilledAnnualTotal),
                    result.annualVsMonthly.yearlyBilledCount,
                    formatMoney(result.annualVsMonthly.yearlyBilledAnnualTotal)
                  )}
                </p>
                <p className="font-medium text-brand-700 dark:text-brand-300">
                  {result.annualVsMonthly.estimatedAnnualBillingSavings > 0
                    ? ui.annualSwitchTip(
                        result.annualVsMonthly.annualDiscountPct.toFixed(0),
                        formatMoney(result.annualVsMonthly.activeMonthlyBilledAnnualTotal),
                        formatMoney(result.annualVsMonthly.estimatedAnnualBillingSavings)
                      )
                    : ui.annualSwitchNone}
                </p>
                {result.annualVsMonthly.idleYearlyBilledAnnualCost > 0 && (
                  <p className="text-rose-600 dark:text-rose-400 font-medium">
                    {ui.idleAnnualWarning(
                      formatMoney(result.annualVsMonthly.idleYearlyBilledAnnualCost)
                    )}
                  </p>
                )}
              </div>

              {/* 4. 077 Monthly Budget Planner linkage */}
              <div className="p-4 rounded-xl border border-brand-200 dark:border-brand-900 bg-brand-50/40 dark:bg-brand-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-col gap-1 text-xs text-gray-700 dark:text-gray-300">
                  <div className="text-sm font-semibold text-brand-700 dark:text-brand-300">
                    {ui.budgetLinkTitle}
                  </div>
                  <p>
                    {result.budgetLinkage.shareOfWantsPct !== null &&
                    result.budgetLinkage.shareOfEntertainmentPct !== null
                      ? ui.budgetLinkDescWithIncome(
                          formatMoney(result.totalMonthlyCost),
                          formatMoney(result.budgetLinkage.wantsSuggested503020),
                          result.budgetLinkage.shareOfWantsPct.toFixed(1),
                          formatMoney(result.budgetLinkage.entertainmentSuggested503020),
                          result.budgetLinkage.shareOfEntertainmentPct.toFixed(1)
                        )
                      : ui.budgetLinkDescNoIncome(formatMoney(result.totalMonthlyCost))}
                  </p>
                  {result.idleAnnualSavings > 0 && (
                    <p className="text-emerald-700 dark:text-emerald-300 font-medium">
                      {ui.budgetLinkSavingsNote(
                        formatMoney(result.budgetLinkage.monthlySavingsIfIdleCut),
                        formatMoney(result.budgetLinkage.annualSavingsIfIdleCut)
                      )}
                    </p>
                  )}
                </div>
                <Link
                  to="/misc/monthly-budget-planner"
                  className="btn-primary btn-sm inline-flex items-center gap-1.5 flex-shrink-0 whitespace-nowrap"
                >
                  <span>{ui.budgetLinkBtn}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {/* Local Storage Privacy & Disclaimer */}
              <div className="pt-2 border-t border-gray-100 dark:border-gray-800 flex items-start gap-2 text-xs text-gray-500 dark:text-gray-400">
                <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">{ui.disclaimerTitle}：</span>
                  <span>{ui.disclaimerText}</span>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </ToolPage>
  )
}
