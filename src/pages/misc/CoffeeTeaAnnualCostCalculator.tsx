import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  HIGH_ANNUAL_SPEND_THRESHOLD,
  MAX_CUPS_PER_DAY,
  MAX_DAYS_PER_WEEK,
  MAX_HOMEMADE_COST_PART,
  MAX_MEMBERSHIP_MONTHLY_FEE,
  MAX_MONTHLY_INCOME,
  MAX_PRICE_PER_CUP,
  WEEKS_PER_YEAR,
  calculateCoffeeTeaAnnualCost,
  type AdviceTier,
  type CoffeeTeaAnnualCostInput,
  type CoffeeTeaAnnualCostResult,
  type CoffeeTeaErrorCode,
  type HealthAlertLevel,
  type IncomeRatingTier,
  type PlanId,
  type ReductionStepId,
} from '../../lib/coffeeTeaAnnualCostCalculator'
import {
  AlertCircle,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Coffee,
  Coins,
  CupSoda,
  HeartPulse,
  Info,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Ticket,
  Trash2,
  TrendingDown,
  Wallet,
} from 'lucide-react'

interface ScenarioPreset {
  id: string
  input: CoffeeTeaAnnualCostInput
  label: Record<Language, string>
}

const DEFAULT_INPUT: CoffeeTeaAnnualCostInput = {
  purchaseDaysPerWeek: '5',
  coffeeCupsPerDay: '1',
  coffeePricePerCup: '22',
  teaCupsPerDay: '0.4',
  teaPricePerCup: '18',
  homemadeBeanTeaCost: '2.0',
  homemadeMilkCost: '2.0',
  homemadeSupplyCost: '0.5',
  membershipMonthlyFee: '19',
  membershipDiscountedPrice: '12.9',
  monthlyIncome: '10000',
}

const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'workday-mix',
    input: DEFAULT_INPUT,
    label: {
      'zh-CN': '通勤混合 (咖啡5天+奶茶2杯/周)',
      'en-US': 'Workday Mix (Coffee + Tea)',
      'ja-JP': '通勤ミックス (コーヒー+ミルクティー)',
    },
  },
  {
    id: 'daily-coffee',
    input: {
      purchaseDaysPerWeek: '7',
      coffeeCupsPerDay: '1',
      coffeePricePerCup: '25',
      teaCupsPerDay: '0',
      teaPricePerCup: '18',
      homemadeBeanTeaCost: '2.0',
      homemadeMilkCost: '2.0',
      homemadeSupplyCost: '0.5',
      membershipMonthlyFee: '19',
      membershipDiscountedPrice: '13.5',
      monthlyIncome: '12000',
    },
    label: {
      'zh-CN': '每天 1 杯精品咖啡',
      'en-US': 'Daily 1 Coffee (7 days/wk)',
      'ja-JP': '毎日コーヒー1杯',
    },
  },
  {
    id: 'milk-tea-lover',
    input: {
      purchaseDaysPerWeek: '4',
      coffeeCupsPerDay: '0',
      coffeePricePerCup: '20',
      teaCupsPerDay: '1',
      teaPricePerCup: '19',
      homemadeBeanTeaCost: '1.8',
      homemadeMilkCost: '2.5',
      homemadeSupplyCost: '1.0',
      membershipMonthlyFee: '15',
      membershipDiscountedPrice: '13',
      monthlyIncome: '8000',
    },
    label: {
      'zh-CN': '高频奶茶党 (4天/周)',
      'en-US': 'Milk Tea Fan (4 days/wk)',
      'ja-JP': 'ミルクティー派 (週4日)',
    },
  },
  {
    id: 'voucher-winner',
    input: {
      purchaseDaysPerWeek: '6',
      coffeeCupsPerDay: '2',
      coffeePricePerCup: '28',
      teaCupsPerDay: '0',
      teaPricePerCup: '18',
      homemadeBeanTeaCost: '6.5',
      homemadeMilkCost: '4.5',
      homemadeSupplyCost: '2.0',
      membershipMonthlyFee: '19',
      membershipDiscountedPrice: '9.9',
      monthlyIncome: '15000',
    },
    label: {
      'zh-CN': '券包真香党 (9.9折后价)',
      'en-US': 'Voucher Pass Saver',
      'ja-JP': 'クーポン・サブスク活用',
    },
  },
  {
    id: 'zero-days',
    input: {
      purchaseDaysPerWeek: '0',
      coffeeCupsPerDay: '1',
      coffeePricePerCup: '20',
      teaCupsPerDay: '0',
      teaPricePerCup: '18',
      homemadeBeanTeaCost: '2.0',
      homemadeMilkCost: '2.0',
      homemadeSupplyCost: '0.5',
      membershipMonthlyFee: '0',
      membershipDiscountedPrice: '12',
      monthlyIncome: '10000',
    },
    label: {
      'zh-CN': '零外购戒饮期 (0天)',
      'en-US': 'Zero Purchases (0 days)',
      'ja-JP': '購入ゼロ (週0日)',
    },
  },
]

const DAYS_CHIPS = ['0', '3', '5', '7']
const COFFEE_PRICE_CHIPS = ['9.9', '15', '22', '32']
const TEA_PRICE_CHIPS = ['12', '16', '18', '24']

interface UiStrings {
  presetsTitle: string
  resetBtn: string
  clearBtn: string
  copyReport: string
  habitSectionTitle: string
  costSectionTitle: string
  daysPerWeekLabel: string
  coffeeCupsLabel: string
  coffeePriceLabel: string
  teaCupsLabel: string
  teaPriceLabel: string
  cupsHint: string
  weeklySummaryLine: (coffee: string, tea: string, total: string, annual: string) => string
  homemadeSubtitle: string
  homemadeBeanTeaLabel: string
  homemadeMilkLabel: string
  homemadeSupplyLabel: string
  homemadeTotalBadge: (perCup: string) => string
  voucherSubtitle: string
  membershipFeeLabel: string
  membershipPriceLabel: string
  monthlyIncomeLabel: string
  monthlyIncomeHint: string
  kpiAnnualTitle: string
  kpiAnnualSub: (weekly: string, cups: string) => string
  kpiMonthlyTitle: string
  kpiMonthlySub: (avgPrice: string) => string
  kpiHomemadeTitle: string
  kpiHomemadeSub: (annualCost: string, pct: string) => string
  kpiVoucherTitle: string
  kpiVoucherSub: (annualCost: string, pct: string) => string
  unitPerYear: string
  unitPerMonth: string
  unitPerCup: string
  unitCups: string
  mixBreakdownLabel: (coffeePct: string, teaPct: string, coffeeCost: string, teaCost: string) => string
  chartTitle: string
  chartSubtitle: string
  planNames: Record<PlanId, string>
  recommendedBadge: string
  breakevenNote: (cups: number) => string
  comparisonTitle: string
  comparisonSubtitle: string
  thPlan: string
  thAnnualCost: string
  thMonthlyCost: string
  thAvgCupPrice: string
  thAnnualSavings: string
  thSavingsPct: string
  ladderTitle: string
  ladderSubtitle: string
  thAction: string
  thCupsSaved: string
  thNewAnnual: string
  thSaveYear: string
  thSaveMonth: string
  ladderSteps: Record<ReductionStepId, string>
  incomeTitle: string
  incomeRatioDisplay: (pct: string) => string
  incomeNoData: string
  incomeBadges: Record<IncomeRatingTier, string>
  incomeMessages: Record<IncomeRatingTier, (pct: string, annual: string) => string>
  healthTitle: string
  healthBadges: Record<HealthAlertLevel, string>
  healthStats: (caffeineMg: number, sugarG: number) => string
  healthMessages: Record<HealthAlertLevel, string>
  adviceTitle: string
  adviceHeadlines: Record<AdviceTier, string>
  adviceDescriptions: Record<
    AdviceTier,
    (annual: string, homeSave: string, voucherSave: string) => string
  >
  commuteTip: (deliveryAnnual: string, days: string) => string
  disclaimer: string
  errors: Record<CoffeeTeaErrorCode, string>
  report: {
    title: string
    habit: string
    plans: string
    ladder: string
    income: string
    disclaimer: string
  }
}

const UI_TEXT: Record<Language, UiStrings> = {
  'zh-CN': {
    presetsTitle: '快捷场景',
    resetBtn: '重置',
    clearBtn: '清空',
    copyReport: '复制测算报告',
    habitSectionTitle: '饮品购买习惯（每年按 52 周计）',
    costSectionTitle: '自制成本、会员券包与月收入',
    daysPerWeekLabel: '每周购买天数（0–7 天）',
    coffeeCupsLabel: '咖啡每天杯数',
    coffeePriceLabel: '咖啡单杯均价',
    teaCupsLabel: '奶茶/茶饮每天杯数',
    teaPriceLabel: '奶茶单杯均价',
    cupsHint: '支持小数（如每周喝 2 杯 ÷ 5 天 = 0.4 杯/天）',
    weeklySummaryLine: (coffee, tea, total, annual) =>
      `当前合计：每周咖啡 ${coffee} 杯 + 奶茶 ${tea} 杯 = 每周 ${total} 杯（全年 ${annual} 杯）`,
    homemadeSubtitle: '自制单杯成本拆分（豆子/茶叶 + 牛奶 + 耗材）',
    homemadeBeanTeaLabel: '豆子 / 茶叶',
    homemadeMilkLabel: '牛奶 / 基底',
    homemadeSupplyLabel: '耗材 / 糖浆等',
    homemadeTotalBadge: perCup => `自制单杯合计：${perCup}/杯`,
    voucherSubtitle: '外带 + 会员/券包方案',
    membershipFeeLabel: '会员/券包月费',
    membershipPriceLabel: '券包折后单杯价',
    monthlyIncomeLabel: '税后月收入（可选，填 0 不评定占比）',
    monthlyIncomeHint: '用于计算饮品支出占年收入比例与消费评级',
    kpiAnnualTitle: '当前习惯年总支出',
    kpiAnnualSub: (weekly, cups) => `每周约 ${weekly} · 全年 ${cups} 杯`,
    kpiMonthlyTitle: '月均支出与单杯均价',
    kpiMonthlySub: avgPrice => `综合单杯均价 ${avgPrice}`,
    kpiHomemadeTitle: '自制方案年省金额',
    kpiHomemadeSub: (annualCost, pct) => `自制年成本 ${annualCost} · 省 ${pct}%`,
    kpiVoucherTitle: '外带+券包年省金额',
    kpiVoucherSub: (annualCost, pct) => `券包年成本 ${annualCost} · 省 ${pct}%`,
    unitPerYear: '/年',
    unitPerMonth: '/月',
    unitPerCup: '/杯',
    unitCups: '杯',
    mixBreakdownLabel: (coffeePct, teaPct, coffeeCost, teaCost) =>
      `消费构成：咖啡占 ${coffeePct}%（${coffeeCost}/年）· 奶茶占 ${teaPct}%（${teaCost}/年）`,
    chartTitle: '三种方案年度成本对比',
    chartSubtitle: '直观对比当前外带原价、外带+券包与自制方案的年总支出',
    planNames: {
      current: '当前外带原价习惯',
      voucher: '外带 + 会员/券包方案',
      homemade: '全部改用自制方案',
    },
    recommendedBadge: '最省钱推荐',
    breakevenNote: cups => `券包回本门槛：每月至少购买 ${cups} 杯即可回本会员月费`,
    comparisonTitle: '三种方案详细对比表',
    comparisonSubtitle: '按每年 52 周、12 个月折算各方案的年成本、月均与节省额度',
    thPlan: '方案名称',
    thAnnualCost: '年总成本',
    thMonthlyCost: '月均支出',
    thAvgCupPrice: '单杯均价',
    thAnnualSavings: '较当前年省',
    thSavingsPct: '节省比例',
    ladderTitle: '减少购买频率的省钱阶梯',
    ladderSubtitle: '看看每周少喝 1 杯、少买 1 天或切换方案能省下多少钱',
    thAction: '调整方式',
    thCupsSaved: '年少喝杯数',
    thNewAnnual: '调整后年支出',
    thSaveYear: '每年省下',
    thSaveMonth: '每月省下',
    ladderSteps: {
      less_one_cup_week: '每周少买 1 杯（按均价）',
      less_one_day_week: '每周少买 1 天',
      less_two_days_week: '每周少买 2 天',
      less_one_cup_day: '每个购买日少喝 1 杯',
      switch_to_voucher: '改用外带 + 会员/券包',
      switch_to_homemade: '全面改用自制方案',
    },
    incomeTitle: '支出占月收入比例参考评级',
    incomeRatioDisplay: pct => `饮品支出占收入 ${pct}%`,
    incomeNoData: '未填写月收入（0 元），暂不评定收入占比',
    incomeBadges: {
      no_income: '未评定',
      zero: '零外购消费',
      low: '轻量消费（< 2%）',
      moderate: '适度习惯（2%–5%）',
      elevated: '占比偏高（5%–10%）',
      high: '高占比预警（≥ 10%）',
    },
    incomeMessages: {
      no_income: () => '如需评估消费占收入比重，可填写税后月收入，系统将自动给出预算占比评级。',
      zero: () => '当前饮品外购支出为 0，占收入 0%，财务零负担。',
      low: (pct, annual) =>
        `全年饮品支出 ${annual} 仅占年收入的 ${pct}%，处于非常轻松可控的悦己消费区间。`,
      moderate: (pct, annual) =>
        `全年饮品支出 ${annual} 占年收入 ${pct}%，属于常见上班族水平；若改为部分自制可再多攒一笔旅行基金。`,
      elevated: (pct, annual) =>
        `全年饮品支出 ${annual} 已占年收入 ${pct}%，隐性“拿铁因子”较为明显，建议用自制或券包压缩一半开支。`,
      high: (pct, annual) =>
        `警示：饮品支出 ${annual} 高达年收入的 ${pct}%！长期高频外购显著挤压储蓄空间，强烈建议缩减频次并主推自制。`,
    },
    healthTitle: '咖啡因与糖分健康提醒',
    healthBadges: {
      none: '无外购摄入',
      low: '摄入较温和',
      moderate: '注意控糖与咖啡因',
      high: '高频糖分/咖啡因预警',
    },
    healthStats: (caffeineMg, sugarG) =>
      `参考日均估算：咖啡因约 ${caffeineMg} mg/天（成人建议 ≤400mg），奶茶添加糖约 ${sugarG} g/天（建议 ≤25g）`,
    healthMessages: {
      none: '当前外购频率为 0，糖分与咖啡因摄入完全自主可控。',
      low: '当前饮用频率适中，建议咖啡优选无糖美式/拿铁，奶茶尽量选少糖或无糖加轻乳。',
      moderate: '每周咖啡或奶茶杯数偏多，注意避免下午 3 点后摄入咖啡因影响睡眠，奶茶建议改三分糖去奶盖。',
      high: '高糖或高咖啡因提醒：日均估算摄入接近或超过参考上限！建议把部分奶茶替换为无糖茶饮或黑咖啡，降低血糖波动与睡眠负担。',
    },
    adviceTitle: '省钱结论与行动建议',
    adviceHeadlines: {
      zero_habit: '当前无外购饮品支出，保持理性消费习惯',
      over_threshold_homemade: `年支出已超 ${HIGH_ANNUAL_SPEND_THRESHOLD} 元阈值：强烈建议主推自制方案`,
      over_threshold_voucher: `年支出已超 ${HIGH_ANNUAL_SPEND_THRESHOLD} 元阈值：建议优先开通券包/会员`,
      moderate_optimize: '支出处于中等区间，推荐「工作日自制 + 周末社交外带」混搭',
      low_spend: '当前饮品支出较低，适量保留快乐即可，顺路买更省钱',
    },
    adviceDescriptions: {
      zero_habit: () =>
        '您当前每周购买天数为 0 或杯数为 0，年度饮品外购支出为 0。如有饮用需求，自制依然是性价比最高的选择。',
      over_threshold_homemade: (annual, homeSave, voucherSave) =>
        `当前年支出达 ${annual}，已高于 ${HIGH_ANNUAL_SPEND_THRESHOLD} 元阈值。改用自制每年可立省 ${homeSave}（外带+券包可省 ${voucherSave}），即使只把工作日一半换成挂耳/冷萃/茶包自制也能省下一大笔。`,
      over_threshold_voucher: (annual, homeSave, voucherSave) =>
        `当前年支出达 ${annual}，已高于 ${HIGH_ANNUAL_SPEND_THRESHOLD} 元阈值。当前券包折后单价极具优势，开通券包每年可省 ${voucherSave}（自制可省 ${homeSave}），非常适合高频通勤党。`,
      moderate_optimize: (annual, homeSave, voucherSave) =>
        `当前年支出为 ${annual}。若改用自制每年可省 ${homeSave}，用券包每年可省 ${voucherSave}。建议办公室常备挂耳咖啡或茶叶，把外带留给朋友聚会。`,
      low_spend: (annual, homeSave) =>
        `当前年支出仅 ${annual}，整体负担较轻；若全改自制可再省 ${homeSave}，按个人偏好灵活安排即可。`,
    },
    commuteTip: (deliveryAnnual, days) =>
      `通勤顺路买提示：如果专程点外卖（按每单配送+打包费约 4 元、每周 ${days} 天估算），一年会多花约 ${deliveryAnnual} 配送费！尽量通勤顺路到店自提或小程序提前下单自取，立省这部分隐性运费。`,
    disclaimer: '注：以上计算按一年 52 周折算，咖啡因、糖分与配送费参考值仅为估算，结果仅供参考，不构成医疗或财务建议。',
    errors: {
      empty_days_per_week: '请输入每周购买天数（可填 0）。',
      invalid_days_per_week: '每周购买天数格式无效，请输入非负数字。',
      negative_days_per_week: '每周购买天数不能为负数。',
      days_per_week_out_of_range: `每周购买天数不能超过 ${MAX_DAYS_PER_WEEK} 天。`,
      empty_coffee_cups: '请输入咖啡每天杯数（可填 0）。',
      invalid_coffee_cups: '咖啡每天杯数格式无效，请输入非负数字。',
      negative_coffee_cups: '咖啡每天杯数不能为负数。',
      coffee_cups_out_of_range: `咖啡每天杯数不能超过 ${MAX_CUPS_PER_DAY} 杯。`,
      empty_coffee_price: '请输入咖啡单杯均价。',
      invalid_coffee_price: '咖啡单杯均价格式无效，请输入非负数字。',
      negative_coffee_price: '咖啡单杯均价不能为负数。',
      coffee_price_out_of_range: `咖啡单杯均价不能超过 ${MAX_PRICE_PER_CUP}。`,
      empty_tea_cups: '请输入奶茶每天杯数（可填 0）。',
      invalid_tea_cups: '奶茶每天杯数格式无效，请输入非负数字。',
      negative_tea_cups: '奶茶每天杯数不能为负数。',
      tea_cups_out_of_range: `奶茶每天杯数不能超过 ${MAX_CUPS_PER_DAY} 杯。`,
      empty_tea_price: '请输入奶茶单杯均价。',
      invalid_tea_price: '奶茶单杯均价格式无效，请输入非负数字。',
      negative_tea_price: '奶茶单杯均价不能为负数。',
      tea_price_out_of_range: `奶茶单杯均价不能超过 ${MAX_PRICE_PER_CUP}。`,
      empty_homemade_base: '请输入自制豆子/茶叶单杯成本（可填 0）。',
      invalid_homemade_base: '豆子/茶叶成本格式无效，请输入非负数字。',
      negative_homemade_base: '豆子/茶叶成本不能为负数。',
      homemade_base_out_of_range: `豆子/茶叶成本不能超过 ${MAX_HOMEMADE_COST_PART}。`,
      empty_homemade_milk: '请输入自制牛奶/基底单杯成本（可填 0）。',
      invalid_homemade_milk: '牛奶/基底成本格式无效，请输入非负数字。',
      negative_homemade_milk: '牛奶/基底成本不能为负数。',
      homemade_milk_out_of_range: `牛奶/基底成本不能超过 ${MAX_HOMEMADE_COST_PART}。`,
      empty_homemade_supply: '请输入自制耗材单杯成本（可填 0）。',
      invalid_homemade_supply: '耗材成本格式无效，请输入非负数字。',
      negative_homemade_supply: '耗材成本不能为负数。',
      homemade_supply_out_of_range: `耗材成本不能超过 ${MAX_HOMEMADE_COST_PART}。`,
      empty_membership_fee: '请输入会员/券包月费（可填 0）。',
      invalid_membership_fee: '会员/券包月费格式无效，请输入非负数字。',
      negative_membership_fee: '会员/券包月费不能为负数。',
      membership_fee_out_of_range: `会员/券包月费不能超过 ${MAX_MEMBERSHIP_MONTHLY_FEE}。`,
      empty_membership_price: '请输入券包折后单杯价。',
      invalid_membership_price: '券包折后单杯价格式无效，请输入非负数字。',
      negative_membership_price: '券包折后单杯价不能为负数。',
      membership_price_out_of_range: `券包折后单杯价不能超过 ${MAX_PRICE_PER_CUP}。`,
      empty_monthly_income: '请输入税后月收入（可填 0）。',
      invalid_monthly_income: '月收入格式无效，请输入非负数字。',
      negative_monthly_income: '月收入不能为负数。',
      monthly_income_out_of_range: `月收入不能超过 ${MAX_MONTHLY_INCOME}。`,
    },
    report: {
      title: '咖啡/奶茶年度支出测算报告',
      habit: '当前购买习惯',
      plans: '三种方案年度对比',
      ladder: '减少频次省钱阶梯',
      income: '收入占比评级',
      disclaimer: '结果仅供参考。',
    },
  },
  'en-US': {
    presetsTitle: 'Quick Scenarios',
    resetBtn: 'Reset',
    clearBtn: 'Clear',
    copyReport: 'Copy Report',
    habitSectionTitle: 'Purchase Habit (52 weeks/year)',
    costSectionTitle: 'Homemade Cost, Voucher Pass & Income',
    daysPerWeekLabel: 'Purchase Days / Week (0–7)',
    coffeeCupsLabel: 'Coffee Cups / Purchase Day',
    coffeePriceLabel: 'Coffee Avg. Price / Cup',
    teaCupsLabel: 'Milk Tea Cups / Purchase Day',
    teaPriceLabel: 'Milk Tea Avg. Price / Cup',
    cupsHint: 'Decimals supported (e.g. 2 cups/wk ÷ 5 days = 0.4)',
    weeklySummaryLine: (coffee, tea, total, annual) =>
      `Weekly total: ${coffee} coffee + ${tea} milk tea = ${total} cups/wk (${annual} cups/yr)`,
    homemadeSubtitle: 'Homemade Cost per Cup (Beans/Tea + Milk + Supplies)',
    homemadeBeanTeaLabel: 'Beans / Tea Leaves',
    homemadeMilkLabel: 'Milk / Base',
    homemadeSupplyLabel: 'Cups / Filters / Syrup',
    homemadeTotalBadge: perCup => `Homemade Total: ${perCup}/cup`,
    voucherSubtitle: 'Takeout + Membership / Voucher Pass',
    membershipFeeLabel: 'Monthly Pass Fee',
    membershipPriceLabel: 'Discounted Price / Cup',
    monthlyIncomeLabel: 'Monthly Take-Home Income (0 to skip)',
    monthlyIncomeHint: 'Used to rate annual drink spending as a % of income',
    kpiAnnualTitle: 'Current Annual Spend',
    kpiAnnualSub: (weekly, cups) => `${weekly}/wk · ${cups} cups/yr`,
    kpiMonthlyTitle: 'Monthly Avg & Unit Price',
    kpiMonthlySub: avgPrice => `Weighted avg ${avgPrice}`,
    kpiHomemadeTitle: 'Homemade Annual Savings',
    kpiHomemadeSub: (annualCost, pct) => `Cost ${annualCost}/yr · Save ${pct}%`,
    kpiVoucherTitle: 'Voucher Pass Annual Savings',
    kpiVoucherSub: (annualCost, pct) => `Cost ${annualCost}/yr · Save ${pct}%`,
    unitPerYear: '/yr',
    unitPerMonth: '/mo',
    unitPerCup: '/cup',
    unitCups: 'cups',
    mixBreakdownLabel: (coffeePct, teaPct, coffeeCost, teaCost) =>
      `Mix: Coffee ${coffeePct}% (${coffeeCost}/yr) · Milk Tea ${teaPct}% (${teaCost}/yr)`,
    chartTitle: 'Annual Cost Comparison (3 Plans)',
    chartSubtitle: 'Compare full-price takeout, voucher pass, and homemade costs over 52 weeks',
    planNames: {
      current: 'Current Takeout Habit',
      voucher: 'Takeout + Voucher Pass',
      homemade: '100% Homemade',
    },
    recommendedBadge: 'Best Value',
    breakevenNote: cups => `Pass breakeven: at least ${cups} cups/month covers the monthly fee`,
    comparisonTitle: '3-Plan Detailed Comparison',
    comparisonSubtitle: 'Annual cost, monthly average, unit cup price, and annual savings',
    thPlan: 'Plan',
    thAnnualCost: 'Annual Cost',
    thMonthlyCost: 'Monthly Avg',
    thAvgCupPrice: 'Avg / Cup',
    thAnnualSavings: 'Annual Savings',
    thSavingsPct: 'Savings %',
    ladderTitle: 'Frequency Reduction Savings Ladder',
    ladderSubtitle: 'See how much you save by cutting 1 cup/week, 1 day/week, or switching plans',
    thAction: 'Action',
    thCupsSaved: 'Cups Cut / Yr',
    thNewAnnual: 'New Annual Spend',
    thSaveYear: 'Save / Year',
    thSaveMonth: 'Save / Month',
    ladderSteps: {
      less_one_cup_week: '1 fewer cup per week (at avg price)',
      less_one_day_week: '1 fewer purchase day per week',
      less_two_days_week: '2 fewer purchase days per week',
      less_one_cup_day: '1 fewer cup per purchase day',
      switch_to_voucher: 'Switch to Takeout + Voucher Pass',
      switch_to_homemade: 'Switch to 100% Homemade',
    },
    incomeTitle: 'Spending-to-Income Ratio Rating',
    incomeRatioDisplay: pct => `${pct}% of annual income`,
    incomeNoData: 'Monthly income is 0 — income ratio rating skipped',
    incomeBadges: {
      no_income: 'Not Rated',
      zero: 'Zero Spend',
      low: 'Light (< 2%)',
      moderate: 'Moderate (2%–5%)',
      elevated: 'Elevated (5%–10%)',
      high: 'High Alert (≥ 10%)',
    },
    incomeMessages: {
      no_income: () => 'Enter your monthly net income to see what share of your income goes to drinks.',
      zero: () => 'Your annual drink purchase spend is 0 (0% of income).',
      low: (pct, annual) =>
        `Your ${annual}/yr spend is only ${pct}% of annual income — well within a comfortable budget.`,
      moderate: (pct, annual) =>
        `Your ${annual}/yr spend is ${pct}% of annual income. Mixing in homemade drinks could fund extra savings.`,
      elevated: (pct, annual) =>
        `Your ${annual}/yr spend takes ${pct}% of income — a noticeable "latte factor". Consider homemade or vouchers.`,
      high: (pct, annual) =>
        `Alert: ${annual}/yr represents ${pct}% of your income! Trimming frequency or making drinks at home will significantly boost savings.`,
    },
    healthTitle: 'Caffeine & Sugar Health Reminder',
    healthBadges: {
      none: 'No Store Intake',
      low: 'Moderate Intake',
      moderate: 'Watch Sugar & Caffeine',
      high: 'High Sugar / Caffeine Alert',
    },
    healthStats: (caffeineMg, sugarG) =>
      `Ref daily avg: ~${caffeineMg} mg caffeine/day (adult limit ≤400mg), ~${sugarG} g added sugar/day (limit ≤25g)`,
    healthMessages: {
      none: 'Zero store-bought drinks means full control over sugar and caffeine.',
      low: 'Intake is moderate. Prefer unsweetened coffee and low-sugar tea without heavy toppings.',
      moderate: 'Weekly cup count is rising. Avoid late-afternoon caffeine and opt for 30% or zero sugar in milk tea.',
      high: 'High intake warning: daily sugar or caffeine estimate is near or above common guidelines. Swap sugary milk tea for unsweetened tea or black coffee.',
    },
    adviceTitle: 'Summary & Actionable Tips',
    adviceHeadlines: {
      zero_habit: 'Zero drink spending — keep up the disciplined budget',
      over_threshold_homemade: `Annual spend exceeds ${HIGH_ANNUAL_SPEND_THRESHOLD}: Homemade is your biggest saver`,
      over_threshold_voucher: `Annual spend exceeds ${HIGH_ANNUAL_SPEND_THRESHOLD}: Voucher pass saves the most`,
      moderate_optimize: 'Moderate spend — try weekday homemade + weekend cafe treats',
      low_spend: 'Low annual spend — enjoy in moderation and pick up on your commute',
    },
    adviceDescriptions: {
      zero_habit: () =>
        'With 0 purchase days or 0 cups, your annual store-bought drink spend is 0.',
      over_threshold_homemade: (annual, homeSave, voucherSave) =>
        `Your annual spend of ${annual} exceeds ${HIGH_ANNUAL_SPEND_THRESHOLD}. Going homemade saves ${homeSave}/yr (vs. ${voucherSave}/yr with a voucher pass). Even replacing half your weekday orders helps dramatically.`,
      over_threshold_voucher: (annual, homeSave, voucherSave) =>
        `Your annual spend of ${annual} exceeds ${HIGH_ANNUAL_SPEND_THRESHOLD}. With your discounted pass price, the voucher plan saves ${voucherSave}/yr (vs. ${homeSave}/yr homemade).`,
      moderate_optimize: (annual, homeSave, voucherSave) =>
        `At ${annual}/yr, switching to homemade saves ${homeSave}/yr and vouchers save ${voucherSave}/yr. Keep drip bags or loose tea at work and save cafe trips for social outings.`,
      low_spend: (annual, homeSave) =>
        `Your spend is only ${annual}/yr. Going homemade would still save ${homeSave}/yr if desired.`,
    },
    commuteTip: (deliveryAnnual, days) =>
      `Commute pickup tip: Ordering dedicated delivery (e.g., ~4 per order × ${days} days/wk) adds roughly ${deliveryAnnual}/yr in delivery & packaging fees! Picking up along your commute avoids these hidden surcharges.`,
    disclaimer: 'Note: Calculations assume 52 weeks/year. Caffeine, sugar, and delivery estimates are for reference only.',
    errors: {
      empty_days_per_week: 'Please enter purchase days per week (0 is allowed).',
      invalid_days_per_week: 'Invalid purchase days per week.',
      negative_days_per_week: 'Purchase days per week cannot be negative.',
      days_per_week_out_of_range: `Purchase days per week cannot exceed ${MAX_DAYS_PER_WEEK}.`,
      empty_coffee_cups: 'Please enter coffee cups per day (0 is allowed).',
      invalid_coffee_cups: 'Invalid coffee cups per day.',
      negative_coffee_cups: 'Coffee cups per day cannot be negative.',
      coffee_cups_out_of_range: `Coffee cups per day cannot exceed ${MAX_CUPS_PER_DAY}.`,
      empty_coffee_price: 'Please enter average coffee price per cup.',
      invalid_coffee_price: 'Invalid coffee price.',
      negative_coffee_price: 'Coffee price cannot be negative.',
      coffee_price_out_of_range: `Coffee price cannot exceed ${MAX_PRICE_PER_CUP}.`,
      empty_tea_cups: 'Please enter milk tea cups per day (0 is allowed).',
      invalid_tea_cups: 'Invalid milk tea cups per day.',
      negative_tea_cups: 'Milk tea cups per day cannot be negative.',
      tea_cups_out_of_range: `Milk tea cups per day cannot exceed ${MAX_CUPS_PER_DAY}.`,
      empty_tea_price: 'Please enter average milk tea price per cup.',
      invalid_tea_price: 'Invalid milk tea price.',
      negative_tea_price: 'Milk tea price cannot be negative.',
      tea_price_out_of_range: `Milk tea price cannot exceed ${MAX_PRICE_PER_CUP}.`,
      empty_homemade_base: 'Please enter homemade beans/tea cost per cup.',
      invalid_homemade_base: 'Invalid beans/tea cost.',
      negative_homemade_base: 'Beans/tea cost cannot be negative.',
      homemade_base_out_of_range: `Beans/tea cost cannot exceed ${MAX_HOMEMADE_COST_PART}.`,
      empty_homemade_milk: 'Please enter homemade milk/base cost per cup.',
      invalid_homemade_milk: 'Invalid milk/base cost.',
      negative_homemade_milk: 'Milk/base cost cannot be negative.',
      homemade_milk_out_of_range: `Milk/base cost cannot exceed ${MAX_HOMEMADE_COST_PART}.`,
      empty_homemade_supply: 'Please enter homemade supplies cost per cup.',
      invalid_homemade_supply: 'Invalid supplies cost.',
      negative_homemade_supply: 'Supplies cost cannot be negative.',
      homemade_supply_out_of_range: `Supplies cost cannot exceed ${MAX_HOMEMADE_COST_PART}.`,
      empty_membership_fee: 'Please enter monthly pass fee (0 is allowed).',
      invalid_membership_fee: 'Invalid monthly pass fee.',
      negative_membership_fee: 'Monthly pass fee cannot be negative.',
      membership_fee_out_of_range: `Monthly pass fee cannot exceed ${MAX_MEMBERSHIP_MONTHLY_FEE}.`,
      empty_membership_price: 'Please enter discounted cup price.',
      invalid_membership_price: 'Invalid discounted cup price.',
      negative_membership_price: 'Discounted cup price cannot be negative.',
      membership_price_out_of_range: `Discounted cup price cannot exceed ${MAX_PRICE_PER_CUP}.`,
      empty_monthly_income: 'Please enter monthly income (0 to skip).',
      invalid_monthly_income: 'Invalid monthly income.',
      negative_monthly_income: 'Monthly income cannot be negative.',
      monthly_income_out_of_range: `Monthly income cannot exceed ${MAX_MONTHLY_INCOME}.`,
    },
    report: {
      title: 'Coffee & Milk Tea Annual Cost Report',
      habit: 'Current Habit',
      plans: '3-Plan Annual Comparison',
      ladder: 'Reduction Savings Ladder',
      income: 'Income Ratio Rating',
      disclaimer: 'For reference only.',
    },
  },
  'ja-JP': {
    presetsTitle: 'クイックシナリオ',
    resetBtn: 'リセット',
    clearBtn: 'クリア',
    copyReport: 'レポートをコピー',
    habitSectionTitle: '購入習慣（年 52 週換算）',
    costSectionTitle: '自作コスト・定額パス・月収',
    daysPerWeekLabel: '週あたりの購入日数（0〜7日）',
    coffeeCupsLabel: 'コーヒー（1日あたりの杯数）',
    coffeePriceLabel: 'コーヒー平均単価',
    teaCupsLabel: 'ミルクティー等（1日あたりの杯数）',
    teaPriceLabel: 'ミルクティー平均単価',
    cupsHint: '小数可（例：週2杯÷5日 = 0.4杯/日）',
    weeklySummaryLine: (coffee, tea, total, annual) =>
      `週間合計：コーヒー ${coffee} 杯 + ミルクティー ${tea} 杯 = 週 ${total} 杯（年間 ${annual} 杯）`,
    homemadeSubtitle: '自作1杯コスト内訳（豆・茶葉 + 牛乳 + 消耗品）',
    homemadeBeanTeaLabel: '豆・茶葉',
    homemadeMilkLabel: '牛乳・ベース',
    homemadeSupplyLabel: 'フィルター・消耗品',
    homemadeTotalBadge: perCup => `自作1杯合計：${perCup}/杯`,
    voucherSubtitle: 'テイクアウト + 会員・クーポンパス',
    membershipFeeLabel: '会員・パス月額費',
    membershipPriceLabel: '割引後1杯単価',
    monthlyIncomeLabel: '手取り月収（任意・0で割合評価スキップ）',
    monthlyIncomeHint: '年収に対するドリンク支出割合の評価に使用します',
    kpiAnnualTitle: '現在の年間総支出',
    kpiAnnualSub: (weekly, cups) => `週あたり ${weekly} · 年間 ${cups} 杯`,
    kpiMonthlyTitle: '月平均支出と平均単価',
    kpiMonthlySub: avgPrice => `加重平均単価 ${avgPrice}`,
    kpiHomemadeTitle: '自作プラン年間節約額',
    kpiHomemadeSub: (annualCost, pct) => `自作年額 ${annualCost} · ${pct}% 節約`,
    kpiVoucherTitle: 'パスプラン年間節約額',
    kpiVoucherSub: (annualCost, pct) => `パス年額 ${annualCost} · ${pct}% 節約`,
    unitPerYear: '/年',
    unitPerMonth: '/月',
    unitPerCup: '/杯',
    unitCups: '杯',
    mixBreakdownLabel: (coffeePct, teaPct, coffeeCost, teaCost) =>
      `内訳：コーヒー ${coffeePct}%（${coffeeCost}/年）· ミルクティー ${teaPct}%（${teaCost}/年）`,
    chartTitle: '3プラン年間コスト比較',
    chartSubtitle: '通常購入・会員パス併用・完全自作の年間支出（52週換算）を比較',
    planNames: {
      current: '現在の通常購入習慣',
      voucher: 'テイクアウト + 会員パス',
      homemade: '完全自作プラン',
    },
    recommendedBadge: '最安おすすめ',
    breakevenNote: cups => `損益分岐点：月 ${cups} 杯以上の購入で月額会員費の元が取れます`,
    comparisonTitle: '3プラン詳細比較表',
    comparisonSubtitle: '年額・月額・実質1杯単価・年間節約額を比較',
    thPlan: 'プラン',
    thAnnualCost: '年間コスト',
    thMonthlyCost: '月平均',
    thAvgCupPrice: '平均単価',
    thAnnualSavings: '年間節約額',
    thSavingsPct: '節約率',
    ladderTitle: '購入頻度削減による節約ステップ',
    ladderSubtitle: '週1杯減・週1日減・プラン変更で年間いくら浮くか試算',
    thAction: '見直しアクション',
    thCupsSaved: '年間削減杯数',
    thNewAnnual: '見直し後年額',
    thSaveYear: '年間節約',
    thSaveMonth: '月間節約',
    ladderSteps: {
      less_one_cup_week: '毎週 1 杯減らす（平均単価換算）',
      less_one_day_week: '毎週 1 日買わない日を作る',
      less_two_days_week: '毎週 2 日買わない日を作る',
      less_one_cup_day: '購入日ごとに 1 杯減らす',
      switch_to_voucher: '会員・クーポンパスに切り替え',
      switch_to_homemade: '完全自作に切り替え',
    },
    incomeTitle: '月収に対する支出割合評価',
    incomeRatioDisplay: pct => `収入の ${pct}%`,
    incomeNoData: '月収が 0 のため収入割合の評価はスキップされました',
    incomeBadges: {
      no_income: '未評価',
      zero: '支出ゼロ',
      low: '軽量（2%未満）',
      moderate: '適正範囲（2%〜5%）',
      elevated: 'やや高め（5%〜10%）',
      high: '高負担警告（10%以上）',
    },
    incomeMessages: {
      no_income: () => '手取り月収を入力すると、年収に対するドリンク支出の割合を自動評価します。',
      zero: () => '購入支出は 0 で、家計への負担はありません。',
      low: (pct, annual) =>
        `年間支出 ${annual} は年収の ${pct}% で、無理のない嗜好品予算です。`,
      moderate: (pct, annual) =>
        `年間支出 ${annual} は年収の ${pct}% です。一部を自作にするとさらに貯蓄が増えます。`,
      elevated: (pct, annual) =>
        `年間支出 ${annual} が年収の ${pct}% を占めています。自作やパス活用での見直しをおすすめします。`,
      high: (pct, annual) =>
        `注意：年間支出 ${annual} が年収の ${pct}% に達しています！頻度調整や自作への切り替えを強く推奨します。`,
    },
    healthTitle: '糖分・カフェイン健康メモ',
    healthBadges: {
      none: '外食摂取なし',
      low: '適量レベル',
      moderate: '糖分・カフェインに注意',
      high: '高糖分・高カフェイン注意',
    },
    healthStats: (caffeineMg, sugarG) =>
      `参考日平均：カフェイン約 ${caffeineMg} mg/日（成人上限目安 400mg）、添加糖分約 ${sugarG} g/日（目安 25g以下）`,
    healthMessages: {
      none: '外部購入がゼロのため、糖分やカフェインを完全にコントロールできます。',
      low: '適度な摂取ペースです。無糖ブラックや微糖・トッピング控えめを意識するとさらに安心です。',
      moderate: '週の杯数がやや多めです。午後遅めのカフェインや全糖ミルクティーは控えめにしましょう。',
      high: '糖分またはカフェインの摂取量が多めです。無糖のお茶やブラックコーヒーへの置き換えも検討してください。',
    },
    adviceTitle: '総合アドバイスと節約のヒント',
    adviceHeadlines: {
      zero_habit: '現在購入支出ゼロ — 堅実な家計管理です',
      over_threshold_homemade: `年間支出 ${HIGH_ANNUAL_SPEND_THRESHOLD} 超過：完全自作が最も効果的`,
      over_threshold_voucher: `年間支出 ${HIGH_ANNUAL_SPEND_THRESHOLD} 超過：定額パス活用がおすすめ`,
      moderate_optimize: '中程度の支出 — 平日は自作・休日はカフェの併用がおすすめ',
      low_spend: '低水準の支出 — 楽しみつつ通勤ついでのテイクアウトがお得',
    },
    adviceDescriptions: {
      zero_habit: () =>
        '購入日数または杯数が 0 のため、年間支出は 0 です。',
      over_threshold_homemade: (annual, homeSave, voucherSave) =>
        `年間支出 ${annual} は ${HIGH_ANNUAL_SPEND_THRESHOLD} を超えています。自作なら年 ${homeSave}（パスなら年 ${voucherSave}）節約でき、平日の半分を置き換えるだけでも大きな効果があります。`,
      over_threshold_voucher: (annual, homeSave, voucherSave) =>
        `年間支出 ${annual} は ${HIGH_ANNUAL_SPEND_THRESHOLD} を超えています。割引単価が大きいためパス併用で年 ${voucherSave}（自作で年 ${homeSave}）節約可能です。`,
      moderate_optimize: (annual, homeSave, voucherSave) =>
        `年間支出は ${annual} です。自作で年 ${homeSave}、パスで年 ${voucherSave} 節約できます。職場にドリップバッグや茶葉を常備すると効率的です。`,
      low_spend: (annual, homeSave) =>
        `年間支出は ${annual} と控えめです。自作に切り替えればさらに年 ${homeSave} 浮きます。`,
    },
    commuteTip: (deliveryAnnual, days) =>
      `通勤ピックアップのヒント：デリバリー（1回あたり配送料等 4 換算×週 ${days} 日）を使うと年間約 ${deliveryAnnual} の追加コストがかかります。通勤途中のテイクアウト受け取りで送料を節約しましょう。`,
    disclaimer: '※年52週で換算しています。カフェイン・糖分・配送料の参考値は目安であり、医療・財務助言ではありません。',
    errors: {
      empty_days_per_week: '週あたりの購入日数を入力してください（0可）。',
      invalid_days_per_week: '購入日数の形式が無効です。',
      negative_days_per_week: '購入日数は負の数にできません。',
      days_per_week_out_of_range: `購入日数は ${MAX_DAYS_PER_WEEK} 日以内で入力してください。`,
      empty_coffee_cups: 'コーヒーの1日杯数を入力してください（0可）。',
      invalid_coffee_cups: 'コーヒー杯数の形式が無効です。',
      negative_coffee_cups: 'コーヒー杯数は負の数にできません。',
      coffee_cups_out_of_range: `コーヒー杯数は ${MAX_CUPS_PER_DAY} 以下で入力してください。`,
      empty_coffee_price: 'コーヒー平均単価を入力してください。',
      invalid_coffee_price: 'コーヒー単価の形式が無効です。',
      negative_coffee_price: 'コーヒー単価は負の数にできません。',
      coffee_price_out_of_range: `コーヒー単価は ${MAX_PRICE_PER_CUP} 以下で入力してください。`,
      empty_tea_cups: 'ミルクティーの1日杯数を入力してください（0可）。',
      invalid_tea_cups: 'ミルクティー杯数の形式が無効です。',
      negative_tea_cups: 'ミルクティー杯数は負の数にできません。',
      tea_cups_out_of_range: `ミルクティー杯数は ${MAX_CUPS_PER_DAY} 以下で入力してください。`,
      empty_tea_price: 'ミルクティー平均単価を入力してください。',
      invalid_tea_price: 'ミルクティー単価の形式が無効です。',
      negative_tea_price: 'ミルクティー単価は負の数にできません。',
      tea_price_out_of_range: `ミルクティー単価は ${MAX_PRICE_PER_CUP} 以下で入力してください。`,
      empty_homemade_base: '豆・茶葉の1杯コストを入力してください。',
      invalid_homemade_base: '豆・茶葉コストの形式が無効です。',
      negative_homemade_base: '豆・茶葉コストは負の数にできません。',
      homemade_base_out_of_range: `豆・茶葉コストは ${MAX_HOMEMADE_COST_PART} 以下で入力してください。`,
      empty_homemade_milk: '牛乳・ベースの1杯コストを入力してください。',
      invalid_homemade_milk: '牛乳・ベースコストの形式が無効です。',
      negative_homemade_milk: '牛乳・ベースコストは負の数にできません。',
      homemade_milk_out_of_range: `牛乳・ベースコストは ${MAX_HOMEMADE_COST_PART} 以下で入力してください。`,
      empty_homemade_supply: '消耗品の1杯コストを入力してください。',
      invalid_homemade_supply: '消耗品コストの形式が無効です。',
      negative_homemade_supply: '消耗品コストは負の数にできません。',
      homemade_supply_out_of_range: `消耗品コストは ${MAX_HOMEMADE_COST_PART} 以下で入力してください。`,
      empty_membership_fee: '会員・パス月額費を入力してください（0可）。',
      invalid_membership_fee: '会員・パス月額費の形式が無効です。',
      negative_membership_fee: '会員・パス月額費は負の数にできません。',
      membership_fee_out_of_range: `会員・パス月額費は ${MAX_MEMBERSHIP_MONTHLY_FEE} 以下で入力してください。`,
      empty_membership_price: '割引後1杯単価を入力してください。',
      invalid_membership_price: '割引後単価の形式が無効です。',
      negative_membership_price: '割引後単価は負の数にできません。',
      membership_price_out_of_range: `割引後単価は ${MAX_PRICE_PER_CUP} 以下で入力してください。`,
      empty_monthly_income: '手取り月収を入力してください（0可）。',
      invalid_monthly_income: '月収の形式が無効です。',
      negative_monthly_income: '月収は負の数にできません。',
      monthly_income_out_of_range: `月収は ${MAX_MONTHLY_INCOME} 以下で入力してください。`,
    },
    report: {
      title: 'コーヒー・ミルクティー年間支出レポート',
      habit: '現在の購入習慣',
      plans: '3プラン年間比較',
      ladder: '頻度削減の節約ステップ',
      income: '収入割合評価',
      disclaimer: '参考値です。',
    },
  },
}

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })
}

function formatSignedMoney(value: number): string {
  if (value > 0) return `+${formatMoney(value)}`
  if (value < 0) return `-${formatMoney(Math.abs(value))}`
  return '0'
}

function buildReportText(d: CoffeeTeaAnnualCostResult, ui: UiStrings): string {
  const lines: string[] = [
    `=== ${ui.report.title} ===`,
    `${ui.report.habit}: ${d.purchaseDaysPerWeek} d/wk × (${d.coffeeCupsPerDay} coffee @ ${formatMoney(d.coffeePricePerCup)} + ${d.teaCupsPerDay} tea @ ${formatMoney(d.teaPricePerCup)}) × ${WEEKS_PER_YEAR} wks = ${d.annualTotalCups} ${ui.unitCups}/yr`,
    `${ui.kpiAnnualTitle}: ${formatMoney(d.currentAnnualCost)} (${formatMoney(d.currentMonthlyCost)}${ui.unitPerMonth}, avg ${formatMoney(d.averagePricePerCup)}${ui.unitPerCup})`,
    '',
    `[${ui.report.plans}]`,
    ...d.plans.map(
      p =>
        `- ${ui.planNames[p.id]}: ${formatMoney(p.annualCost)}${ui.unitPerYear} (${formatMoney(p.monthlyCost)}${ui.unitPerMonth}, save ${formatSignedMoney(p.annualSavingsVsCurrent)})${p.isRecommended ? ` [${ui.recommendedBadge}]` : ''}`
    ),
    '',
    `[${ui.report.ladder}]`,
    ...d.reductionLadder
      .slice(0, 4)
      .map(
        step =>
          `- ${ui.ladderSteps[step.id]}: save ${formatMoney(step.annualSavings)}${ui.unitPerYear}`
      ),
    '',
    `${ui.report.income}: ${ui.incomeBadges[d.incomeRatingTier]}${d.incomeRatioPct !== null ? ` (${d.incomeRatioPct}%)` : ''}`,
    ui.report.disclaimer,
  ]
  return lines.join('\n')
}

export default function CoffeeTeaAnnualCostCalculator() {
  const { language } = useI18n()
  const ui = UI_TEXT[language] ?? UI_TEXT['zh-CN']

  const [input, setInput] = useState<CoffeeTeaAnnualCostInput>(DEFAULT_INPUT)
  const outcome = useMemo(() => calculateCoffeeTeaAnnualCost(input), [input])

  const updateField = (key: keyof CoffeeTeaAnnualCostInput, value: string) => {
    setInput(prev => ({ ...prev, [key]: value }))
  }

  const handleReset = () => setInput(DEFAULT_INPUT)

  const handleClear = () =>
    setInput({
      purchaseDaysPerWeek: '',
      coffeeCupsPerDay: '',
      coffeePricePerCup: '',
      teaCupsPerDay: '',
      teaPricePerCup: '',
      homemadeBeanTeaCost: '',
      homemadeMilkCost: '',
      homemadeSupplyCost: '',
      membershipMonthlyFee: '',
      membershipDiscountedPrice: '',
      monthlyIncome: '',
    })

  const reportText = useMemo(() => {
    if (!outcome.ok) return ''
    return buildReportText(outcome.data, ui)
  }, [outcome, ui])

  const maxPlanCost = useMemo(() => {
    if (!outcome.ok) return 1
    return Math.max(1, ...outcome.data.plans.map(p => p.annualCost))
  }, [outcome])

  const incomeStyles: Record<IncomeRatingTier, string> = {
    no_income: 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/40 text-gray-800 dark:text-gray-200',
    zero: 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200',
    low: 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200',
    moderate: 'border-sky-200 dark:border-sky-800/70 bg-sky-50/70 dark:bg-sky-950/30 text-sky-900 dark:text-sky-200',
    elevated: 'border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200',
    high: 'border-rose-300 dark:border-rose-800 bg-rose-50/80 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200',
  }

  const healthStyles: Record<HealthAlertLevel, string> = {
    none: 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200',
    low: 'border-sky-200 dark:border-sky-800/70 bg-sky-50/70 dark:bg-sky-950/30 text-sky-900 dark:text-sky-200',
    moderate: 'border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200',
    high: 'border-rose-300 dark:border-rose-800 bg-rose-50/80 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200',
  }

  const planBarColors: Record<PlanId, string> = {
    current: 'bg-amber-500',
    voucher: 'bg-brand-500',
    homemade: 'bg-emerald-500',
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
            {SCENARIO_PRESETS.map(preset => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setInput(preset.input)}
                className="px-2.5 py-1 text-xs rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
              >
                {preset.label[language]}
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

        {/* Inputs Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Card: Purchase Habits */}
          <div className="card p-5 space-y-4">
            <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
              <Coffee className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <h2>{ui.habitSectionTitle}</h2>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.daysPerWeekLabel}
              </label>
              <input
                type="number"
                min={0}
                max={MAX_DAYS_PER_WEEK}
                step="0.5"
                value={input.purchaseDaysPerWeek}
                onChange={e => updateField('purchaseDaysPerWeek', e.target.value)}
                className="input w-full"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {DAYS_CHIPS.map(v => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => updateField('purchaseDaysPerWeek', v)}
                    className={`px-2 py-0.5 text-xs rounded border transition-colors ${
                      input.purchaseDaysPerWeek === v
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400'
                        : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-brand-400'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            {/* Coffee Row */}
            <div className="rounded-xl border border-amber-200/80 dark:border-amber-800/50 bg-amber-50/40 dark:bg-amber-950/15 p-3.5 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                    {ui.coffeeCupsLabel}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={MAX_CUPS_PER_DAY}
                    step="0.1"
                    value={input.coffeeCupsPerDay}
                    onChange={e => updateField('coffeeCupsPerDay', e.target.value)}
                    className="input w-full"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                    {ui.coffeePriceLabel}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={MAX_PRICE_PER_CUP}
                    step="0.5"
                    value={input.coffeePricePerCup}
                    onChange={e => updateField('coffeePricePerCup', e.target.value)}
                    className="input w-full"
                  />
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {COFFEE_PRICE_CHIPS.map(v => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => updateField('coffeePricePerCup', v)}
                        className={`px-2 py-0.5 text-xs rounded border transition-colors ${
                          input.coffeePricePerCup === v
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400'
                            : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-brand-400'
                        }`}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Milk Tea Row */}
            <div className="rounded-xl border border-rose-200/80 dark:border-rose-800/50 bg-rose-50/40 dark:bg-rose-950/15 p-3.5 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                    {ui.teaCupsLabel}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={MAX_CUPS_PER_DAY}
                    step="0.1"
                    value={input.teaCupsPerDay}
                    onChange={e => updateField('teaCupsPerDay', e.target.value)}
                    className="input w-full"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                    {ui.teaPriceLabel}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={MAX_PRICE_PER_CUP}
                    step="0.5"
                    value={input.teaPricePerCup}
                    onChange={e => updateField('teaPricePerCup', e.target.value)}
                    className="input w-full"
                  />
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {TEA_PRICE_CHIPS.map(v => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => updateField('teaPricePerCup', v)}
                        className={`px-2 py-0.5 text-xs rounded border transition-colors ${
                          input.teaPricePerCup === v
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400'
                            : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-brand-400'
                        }`}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                <CupSoda className="w-3.5 h-3.5 flex-shrink-0" />
                <span>{ui.cupsHint}</span>
              </p>
            </div>

            {outcome.ok && (
              <div className="text-xs font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/60 rounded-lg px-3 py-2">
                {ui.weeklySummaryLine(
                  String(outcome.data.weeklyCoffeeCups),
                  String(outcome.data.weeklyTeaCups),
                  String(outcome.data.weeklyTotalCups),
                  String(outcome.data.annualTotalCups)
                )}
              </div>
            )}
          </div>

          {/* Right Card: Homemade, Voucher Pass & Monthly Income */}
          <div className="card p-5 space-y-4">
            <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
              <Ticket className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <h2>{ui.costSectionTitle}</h2>
            </div>

            {/* Homemade Breakdown */}
            <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-800/50 bg-emerald-50/40 dark:bg-emerald-950/15 p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                  {ui.homemadeSubtitle}
                </span>
                {outcome.ok && (
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300">
                    {ui.homemadeTotalBadge(formatMoney(outcome.data.homemadePerCupCost))}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                    {ui.homemadeBeanTeaLabel}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={MAX_HOMEMADE_COST_PART}
                    step="0.5"
                    value={input.homemadeBeanTeaCost}
                    onChange={e => updateField('homemadeBeanTeaCost', e.target.value)}
                    className="input w-full"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                    {ui.homemadeMilkLabel}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={MAX_HOMEMADE_COST_PART}
                    step="0.5"
                    value={input.homemadeMilkCost}
                    onChange={e => updateField('homemadeMilkCost', e.target.value)}
                    className="input w-full"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                    {ui.homemadeSupplyLabel}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={MAX_HOMEMADE_COST_PART}
                    step="0.5"
                    value={input.homemadeSupplyCost}
                    onChange={e => updateField('homemadeSupplyCost', e.target.value)}
                    className="input w-full"
                  />
                </div>
              </div>
            </div>

            {/* Voucher / Membership */}
            <div className="rounded-xl border border-brand-200/80 dark:border-brand-800/50 bg-brand-50/30 dark:bg-brand-950/15 p-3.5 space-y-3">
              <div className="text-xs font-semibold text-brand-700 dark:text-brand-300">
                {ui.voucherSubtitle}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                    {ui.membershipFeeLabel}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={MAX_MEMBERSHIP_MONTHLY_FEE}
                    step="1"
                    value={input.membershipMonthlyFee}
                    onChange={e => updateField('membershipMonthlyFee', e.target.value)}
                    className="input w-full"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                    {ui.membershipPriceLabel}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={MAX_PRICE_PER_CUP}
                    step="0.5"
                    value={input.membershipDiscountedPrice}
                    onChange={e => updateField('membershipDiscountedPrice', e.target.value)}
                    className="input w-full"
                  />
                </div>
              </div>
            </div>

            {/* Monthly Income */}
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.monthlyIncomeLabel}
              </label>
              <input
                type="number"
                min={0}
                max={MAX_MONTHLY_INCOME}
                step="500"
                value={input.monthlyIncome}
                onChange={e => updateField('monthlyIncome', e.target.value)}
                className="input w-full"
              />
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {ui.monthlyIncomeHint}
              </p>
            </div>
          </div>
        </div>

        {/* Error Banner */}
        {'error' in outcome ? (
          <div className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-4 flex items-start gap-3 text-rose-800 dark:text-rose-200">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div className="text-sm font-medium">{ui.errors[outcome.error.code]}</div>
          </div>
        ) : null}

        {/* Results */}
        {outcome.ok && (
          <div className="space-y-6">
            {/* 4 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="card p-4 space-y-1">
                <div className="text-xs text-gray-500 dark:text-gray-400">{ui.kpiAnnualTitle}</div>
                <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                  {formatMoney(outcome.data.currentAnnualCost)}
                  <span className="text-xs font-normal text-gray-500 ml-1">{ui.unitPerYear}</span>
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiAnnualSub(
                    formatMoney(outcome.data.currentWeeklyCost),
                    String(outcome.data.annualTotalCups)
                  )}
                </div>
              </div>

              <div className="card p-4 space-y-1">
                <div className="text-xs text-gray-500 dark:text-gray-400">{ui.kpiMonthlyTitle}</div>
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {formatMoney(outcome.data.currentMonthlyCost)}
                  <span className="text-xs font-normal text-gray-500 ml-1">{ui.unitPerMonth}</span>
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiMonthlySub(
                    `${formatMoney(outcome.data.averagePricePerCup)}${ui.unitPerCup}`
                  )}
                </div>
              </div>

              <div className="card p-4 space-y-1">
                <div className="text-xs text-gray-500 dark:text-gray-400">{ui.kpiHomemadeTitle}</div>
                <div
                  className={`text-2xl font-bold ${
                    outcome.data.homemadeAnnualSavings >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {formatSignedMoney(outcome.data.homemadeAnnualSavings)}
                  <span className="text-xs font-normal text-gray-500 ml-1">{ui.unitPerYear}</span>
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiHomemadeSub(
                    formatMoney(outcome.data.homemadeAnnualCost),
                    String(outcome.data.homemadeSavingsPct)
                  )}
                </div>
              </div>

              <div className="card p-4 space-y-1">
                <div className="text-xs text-gray-500 dark:text-gray-400">{ui.kpiVoucherTitle}</div>
                <div
                  className={`text-2xl font-bold ${
                    outcome.data.voucherAnnualSavings >= 0
                      ? 'text-brand-600 dark:text-brand-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {formatSignedMoney(outcome.data.voucherAnnualSavings)}
                  <span className="text-xs font-normal text-gray-500 ml-1">{ui.unitPerYear}</span>
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiVoucherSub(
                    formatMoney(outcome.data.voucherAnnualCost),
                    String(outcome.data.voucherSavingsPct)
                  )}
                </div>
              </div>
            </div>

            {/* Mix breakdown + Bar chart */}
            <div className="card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-brand-500" />
                    <span>{ui.chartTitle}</span>
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.chartSubtitle}
                  </p>
                </div>
                {outcome.data.voucherBreakevenMonthlyCups !== null && (
                  <span className="text-xs px-2.5 py-1 rounded-full bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800">
                    {ui.breakevenNote(outcome.data.voucherBreakevenMonthlyCups)}
                  </span>
                )}
              </div>

              {outcome.data.currentAnnualCost > 0 && (
                <div className="text-xs text-gray-600 dark:text-gray-400 flex items-center gap-2">
                  <Coins className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
                  <span>
                    {ui.mixBreakdownLabel(
                      String(outcome.data.coffeeSharePct),
                      String(outcome.data.teaSharePct),
                      formatMoney(outcome.data.currentAnnualCoffeeCost),
                      formatMoney(outcome.data.currentAnnualTeaCost)
                    )}
                  </span>
                </div>
              )}

              <div className="space-y-3">
                {outcome.data.plans.map(plan => {
                  const pct =
                    maxPlanCost > 0
                      ? Math.max(2, Math.round((plan.annualCost / maxPlanCost) * 100))
                      : 0
                  return (
                    <div key={plan.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-gray-700 dark:text-gray-300 flex items-center gap-2">
                          <span>{ui.planNames[plan.id]}</span>
                          {plan.isRecommended && outcome.data.annualTotalCups > 0 && (
                            <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300">
                              {ui.recommendedBadge}
                            </span>
                          )}
                        </span>
                        <span className="font-semibold text-gray-900 dark:text-gray-100">
                          {formatMoney(plan.annualCost)} {ui.unitPerYear}
                        </span>
                      </div>
                      <div className="h-3 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${planBarColors[plan.id]}`}
                          style={{ width: `${plan.annualCost === 0 ? 0 : pct}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* 3-Plan Table */}
            <div className="card p-5 space-y-3">
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-gray-100">
                  {ui.comparisonTitle}
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.comparisonSubtitle}
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-4 font-medium">{ui.thPlan}</th>
                      <th className="py-2 px-3 font-medium text-right">{ui.thAnnualCost}</th>
                      <th className="py-2 px-3 font-medium text-right">{ui.thMonthlyCost}</th>
                      <th className="py-2 px-3 font-medium text-right">{ui.thAvgCupPrice}</th>
                      <th className="py-2 px-3 font-medium text-right">{ui.thAnnualSavings}</th>
                      <th className="py-2 pl-3 font-medium text-right">{ui.thSavingsPct}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70">
                    {outcome.data.plans.map(plan => (
                      <tr
                        key={plan.id}
                        className={
                          plan.isRecommended && outcome.data.annualTotalCups > 0
                            ? 'bg-emerald-50/50 dark:bg-emerald-950/20'
                            : ''
                        }
                      >
                        <td className="py-2.5 pr-4 font-medium text-gray-900 dark:text-gray-100">
                          <div className="flex items-center gap-2">
                            <span>{ui.planNames[plan.id]}</span>
                            {plan.isRecommended && outcome.data.annualTotalCups > 0 && (
                              <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300">
                                {ui.recommendedBadge}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-semibold">
                          {formatMoney(plan.annualCost)}
                        </td>
                        <td className="py-2.5 px-3 text-right text-gray-600 dark:text-gray-300">
                          {formatMoney(plan.monthlyCost)}
                        </td>
                        <td className="py-2.5 px-3 text-right text-gray-600 dark:text-gray-300">
                          {formatMoney(plan.avgPricePerCup)}
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right font-semibold ${
                            plan.annualSavingsVsCurrent > 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : plan.annualSavingsVsCurrent < 0
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-gray-500'
                          }`}
                        >
                          {formatSignedMoney(plan.annualSavingsVsCurrent)}
                        </td>
                        <td className="py-2.5 pl-3 text-right text-gray-600 dark:text-gray-300">
                          {plan.savingsPctVsCurrent}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Reduction Ladder */}
            <div className="card p-5 space-y-3">
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                  <TrendingDown className="w-4 h-4 text-emerald-500" />
                  <span>{ui.ladderTitle}</span>
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.ladderSubtitle}
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-4 font-medium">{ui.thAction}</th>
                      <th className="py-2 px-3 font-medium text-right">{ui.thCupsSaved}</th>
                      <th className="py-2 px-3 font-medium text-right">{ui.thNewAnnual}</th>
                      <th className="py-2 px-3 font-medium text-right">{ui.thSaveYear}</th>
                      <th className="py-2 pl-3 font-medium text-right">{ui.thSaveMonth}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70">
                    {outcome.data.reductionLadder.map(item => (
                      <tr key={item.id}>
                        <td className="py-2.5 pr-4 font-medium text-gray-800 dark:text-gray-200">
                          {ui.ladderSteps[item.id]}
                        </td>
                        <td className="py-2.5 px-3 text-right text-gray-600 dark:text-gray-400">
                          {item.cupsSavedPerYear > 0 ? `${item.cupsSavedPerYear} ${ui.unitCups}` : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right text-gray-700 dark:text-gray-300">
                          {formatMoney(item.newAnnualCost)}
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right font-semibold ${
                            item.annualSavings > 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : item.annualSavings < 0
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-gray-500'
                          }`}
                        >
                          {formatSignedMoney(item.annualSavings)}
                        </td>
                        <td className="py-2.5 pl-3 text-right text-gray-600 dark:text-gray-400">
                          {formatSignedMoney(item.monthlySavings)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Income Rating + Health Alert */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Income Ratio Card */}
              <div
                className={`rounded-xl border p-5 space-y-3 ${incomeStyles[outcome.data.incomeRatingTier]}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-semibold text-sm">
                    <Wallet className="w-4 h-4" />
                    <span>{ui.incomeTitle}</span>
                  </div>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-white/70 dark:bg-black/25">
                    {ui.incomeBadges[outcome.data.incomeRatingTier]}
                  </span>
                </div>
                <div className="text-lg font-bold">
                  {outcome.data.incomeRatioPct !== null
                    ? ui.incomeRatioDisplay(String(outcome.data.incomeRatioPct))
                    : ui.incomeNoData}
                </div>
                <p className="text-xs leading-relaxed opacity-90">
                  {ui.incomeMessages[outcome.data.incomeRatingTier](
                    String(outcome.data.incomeRatioPct ?? 0),
                    formatMoney(outcome.data.currentAnnualCost)
                  )}
                </p>
              </div>

              {/* Health Alert Card */}
              <div
                className={`rounded-xl border p-5 space-y-3 ${healthStyles[outcome.data.healthLevel]}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-semibold text-sm">
                    <HeartPulse className="w-4 h-4" />
                    <span>{ui.healthTitle}</span>
                  </div>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-white/70 dark:bg-black/25">
                    {ui.healthBadges[outcome.data.healthLevel]}
                  </span>
                </div>
                <div className="text-xs font-semibold">
                  {ui.healthStats(
                    outcome.data.estimatedDailyCaffeineMg,
                    outcome.data.estimatedDailyAddedSugarG
                  )}
                </div>
                <p className="text-xs leading-relaxed opacity-90">
                  {ui.healthMessages[outcome.data.healthLevel]}
                </p>
              </div>
            </div>

            {/* Conclusion & Commute Advice */}
            <div className="card p-5 space-y-3 border-l-4 border-l-brand-500">
              <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                {outcome.data.isOverSpendThreshold ? (
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                ) : outcome.data.adviceTier === 'zero_habit' ? (
                  <ShieldCheck className="w-4 h-4 text-emerald-500" />
                ) : (
                  <Sparkles className="w-4 h-4 text-brand-500" />
                )}
                <h3>{ui.adviceTitle}</h3>
              </div>
              <div className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                <span>{ui.adviceHeadlines[outcome.data.adviceTier]}</span>
              </div>
              <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                {ui.adviceDescriptions[outcome.data.adviceTier](
                  formatMoney(outcome.data.currentAnnualCost),
                  formatMoney(outcome.data.homemadeAnnualSavings),
                  formatMoney(outcome.data.voucherAnnualSavings)
                )}
              </p>
              {outcome.data.purchaseDaysPerWeek > 0 && (
                <div className="rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                  <Info className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                  <span>
                    {ui.commuteTip(
                      formatMoney(outcome.data.referenceAnnualDeliveryFeeAt4Yuan),
                      String(outcome.data.purchaseDaysPerWeek)
                    )}
                  </span>
                </div>
              )}
              <p className="text-xs text-gray-500 dark:text-gray-400 pt-1">{ui.disclaimer}</p>
            </div>
          </div>
        )}
      </div>
    </ToolPage>
  )
}
