import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  AGE_STAGE_GUIDANCE,
  ALLOCATION_STRATEGY_PRESETS,
  LUCKY_MONEY_SCENARIO_PRESETS,
  MAX_CHILD_COUNT,
  MAX_GROWTH_RATE_PCT,
  MAX_INTEREST_RATE_PCT,
  MAX_LUCKY_MONEY_PER_CHILD,
  MAX_MONTHLY_ALLOWANCE_PER_CHILD,
  MIN_CHILD_COUNT,
  MIN_GROWTH_RATE_PCT,
  MIN_INTEREST_RATE_PCT,
  parseAndCalculateLuckyMoneyPlan,
  type AllocationStrategyKey,
  type ChildAgeStageKey,
  type LuckyMoneyPlannerErrorCode,
  type LuckyMoneyPlannerRawInput,
  type LuckyMoneyPlannerResult,
  type LuckyMoneyScenarioPreset,
  type YearlyGrowthPoint,
} from '../../lib/kidsLuckyMoneyAllowancePlanner'
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Coins,
  Gift,
  Heart,
  Info,
  Lightbulb,
  PieChart,
  PiggyBank,
  RotateCcw,
  Scale,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react'

const DEFAULT_PRESET = LUCKY_MONEY_SCENARIO_PRESETS[0]

const QUICK_LUCKY_MONEY = [1000, 3000, 5000, 10000]
const QUICK_MONTHLY_ALLOWANCE = [50, 100, 200, 500]
const AGE_STAGES: ChildAgeStageKey[] = ['preschool', 'primary', 'middle']

function presetToRaw(p: LuckyMoneyScenarioPreset): LuckyMoneyPlannerRawInput {
  return {
    childCount: String(p.childCount),
    annualLuckyMoneyPerChild: String(p.annualLuckyMoneyPerChild),
    monthlyAllowancePerChild: String(p.monthlyAllowancePerChild),
    allowanceSpendRatioPct: String(p.allowanceSpendRatioPct),
    savingsPct: String(p.savingsPct),
    spendingPct: String(p.spendingPct),
    charityPct: String(p.charityPct),
    annualInterestRatePct: String(p.annualInterestRatePct),
    annualIncomeGrowthPct: String(p.annualIncomeGrowthPct),
    ageStage: p.ageStage,
  }
}

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatCompactMoney(value: number): string {
  return Math.round(value).toLocaleString('en-US')
}

interface UiCopy {
  presetsTitle: string
  presetLabels: Record<string, { title: string; subtitle: string }>
  resetBtn: string
  zeroBtn: string
  copyReport: string
  basicInputTitle: string
  childCountLabel: string
  childCountUnit: string
  ageStageLabel: string
  ageStageNames: Record<ChildAgeStageKey, string>
  ageStageRange: Record<ChildAgeStageKey, string>
  applyAgeRatioBtn: (s: number, sp: number, c: number) => string
  luckyMoneyLabel: string
  luckyMoneyHint: string
  monthlyAllowanceLabel: string
  monthlyAllowanceHint: string
  spendRatioLabel: string
  spendRatioHint: string
  allocationTitle: string
  allocationHint: string
  savingsLabel: string
  spendingLabel: string
  charityLabel: string
  allocationSumLabel: (sum: number) => string
  allocationSumOk: string
  allocationSumInvalid: (sum: number) => string
  fixAllocationBtn: string
  interestRateLabel: string
  interestRateHint: string
  growthRateLabel: string
  growthRateHint: string
  errors: Record<LuckyMoneyPlannerErrorCode, string>
  kpiIncomeTitle: string
  kpiIncomeSub: (lucky: string, allowance: string, perChild: string) => string
  kpiAllocatableTitle: string
  kpiAllocatableSub: (spent: string, ratioPct: number) => string
  kpiYear1SavingsTitle: string
  kpiYear1SavingsSub: (wish: string, charity: string) => string
  kpiYear1BalanceTitle: string
  kpiYear1BalanceSub: (interest: string, rate: number, y3: string) => string
  zeroIncomeBannerTitle: string
  zeroIncomeBannerDesc: string
  breakdownTitle: string
  breakdownSubtitle: string
  donutCenterLabel: string
  colJar: string
  colShareOfAllocatable: string
  colShareOfIncome: string
  colAmount: string
  jarSavings: string
  jarSpending: string
  jarCharity: string
  jarAllowanceSpent: string
  waterfallNote: (total: string) => string
  curveTitle: string
  curveSubtitle: (growth: number, rate: number) => string
  legendEndBalance: string
  legendCumPrincipal: string
  yearTick: (y: number) => string
  yearTableTitle: string
  colYear: string
  colTotalIncome: string
  colAllowanceSpent: string
  colSavingsDeposit: string
  colInterestEarned: string
  colEndBalance: string
  strategyTitle: string
  strategySubtitle: string
  strategyNames: Record<AllocationStrategyKey, string>
  strategyDesc: Record<AllocationStrategyKey, string>
  colStrategy: string
  colRatio: string
  colY1Savings: string
  colY1Balance: string
  colY3Balance: string
  colY3Interest: string
  colDelta: string
  colAction: string
  applyStrategyBtn: string
  currentBadge: string
  tipsTitle: (stageName: string) => string
  tipsPrincipleLabel: string
  tipsPrinciple: Record<ChildAgeStageKey, string>
  tipsItems: Record<ChildAgeStageKey, string[]>
  disclaimer: string
  reportHeader: string
  reportSummaryLine: (
    kids: number,
    stage: string,
    income: string,
    allocatable: string,
    y1Bal: string,
    y3Bal: string
  ) => string
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    presetsTitle: '常见家庭预设',
    presetLabels: {
      primary_single_balanced: {
        title: '小学单孩 · 均衡型',
        subtitle: '压岁钱 4000 + 200/月 · 50/35/15',
      },
      preschool_conservative: {
        title: '学龄前 · 保守储蓄',
        subtitle: '压岁钱 6000 + 50/月 · 70/20/10',
      },
      two_kids_primary_middle: {
        title: '二孩家庭 · 中高年级',
        subtitle: '2孩 · 压岁钱 3500 + 300/月',
      },
      middle_experience: {
        title: '中学阶段 · 体验消费',
        subtitle: '压岁钱 5000 + 500/月 · 30/55/15',
      },
    },
    resetBtn: '恢复默认',
    zeroBtn: '零收入边界',
    copyReport: '复制规划摘要',
    basicInputTitle: '收入与孩子基础参数',
    childCountLabel: '孩子数量',
    childCountUnit: '个孩子',
    ageStageLabel: '孩子年龄段',
    ageStageNames: {
      preschool: '学龄前',
      primary: '小学',
      middle: '中学',
    },
    ageStageRange: {
      preschool: '3–6 岁',
      primary: '7–12 岁',
      middle: '13–18 岁',
    },
    applyAgeRatioBtn: (s, sp, c) => `采用该年龄段推荐比例（${s}/${sp}/${c}）`,
    luckyMoneyLabel: '每孩年度压岁钱总额',
    luckyMoneyHint: `0 – ${MAX_LUCKY_MONEY_PER_CHILD.toLocaleString()} 元/年`,
    monthlyAllowanceLabel: '每孩每月零花钱',
    monthlyAllowanceHint: `0 – ${MAX_MONTHLY_ALLOWANCE_PER_CHILD.toLocaleString()} 元/月`,
    spendRatioLabel: '每月零花钱实际花费比例',
    spendRatioHint: '未花完的零花钱会留存并与压岁钱合并进入三分法规划',
    allocationTitle: '三分法分配比例（须合计 100%）',
    allocationHint: '针对压岁钱与未花完零花钱的年度可分配结余进行三分法分配',
    savingsLabel: '储蓄比例 (%)',
    spendingLabel: '消费愿望比例 (%)',
    charityLabel: '公益爱心比例 (%)',
    allocationSumLabel: sum => `当前合计：${sum}%`,
    allocationSumOk: '合计 100%，校验通过',
    allocationSumInvalid: sum => `当前合计为 ${sum}%（须等于 100% 才可计算）`,
    fixAllocationBtn: '自动补齐储蓄项至 100%',
    interestRateLabel: '储蓄年利率',
    interestRateHint: `支持 ${MIN_INTEREST_RATE_PCT}% – ${MAX_INTEREST_RATE_PCT}%`,
    growthRateLabel: '年度压岁钱与零花钱递增率',
    growthRateHint: `用于连续 3 年增长曲线测算（${MIN_GROWTH_RATE_PCT}% – ${MAX_GROWTH_RATE_PCT}%）`,
    errors: {
      empty_child_count: '请输入孩子数量（1–3）。',
      invalid_child_count: '孩子数量格式无效，请输入 1–3 的整数。',
      child_count_out_of_range: '孩子数量须为 1 至 3 之间的整数。',
      empty_lucky_money: '请输入每孩年度压岁钱总额。',
      invalid_lucky_money: '压岁钱金额格式无效，请输入有效数字。',
      lucky_money_out_of_range: `每孩年度压岁钱须在 0 – ${MAX_LUCKY_MONEY_PER_CHILD.toLocaleString()} 元之间。`,
      empty_monthly_allowance: '请输入每孩每月零花钱金额。',
      invalid_monthly_allowance: '每月零花钱格式无效，请输入有效数字。',
      monthly_allowance_out_of_range: `每孩每月零花钱须在 0 – ${MAX_MONTHLY_ALLOWANCE_PER_CHILD.toLocaleString()} 元之间。`,
      empty_allowance_spend_ratio: '请输入每月零花钱实际花费比例。',
      invalid_allowance_spend_ratio: '零花钱花费比例格式无效。',
      allowance_spend_ratio_out_of_range: '每月零花钱实际花费比例须在 0% – 100% 之间。',
      empty_allocation: '请完整填写储蓄、消费、公益三项分配比例。',
      invalid_allocation: '分配比例格式无效，请输入有效数字。',
      allocation_out_of_range: '单项分配比例须在 0% – 100% 之间。',
      allocation_sum_not_100: '储蓄、消费、公益三项分配比例之和必须等于 100%，请调整后再查看测算结果。',
      empty_interest_rate: '请输入储蓄年利率。',
      invalid_interest_rate: '储蓄年利率格式无效。',
      interest_rate_out_of_range: `储蓄年利率须在 ${MIN_INTEREST_RATE_PCT}% – ${MAX_INTEREST_RATE_PCT}% 之间。`,
      empty_growth_rate: '请输入年度收入递增率。',
      invalid_growth_rate: '年度收入递增率格式无效。',
      growth_rate_out_of_range: `年度收入递增率须在 ${MIN_GROWTH_RATE_PCT}% – ${MAX_GROWTH_RATE_PCT}% 之间。`,
    },
    kpiIncomeTitle: '年度总收入（全孩）',
    kpiIncomeSub: (lucky, allowance, perChild) =>
      `压岁钱 ${lucky} + 零花钱 ${allowance}（每孩 ${perChild}）`,
    kpiAllocatableTitle: '年度可分配结余',
    kpiAllocatableSub: (spent, ratioPct) =>
      `已扣零花钱实际支出 ${spent}（花费 ${ratioPct}%）`,
    kpiYear1SavingsTitle: '首年储蓄本金入账',
    kpiYear1SavingsSub: (wish, charity) =>
      `另有消费基金 ${wish} · 公益基金 ${charity}`,
    kpiYear1BalanceTitle: '第 1 年末存款余额',
    kpiYear1BalanceSub: (interest, rate, y3) =>
      `含第 1 年利息 ${interest}（${rate}%）· 第 3 年末 ${y3}`,
    zeroIncomeBannerTitle: '当前年度总收入为 0',
    zeroIncomeBannerDesc:
      '压岁钱与每月零花钱均为 0，所有分配金额、结余与未来 3 年存款曲线均保持为 0。输入任意收入后即可查看完整规划。',
    breakdownTitle: '三分法分配与资金去向明细',
    breakdownSubtitle: '年度总收入 = 零花钱日常消费 + 三分法（储蓄 / 消费愿望 / 公益）',
    donutCenterLabel: '年度总收入',
    colJar: '资金账户 / 用途',
    colShareOfAllocatable: '占可分配结余',
    colShareOfIncome: '占总收入',
    colAmount: '年度金额',
    jarSavings: '储蓄账户（强制存下）',
    jarSpending: '消费愿望基金（大件/体验）',
    jarCharity: '公益爱心基金（助人/捐赠）',
    jarAllowanceSpent: '每月零花钱日常消费（已花）',
    waterfallNote: total => `四项合计 = 年度总收入 ${total}，资金去向 100% 对齐`,
    curveTitle: '连续 3 年存款复利增长曲线',
    curveSubtitle: (growth, rate) =>
      `按每年压岁钱与零花钱递增 ${growth}%、存款年利率 ${rate}% 复利测算`,
    legendEndBalance: '年末存款余额（含息）',
    legendCumPrincipal: '累计存入本金',
    yearTick: y => `第 ${y} 年`,
    yearTableTitle: '连续 3 年收支与复利余额明细表',
    colYear: '年份',
    colTotalIncome: '年度总收入',
    colAllowanceSpent: '零花钱支出',
    colSavingsDeposit: '当年储蓄本金',
    colInterestEarned: '当年利息',
    colEndBalance: '年末存款余额',
    strategyTitle: '不同分配比例方案横向对比',
    strategySubtitle: '基于当前收入、零花钱花费比例、利率与增长率，对比三类典型策略',
    strategyNames: {
      conservative: '保守储蓄型',
      balanced: '均衡成长型',
      experience: '体验消费型',
    },
    strategyDesc: {
      conservative: '重长期积累，适合压岁钱占比较高家庭',
      balanced: '兼顾储蓄习惯与合理自主支配体验',
      experience: '增加实践消费预算，适合中高年级练手管理',
    },
    colStrategy: '方案类型',
    colRatio: '储蓄/消费/公益',
    colY1Savings: '首年储蓄本金',
    colY1Balance: '第 1 年末余额',
    colY3Balance: '第 3 年末余额',
    colY3Interest: '3 年累计利息',
    colDelta: '第 3 年末差额 vs 当前',
    colAction: '操作',
    applyStrategyBtn: '应用此比例',
    currentBadge: '当前一致',
    tipsTitle: stageName => `${stageName}阶段 · 财商培养小提示`,
    tipsPrincipleLabel: '核心教育重心',
    tipsPrinciple: {
      preschool: '建立“钱从哪来、需要等待和取舍”的具象概念，家长代管为主、透明记账为辅。',
      primary: '用“三分法透明罐/电子账本”练习预算规划，区分“想要”与“需要”，体会攒钱成就感。',
      middle: '引入真实银行账户、复利概念与公益决策，让孩子独立管理季度/年度大额预算并复盘。',
    },
    tipsItems: {
      preschool: [
        '使用 3 个透明储蓄罐贴上“存起来 / 买玩具 / 帮别人”标签，让孩子亲手放入纸币或硬币。',
        '零花钱按周或按小额发放，每次购物前只设定 1 个小目标，避免抽象数字灌输。',
        '压岁钱大额部分由家长代存专属账户，带孩子去银行或看账单截图，告知钱没有“消失”。',
        '公益金可用于购买绘本捐给社区图书馆或给流浪小动物买粮，培养同理心。',
      ],
      primary: [
        '开学前和孩子一起把压岁钱按三分法写进家庭合约，让孩子拥有消费基金的决定权与责任感。',
        '建立“72 小时冷静期”清单：想买超过单周零花钱的物品先记下来，3 天后再决定是否动用愿望基金。',
        '每年年底一起核对利息到账，直观感受“本金越多、利息越多”的复利效果。',
        '鼓励用公益基金参与校园义卖、旧物捐赠或线上助学，学会评估善款去向。',
      ],
      middle: [
        '可把零花钱按月甚至按学期包干，涵盖文具、社交与兴趣支出，超支不额外补贴以建立边界感。',
        '带孩子对比活期、定期存款与国债利率，理解通胀、流动性与收益率的关系。',
        '让孩子独立规划 3 年期的中等目标（如夏令营、电脑设备或升学旅行基金），自己跟踪进度。',
        '引导关注社会议题，让公益金真正由孩子自主挑选项目并总结捐赠反馈。',
      ],
    },
    disclaimer:
      '提示：本工具基于您输入的参数按年复利与固定递增假设进行估算，未考虑税费、存款利率波动及临时大额支出。测算结果仅供参考，不构成专业财务或法律建议。',
    reportHeader: '【孩子压岁钱与零花钱年度理财规划摘要】',
    reportSummaryLine: (kids, stage, income, allocatable, y1Bal, y3Bal) =>
      `孩子数：${kids} 个（${stage}） | 年度总收入：${income} | 年度可分配结余：${allocatable} | 第 1 年末余额：${y1Bal} | 第 3 年末余额：${y3Bal}`,
  },
  'en-US': {
    presetsTitle: 'Family Presets',
    presetLabels: {
      primary_single_balanced: {
        title: 'Primary · Balanced',
        subtitle: '1 child · 4,000 + 200/mo · 50/35/15',
      },
      preschool_conservative: {
        title: 'Preschool · Saver',
        subtitle: '1 child · 6,000 + 50/mo · 70/20/10',
      },
      two_kids_primary_middle: {
        title: '2 Kids · Upper Grade',
        subtitle: '2 kids · 3,500 + 300/mo · 50/35/15',
      },
      middle_experience: {
        title: 'Middle · Experience',
        subtitle: '1 child · 5,000 + 500/mo · 30/55/15',
      },
    },
    resetBtn: 'Reset',
    zeroBtn: 'Zero Income',
    copyReport: 'Copy Summary',
    basicInputTitle: 'Income & Child Inputs',
    childCountLabel: 'Number of Children',
    childCountUnit: 'child(ren)',
    ageStageLabel: 'Age Stage',
    ageStageNames: {
      preschool: 'Preschool',
      primary: 'Primary School',
      middle: 'Middle/High School',
    },
    ageStageRange: {
      preschool: 'Ages 3–6',
      primary: 'Ages 7–12',
      middle: 'Ages 13–18',
    },
    applyAgeRatioBtn: (s, sp, c) => `Apply stage-recommended ratio (${s}/${sp}/${c})`,
    luckyMoneyLabel: 'Annual Lucky Money per Child',
    luckyMoneyHint: `0 – ${MAX_LUCKY_MONEY_PER_CHILD.toLocaleString()} / year`,
    monthlyAllowanceLabel: 'Monthly Allowance per Child',
    monthlyAllowanceHint: `0 – ${MAX_MONTHLY_ALLOWANCE_PER_CHILD.toLocaleString()} / month`,
    spendRatioLabel: 'Actual Monthly Allowance Spend Ratio',
    spendRatioHint: 'Unspent allowance carries over into the 3-jar allocation pool with lucky money',
    allocationTitle: '3-Way Allocation Ratio (Must Sum to 100%)',
    allocationHint: 'Splits annual net allocatable funds (lucky money + unspent allowance)',
    savingsLabel: 'Savings (%)',
    spendingLabel: 'Spending (%)',
    charityLabel: 'Charity (%)',
    allocationSumLabel: sum => `Current total: ${sum}%`,
    allocationSumOk: 'Sum equals 100%',
    allocationSumInvalid: sum => `Sum is ${sum}% (must equal 100% to calculate)`,
    fixAllocationBtn: 'Auto-balance Savings to 100%',
    interestRateLabel: 'Annual Savings Interest Rate',
    interestRateHint: `${MIN_INTEREST_RATE_PCT}% – ${MAX_INTEREST_RATE_PCT}%`,
    growthRateLabel: 'Annual Lucky Money & Allowance Growth Rate',
    growthRateHint: `For 3-year projection curve (${MIN_GROWTH_RATE_PCT}% – ${MAX_GROWTH_RATE_PCT}%)`,
    errors: {
      empty_child_count: 'Please enter the number of children (1–3).',
      invalid_child_count: 'Invalid child count. Enter an integer from 1 to 3.',
      child_count_out_of_range: 'Number of children must be an integer between 1 and 3.',
      empty_lucky_money: 'Please enter annual lucky money per child.',
      invalid_lucky_money: 'Invalid lucky money amount.',
      lucky_money_out_of_range: `Annual lucky money per child must be between 0 and ${MAX_LUCKY_MONEY_PER_CHILD.toLocaleString()}.`,
      empty_monthly_allowance: 'Please enter monthly allowance per child.',
      invalid_monthly_allowance: 'Invalid monthly allowance amount.',
      monthly_allowance_out_of_range: `Monthly allowance per child must be between 0 and ${MAX_MONTHLY_ALLOWANCE_PER_CHILD.toLocaleString()}.`,
      empty_allowance_spend_ratio: 'Please enter the actual allowance spend ratio.',
      invalid_allowance_spend_ratio: 'Invalid allowance spend ratio.',
      allowance_spend_ratio_out_of_range: 'Allowance spend ratio must be between 0% and 100%.',
      empty_allocation: 'Please fill in Savings, Spending, and Charity percentages.',
      invalid_allocation: 'Allocation percentages must be valid numbers.',
      allocation_out_of_range: 'Each allocation percentage must be between 0% and 100%.',
      allocation_sum_not_100: 'Savings + Spending + Charity must sum to exactly 100%. Please adjust the split.',
      empty_interest_rate: 'Please enter an annual savings interest rate.',
      invalid_interest_rate: 'Invalid annual interest rate.',
      interest_rate_out_of_range: `Annual interest rate must be between ${MIN_INTEREST_RATE_PCT}% and ${MAX_INTEREST_RATE_PCT}%.`,
      empty_growth_rate: 'Please enter an annual income growth rate.',
      invalid_growth_rate: 'Invalid annual income growth rate.',
      growth_rate_out_of_range: `Annual growth rate must be between ${MIN_GROWTH_RATE_PCT}% and ${MAX_GROWTH_RATE_PCT}%.`,
    },
    kpiIncomeTitle: 'Annual Total Income',
    kpiIncomeSub: (lucky, allowance, perChild) =>
      `Lucky money ${lucky} + Allowance ${allowance} (${perChild}/child)`,
    kpiAllocatableTitle: 'Net Allocatable Surplus',
    kpiAllocatableSub: (spent, ratioPct) =>
      `After allowance spend ${spent} (${ratioPct}% spent)`,
    kpiYear1SavingsTitle: 'Year 1 Savings Principal',
    kpiYear1SavingsSub: (wish, charity) =>
      `Spending jar ${wish} · Charity jar ${charity}`,
    kpiYear1BalanceTitle: 'Year 1 Ending Balance',
    kpiYear1BalanceSub: (interest, rate, y3) =>
      `Incl. ${interest} interest (${rate}%) · Year 3: ${y3}`,
    zeroIncomeBannerTitle: 'Annual Income Is Currently 0',
    zeroIncomeBannerDesc:
      'Both lucky money and monthly allowance are 0, so all allocations, balances, and 3-year projections remain 0. Enter any income to generate a full plan.',
    breakdownTitle: '3-Way Allocation & Cashflow Breakdown',
    breakdownSubtitle: 'Total Annual Income = Allowance Spent + 3-Way Pool (Savings / Spending / Charity)',
    donutCenterLabel: 'Total Income',
    colJar: 'Bucket / Purpose',
    colShareOfAllocatable: '% of Pool',
    colShareOfIncome: '% of Income',
    colAmount: 'Annual Amount',
    jarSavings: 'Savings Jar (Long-term)',
    jarSpending: 'Spending / Wish Jar',
    jarCharity: 'Charity / Giving Jar',
    jarAllowanceSpent: 'Monthly Allowance Spent',
    waterfallNote: total => `All 4 buckets sum to Total Annual Income (${total})`,
    curveTitle: '3-Year Compound Savings Growth Curve',
    curveSubtitle: (growth, rate) =>
      `Assumes ${growth}% annual income growth and ${rate}% annual compound interest`,
    legendEndBalance: 'Year-End Balance (with Interest)',
    legendCumPrincipal: 'Cumulative Principal Deposited',
    yearTick: y => `Year ${y}`,
    yearTableTitle: '3-Year Projection & Compound Interest Schedule',
    colYear: 'Year',
    colTotalIncome: 'Total Income',
    colAllowanceSpent: 'Allowance Spent',
    colSavingsDeposit: 'Savings Deposit',
    colInterestEarned: 'Interest',
    colEndBalance: 'Year-End Balance',
    strategyTitle: 'Allocation Strategy Comparison',
    strategySubtitle: 'Side-by-side comparison using your current income, spend ratio, interest, and growth rate',
    strategyNames: {
      conservative: 'Conservative Saver',
      balanced: 'Balanced Growth',
      experience: 'Experience-Focused',
    },
    strategyDesc: {
      conservative: 'Prioritizes long-term compounding for large lucky money',
      balanced: 'Balances saving discipline with everyday choices',
      experience: 'Larger discretionary budget for older kids to practice',
    },
    colStrategy: 'Strategy',
    colRatio: 'Save / Spend / Give',
    colY1Savings: 'Year 1 Deposit',
    colY1Balance: 'Year 1 Balance',
    colY3Balance: 'Year 3 Balance',
    colY3Interest: '3-Yr Interest',
    colDelta: 'Yr 3 Diff vs Current',
    colAction: 'Action',
    applyStrategyBtn: 'Apply',
    currentBadge: 'Active',
    tipsTitle: stageName => `${stageName} · Financial Literacy Tips`,
    tipsPrincipleLabel: 'Core Focus',
    tipsPrinciple: {
      preschool: 'Build concrete awareness of waiting, choosing, and where money comes from using visible jars.',
      primary: 'Practice 3-jar budgeting, distinguish needs vs. wants, and experience saving toward a clear goal.',
      middle: 'Introduce real bank accounts, compound interest, and independent seasonal/annual budgeting.',
    },
    tipsItems: {
      preschool: [
        'Use 3 clear jars labeled Save, Spend, and Share so young kids can physically see money grow.',
        'Keep allowance small and weekly, focusing on one simple goal at a time.',
        'Show kids bank statements or deposits for large lucky money gifts so they trust it is still theirs.',
        'Use the charity jar for tangible kindness like donating books or pet food.',
      ],
      primary: [
        'Co-sign a simple New Year money plan together so kids own both their choices and trade-offs.',
        'Try a 72-hour cooling-off list for impulse buys before tapping into the wish/spending jar.',
        'Review year-end interest together so kids witness how savings earn extra money on their own.',
        'Let them choose a school charity drive or community project for the giving jar.',
      ],
      middle: [
        'Shift toward monthly or term-based allowance covering hobbies and outings without mid-month bailouts.',
        'Compare demand deposits, CDs, and treasury bonds together to explain yield, inflation, and liquidity.',
        'Encourage planning a 3-year goal (summer camp, laptop, or travel fund) and tracking milestones.',
        'Have teens research charities or social causes and review the impact of their annual giving.',
      ],
    },
    disclaimer:
      'Note: Estimates assume annual compounding and a fixed annual growth rate without taxes or rate changes. Results are for reference only and do not constitute financial advice.',
    reportHeader: '[Kids Lucky Money & Allowance Annual Plan Summary]',
    reportSummaryLine: (kids, stage, income, allocatable, y1Bal, y3Bal) =>
      `Children: ${kids} (${stage}) | Annual Income: ${income} | Allocatable Pool: ${allocatable} | Yr 1 Balance: ${y1Bal} | Yr 3 Balance: ${y3Bal}`,
  },
  'ja-JP': {
    presetsTitle: 'プリセット設定',
    presetLabels: {
      primary_single_balanced: {
        title: '小学生・バランス型',
        subtitle: '1人 · お年玉 4,000 + 月200 · 50/35/15',
      },
      preschool_conservative: {
        title: '未就学児・貯蓄重視',
        subtitle: '1人 · お年玉 6,000 + 月50 · 70/20/10',
      },
      two_kids_primary_middle: {
        title: '2人きょうだい・中高学年',
        subtitle: '2人 · お年玉 3,500 + 月300 · 50/35/15',
      },
      middle_experience: {
        title: '中高生・体験重視',
        subtitle: '1人 · お年玉 5,000 + 月500 · 30/55/15',
      },
    },
    resetBtn: '初期値に戻す',
    zeroBtn: '収入ゼロ確認',
    copyReport: '要約をコピー',
    basicInputTitle: '収入・お子様の基本設定',
    childCountLabel: 'お子様の人数',
    childCountUnit: '人',
    ageStageLabel: '年齢区分',
    ageStageNames: {
      preschool: '未就学児',
      primary: '小学生',
      middle: '中高生',
    },
    ageStageRange: {
      preschool: '3〜6歳',
      primary: '7〜12歳',
      middle: '13〜18歳',
    },
    applyAgeRatioBtn: (s, sp, c) => `この年齢の推奨比率を適用（${s}/${sp}/${c}）`,
    luckyMoneyLabel: '1人あたり年間お年玉総額',
    luckyMoneyHint: `0 – ${MAX_LUCKY_MONEY_PER_CHILD.toLocaleString()} / 年`,
    monthlyAllowanceLabel: '1人あたり毎月のお小遣い',
    monthlyAllowanceHint: `0 – ${MAX_MONTHLY_ALLOWANCE_PER_CHILD.toLocaleString()} / 月`,
    spendRatioLabel: '毎月のお小遣いの実消費割合',
    spendRatioHint: '使い残したお小遣いはお年玉と合算して3分割プランに入ります',
    allocationTitle: '3分割配分比率（合計 100% 必須）',
    allocationHint: 'お年玉＋お小遣い残高の配分可能資金を「貯蓄・消費・寄付」に配分',
    savingsLabel: '貯蓄 (%)',
    spendingLabel: '消費・目標 (%)',
    charityLabel: '寄付・社会貢献 (%)',
    allocationSumLabel: sum => `現在の合計：${sum}%`,
    allocationSumOk: '合計 100%（有効）',
    allocationSumInvalid: sum => `現在の合計は ${sum}% です（100% にしてください）`,
    fixAllocationBtn: '貯蓄枠で 100% に自動調整',
    interestRateLabel: '年間預金金利',
    interestRateHint: `${MIN_INTEREST_RATE_PCT}% – ${MAX_INTEREST_RATE_PCT}%`,
    growthRateLabel: 'お年玉・お小遣いの年間増加率',
    growthRateHint: `3年間の推移グラフ用（${MIN_GROWTH_RATE_PCT}% – ${MAX_GROWTH_RATE_PCT}%）`,
    errors: {
      empty_child_count: 'お子様の人数（1〜3）を入力してください。',
      invalid_child_count: '人数の形式が無効です。1〜3の整数を入力してください。',
      child_count_out_of_range: 'お子様の人数は 1〜3 の整数で指定してください。',
      empty_lucky_money: '1人あたり年間お年玉総額を入力してください。',
      invalid_lucky_money: 'お年玉金額の形式が無効です。',
      lucky_money_out_of_range: `年間お年玉は 0〜${MAX_LUCKY_MONEY_PER_CHILD.toLocaleString()} の範囲で入力してください。`,
      empty_monthly_allowance: '1人あたり毎月のお小遣いを入力してください。',
      invalid_monthly_allowance: 'お小遣い金額の形式が無効です。',
      monthly_allowance_out_of_range: `毎月のお小遣いは 0〜${MAX_MONTHLY_ALLOWANCE_PER_CHILD.toLocaleString()} の範囲で入力してください。`,
      empty_allowance_spend_ratio: 'お小遣いの実消費割合を入力してください。',
      invalid_allowance_spend_ratio: '消費割合の形式が無効です。',
      allowance_spend_ratio_out_of_range: 'お小遣いの実消費割合は 0%〜100% の範囲で入力してください。',
      empty_allocation: '貯蓄・消費・寄付の3つの比率をすべて入力してください。',
      invalid_allocation: '配分比率は有効な数値で入力してください。',
      allocation_out_of_range: '各項目の比率は 0%〜100% の範囲で入力してください。',
      allocation_sum_not_100: '貯蓄・消費・寄付の合計が 100% になるよう調整してください。',
      empty_interest_rate: '年間預金金利を入力してください。',
      invalid_interest_rate: '金利の形式が無効です。',
      interest_rate_out_of_range: `預金金利は ${MIN_INTEREST_RATE_PCT}%〜${MAX_INTEREST_RATE_PCT}% の範囲で入力してください。`,
      empty_growth_rate: '年間増加率を入力してください。',
      invalid_growth_rate: '年間増加率の形式が無効です。',
      growth_rate_out_of_range: `年間増加率は ${MIN_GROWTH_RATE_PCT}%〜${MAX_GROWTH_RATE_PCT}% の範囲で入力してください。`,
    },
    kpiIncomeTitle: '年間総収入（全員合計）',
    kpiIncomeSub: (lucky, allowance, perChild) =>
      `お年玉 ${lucky} + お小遣い ${allowance}（1人あたり ${perChild}）`,
    kpiAllocatableTitle: '配分可能残高',
    kpiAllocatableSub: (spent, ratioPct) =>
      `お小遣い実支出 ${spent} 控除後（消費率 ${ratioPct}%）`,
    kpiYear1SavingsTitle: '初年度の貯蓄元本',
    kpiYear1SavingsSub: (wish, charity) =>
      `消費目標枠 ${wish} · 寄付枠 ${charity}`,
    kpiYear1BalanceTitle: '1年目の年末残高',
    kpiYear1BalanceSub: (interest, rate, y3) =>
      `利息 ${interest} 含む（年利 ${rate}%）· 3年目末 ${y3}`,
    zeroIncomeBannerTitle: '年間総収入が 0 です',
    zeroIncomeBannerDesc:
      'お年玉とお小遣いがともに 0 のため、各配分額・残高・3年推移はすべて 0 になります。金額を入力すると試算が表示されます。',
    breakdownTitle: '3分割配分と資金使途の内訳',
    breakdownSubtitle: '年間総収入 = お小遣い日常支出 + 3分割配分（貯蓄 / 消費目標 / 寄付）',
    donutCenterLabel: '年間総収入',
    colJar: '資金枠 / 用途',
    colShareOfAllocatable: '配分残高比',
    colShareOfIncome: '総収入比',
    colAmount: '年間金額',
    jarSavings: '貯蓄口座（将来向け積立）',
    jarSpending: '消費・目標枠（大きな買い物・体験）',
    jarCharity: '寄付・社会貢献枠',
    jarAllowanceSpent: '毎月のお小遣い実支出',
    waterfallNote: total => `4項目の合計 ＝ 年間総収入 ${total}`,
    curveTitle: '3年間の貯蓄複利成長カーブ',
    curveSubtitle: (growth, rate) =>
      `収入年増率 ${growth}%・預金年利 ${rate}%（年1回複利）で試算`,
    legendEndBalance: '年末残高（利息込み）',
    legendCumPrincipal: '累計貯蓄元本',
    yearTick: y => `${y}年目`,
    yearTableTitle: '3年間の収支・複利残高一覧表',
    colYear: '年次',
    colTotalIncome: '年間総収入',
    colAllowanceSpent: 'お小遣い支出',
    colSavingsDeposit: '年間貯蓄額',
    colInterestEarned: '年間利息',
    colEndBalance: '年末残高',
    strategyTitle: '配分プラン横並び比較',
    strategySubtitle: '現在の収入・消費率・金利・増加率を基準に 3 つの代表プランを比較',
    strategyNames: {
      conservative: '堅実貯蓄型',
      balanced: 'バランス型',
      experience: '体験消費型',
    },
    strategyDesc: {
      conservative: 'お年玉の割合が高いご家庭向けの長期積立重視',
      balanced: '貯蓄習慣と自主的なお買い物体験の両立',
      experience: '中高学年向けに実践的な予算管理枠を拡大',
    },
    colStrategy: 'プラン',
    colRatio: '貯蓄/消費/寄付',
    colY1Savings: '1年目貯蓄',
    colY1Balance: '1年目末残高',
    colY3Balance: '3年目末残高',
    colY3Interest: '3年累計利息',
    colDelta: '現在との3年目差額',
    colAction: '操作',
    applyStrategyBtn: '適用',
    currentBadge: '適用中',
    tipsTitle: stageName => `${stageName}向け・金融リテラシーのヒント`,
    tipsPrincipleLabel: '育成のポイント',
    tipsPrinciple: {
      preschool: '「お金には限りがあり、待つ・選ぶ必要がある」感覚を、透明な貯金箱で視覚的に伝えます。',
      primary: '3分割ルールで「欲しいもの」と「必要なもの」を区別し、目標貯蓄の達成感を育てます。',
      middle: '銀行口座や複利の仕組み、社会貢献の意思決定まで含め、季節・年単位の予算管理を任せます。',
    },
    tipsItems: {
      preschool: [
        '「ためる・つかう・わける」の3つの透明な箱を用意し、実際に現金を入れる体験を作ります。',
        'お小遣いは少額・週単位にして、1つだけの小さな目標から始めましょう。',
        '親が預かるお年玉は通帳やアプリ画面を見せ、自分の資産として管理されている安心感を伝えます。',
        '寄付枠は絵本の寄贈や保護動物の支援など、結果が目に見える形にすると共感が深まります。',
      ],
      primary: [
        '年始に親子で配分ルールを話し合い、消費枠の使い道は本人の選択と責任に任せます。',
        '衝動買いを防ぐ「72時間ルール」を導入し、3日待っても欲しければ目標枠から購入します。',
        '年末に利息の増加を一緒に確認し、元本が増えると利息も増える複利を実感させましょう。',
        '学校や地域の募金・チャリティバザーなどを選び、使われ方を親子で振り返ります。',
      ],
      middle: [
        'お小遣いを月単位・学期単位の一括管理にし、予算超過時は翌月調整するルールで自己管理を促します。',
        '普通預金・定期預金・国債などの金利差を比べ、インフレと実質利回りを一緒に学びます。',
        'サマーキャンプやPC購入など3年先の中期目標を立て、残高推移を自分で記録させましょう。',
        '寄付先を本人が調べて選び、社会的インパクトを言葉でまとめる機会を作ります。',
      ],
    },
    disclaimer:
      'ご注意：本試算は入力された条件に基づく年1回複利・固定増加率のシミュレーションであり、税金や金利変動、臨時支出は含まれません。結果は参考用であり、専門的な金融アドバイスではありません。',
    reportHeader: '【お年玉・お小遣い 年間マネープラン要約】',
    reportSummaryLine: (kids, stage, income, allocatable, y1Bal, y3Bal) =>
      `人数：${kids}人（${stage}） | 年間総収入：${income} | 配分可能残高：${allocatable} | 1年目末残高：${y1Bal} | 3年目末残高：${y3Bal}`,
  },
}

function ThreeYearCurveChart({
  projection,
  yearTick,
  legendEndBalance,
  legendCumPrincipal,
}: {
  projection: YearlyGrowthPoint[]
  yearTick: (y: number) => string
  legendEndBalance: string
  legendCumPrincipal: string
}) {
  const width = 560
  const height = 220
  const padLeft = 56
  const padRight = 28
  const padTop = 24
  const padBottom = 36
  const plotW = width - padLeft - padRight
  const plotH = height - padTop - padBottom

  const maxVal = Math.max(
    100,
    ...projection.map(p => Math.max(p.closingBalance, p.cumulativePrincipal))
  )
  const yMax = maxVal * 1.15

  const getX = (index: number) =>
    padLeft + (index / Math.max(1, projection.length - 1)) * plotW
  const getY = (val: number) => padTop + plotH - (val / yMax) * plotH

  const balancePoints = projection.map((p, idx) => ({
    x: getX(idx),
    y: getY(p.closingBalance),
    val: p.closingBalance,
    year: p.year,
  }))

  const principalPoints = projection.map((p, idx) => ({
    x: getX(idx),
    y: getY(p.cumulativePrincipal),
    val: p.cumulativePrincipal,
    year: p.year,
  }))

  const balancePath = balancePoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ')

  const areaPath =
    balancePoints.length > 0
      ? `${balancePath} L ${balancePoints[balancePoints.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${balancePoints[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : ''

  const principalPath = principalPoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ')

  const yTicks = [0, 0.25, 0.5, 0.75, 1]

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-4 text-xs text-gray-600 dark:text-gray-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4 h-0.5 bg-emerald-500 inline-block" />
          {legendEndBalance}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4 h-0.5 border-t-2 border-dashed border-amber-500 inline-block" />
          {legendCumPrincipal}
        </span>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label={legendEndBalance}
      >
        <defs>
          <linearGradient id="luckyMoneyAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {yTicks.map(ratio => {
          const val = yMax * ratio
          const y = getY(val)
          return (
            <g key={ratio}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="currentColor"
                strokeDasharray="3 3"
                className="text-gray-200 dark:text-gray-800"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                className="text-[10px] fill-gray-400 dark:fill-gray-500 font-mono"
              >
                {formatCompactMoney(val)}
              </text>
            </g>
          )
        })}

        {areaPath && <path d={areaPath} fill="url(#luckyMoneyAreaGrad)" />}

        <path
          d={principalPath}
          fill="none"
          stroke="#f59e0b"
          strokeWidth="2.2"
          strokeDasharray="5 4"
        />
        <path d={balancePath} fill="none" stroke="#10b981" strokeWidth="2.8" />

        {principalPoints.map(pt => (
          <circle
            key={`p-${pt.year}`}
            cx={pt.x}
            cy={pt.y}
            r="3.5"
            fill="#f59e0b"
          />
        ))}

        {balancePoints.map(pt => (
          <g key={`b-${pt.year}`}>
            <circle
              cx={pt.x}
              cy={pt.y}
              r="4.5"
              fill="#10b981"
              stroke="white"
              strokeWidth="1.5"
            />
            <text
              x={pt.x}
              y={Math.max(12, pt.y - 10)}
              textAnchor="middle"
              className="text-[10px] font-semibold font-mono fill-emerald-700 dark:fill-emerald-300"
            >
              {formatCompactMoney(pt.val)}
            </text>
            <text
              x={pt.x}
              y={padTop + plotH + 18}
              textAnchor="middle"
              className="text-[11px] fill-gray-600 dark:fill-gray-400 font-medium"
            >
              {yearTick(pt.year)}
            </text>
          </g>
        ))}
      </svg>
    </div>
  )
}

function buildReportText(result: LuckyMoneyPlannerResult, ui: UiCopy): string {
  const stageName = ui.ageStageNames[result.input.ageStage]
  const lines = [
    ui.reportHeader,
    ui.reportSummaryLine(
      result.input.childCount,
      stageName,
      formatMoney(result.annualTotalIncome),
      formatMoney(result.annualNetAllocatable),
      formatMoney(result.year1EndBalance),
      formatMoney(result.year3EndBalance)
    ),
    `${ui.jarSavings} (${result.input.savingsPct}%): ${formatMoney(result.breakdown.savingsAmount)}`,
    `${ui.jarSpending} (${result.input.spendingPct}%): ${formatMoney(result.breakdown.spendingAmount)}`,
    `${ui.jarCharity} (${result.input.charityPct}%): ${formatMoney(result.breakdown.charityAmount)}`,
    `${ui.jarAllowanceSpent} (${result.input.allowanceSpendRatioPct}%): ${formatMoney(result.annualAllowanceSpent)}`,
    ...result.threeYearProjection.map(
      p =>
        `${ui.yearTick(p.year)}: ${ui.colSavingsDeposit} ${formatMoney(p.savingsDeposit)} | ${ui.colInterestEarned} ${formatMoney(p.interestEarned)} | ${ui.colEndBalance} ${formatMoney(p.closingBalance)}`
    ),
  ]
  return lines.join('\n')
}

export default function KidsLuckyMoneyAllowancePlanner() {
  const { language } = useI18n()
  const ui = UI_COPY[language] ?? UI_COPY['zh-CN']

  const [raw, setRaw] = useState<LuckyMoneyPlannerRawInput>(() =>
    presetToRaw(DEFAULT_PRESET)
  )

  const parsed = useMemo(() => parseAndCalculateLuckyMoneyPlan(raw), [raw])

  const liveRatioSum = useMemo(() => {
    const s = Number(raw.savingsPct)
    const sp = Number(raw.spendingPct)
    const c = Number(raw.charityPct)
    if (!Number.isFinite(s) || !Number.isFinite(sp) || !Number.isFinite(c)) {
      return null
    }
    return Math.round((s + sp + c + Number.EPSILON) * 100) / 100
  }, [raw.savingsPct, raw.spendingPct, raw.charityPct])

  const ratioSumValid =
    liveRatioSum !== null && Math.abs(liveRatioSum - 100) <= 0.01

  const updateField = <K extends keyof LuckyMoneyPlannerRawInput>(
    key: K,
    value: LuckyMoneyPlannerRawInput[K]
  ) => {
    setRaw(prev => ({ ...prev, [key]: value }))
  }

  const applyPreset = (preset: LuckyMoneyScenarioPreset) => {
    setRaw(presetToRaw(preset))
  }

  const applyZeroIncome = () => {
    setRaw(prev => ({
      ...prev,
      annualLuckyMoneyPerChild: '0',
      monthlyAllowancePerChild: '0',
    }))
  }

  const applyRatio = (savingsPct: number, spendingPct: number, charityPct: number) => {
    setRaw(prev => ({
      ...prev,
      savingsPct: String(savingsPct),
      spendingPct: String(spendingPct),
      charityPct: String(charityPct),
    }))
  }

  const autoFixSavingsTo100 = () => {
    const sp = Number(raw.spendingPct)
    const c = Number(raw.charityPct)
    if (Number.isFinite(sp) && Number.isFinite(c) && sp >= 0 && c >= 0 && sp + c <= 100) {
      const s = Math.round((100 - sp - c + Number.EPSILON) * 100) / 100
      setRaw(prev => ({ ...prev, savingsPct: String(s) }))
      return
    }
    const rec = AGE_STAGE_GUIDANCE[raw.ageStage].recommendedRatio
    applyRatio(rec.savingsPct, rec.spendingPct, rec.charityPct)
  }

  const ageGuidance = AGE_STAGE_GUIDANCE[raw.ageStage]

  const reportText = useMemo(() => {
    if (!parsed.ok || !parsed.result) return ''
    return buildReportText(parsed.result, ui)
  }, [parsed, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Presets & Actions */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.presetsTitle}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={applyZeroIncome}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                {ui.zeroBtn}
              </button>
              <button
                type="button"
                onClick={() => applyPreset(DEFAULT_PRESET)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {ui.resetBtn}
              </button>
              {reportText && (
                <CopyButton text={reportText} label={ui.copyReport} />
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {LUCKY_MONEY_SCENARIO_PRESETS.map(p => {
              const label = ui.presetLabels[p.id]
              const isActive =
                raw.childCount === String(p.childCount) &&
                raw.annualLuckyMoneyPerChild === String(p.annualLuckyMoneyPerChild) &&
                raw.monthlyAllowancePerChild === String(p.monthlyAllowancePerChild) &&
                raw.savingsPct === String(p.savingsPct) &&
                raw.spendingPct === String(p.spendingPct) &&
                raw.charityPct === String(p.charityPct) &&
                raw.ageStage === p.ageStage
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p)}
                  className={`text-left px-3 py-2.5 rounded-lg border transition-colors ${
                    isActive
                      ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300'
                      : 'border-gray-200 dark:border-gray-800 hover:border-brand-300 dark:hover:border-brand-700 bg-gray-50/50 dark:bg-gray-900/40'
                  }`}
                >
                  <div className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                    {label.title}
                  </div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                    {label.subtitle}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Inputs */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Child & Income Inputs */}
          <div className="lg:col-span-6 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-5">
            <div className="flex items-center gap-2">
              <Gift className="w-4 h-4 text-rose-500" />
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.basicInputTitle}
              </h2>
            </div>

            {/* Child Count & Age Stage */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                  {ui.childCountLabel}
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3].map(n => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => updateField('childCount', String(n))}
                      className={`flex-1 py-2 rounded-lg border text-xs font-semibold transition-colors ${
                        raw.childCount === String(n)
                          ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                          : 'border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                  <input
                    type="number"
                    min={MIN_CHILD_COUNT}
                    max={MAX_CHILD_COUNT}
                    step={1}
                    value={raw.childCount}
                    onChange={e => updateField('childCount', e.target.value)}
                    aria-label={ui.childCountLabel}
                    className="w-16 px-2.5 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs font-mono text-center text-gray-900 dark:text-gray-100"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                  {ui.ageStageLabel}
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {AGE_STAGES.map(stage => {
                    const active = raw.ageStage === stage
                    return (
                      <button
                        key={stage}
                        type="button"
                        onClick={() => updateField('ageStage', stage)}
                        className={`px-2 py-1.5 rounded-lg border text-center transition-colors ${
                          active
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                            : 'border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                        }`}
                      >
                        <div className="text-xs font-semibold leading-tight">
                          {ui.ageStageNames[stage]}
                        </div>
                        <div className="text-[10px] text-gray-500 dark:text-gray-400">
                          {ui.ageStageRange[stage]}
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Lucky Money per Child */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  {ui.luckyMoneyLabel}
                </label>
                <span className="text-[11px] text-gray-400">{ui.luckyMoneyHint}</span>
              </div>
              <input
                type="number"
                min={0}
                max={MAX_LUCKY_MONEY_PER_CHILD}
                step={100}
                value={raw.annualLuckyMoneyPerChild}
                onChange={e =>
                  updateField('annualLuckyMoneyPerChild', e.target.value)
                }
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono text-gray-900 dark:text-gray-100"
              />
              <div className="flex flex-wrap gap-1.5">
                {QUICK_LUCKY_MONEY.map(v => (
                  <button
                    key={v}
                    type="button"
                    onClick={() =>
                      updateField('annualLuckyMoneyPerChild', String(v))
                    }
                    className="px-2 py-0.5 rounded border border-gray-200 dark:border-gray-800 text-[11px] font-mono text-gray-600 dark:text-gray-400 hover:border-brand-400"
                  >
                    {v.toLocaleString()}
                  </button>
                ))}
              </div>
            </div>

            {/* Monthly Allowance per Child */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  {ui.monthlyAllowanceLabel}
                </label>
                <span className="text-[11px] text-gray-400">
                  {ui.monthlyAllowanceHint}
                </span>
              </div>
              <input
                type="number"
                min={0}
                max={MAX_MONTHLY_ALLOWANCE_PER_CHILD}
                step={10}
                value={raw.monthlyAllowancePerChild}
                onChange={e =>
                  updateField('monthlyAllowancePerChild', e.target.value)
                }
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono text-gray-900 dark:text-gray-100"
              />
              <div className="flex flex-wrap gap-1.5">
                {QUICK_MONTHLY_ALLOWANCE.map(v => (
                  <button
                    key={v}
                    type="button"
                    onClick={() =>
                      updateField('monthlyAllowancePerChild', String(v))
                    }
                    className="px-2 py-0.5 rounded border border-gray-200 dark:border-gray-800 text-[11px] font-mono text-gray-600 dark:text-gray-400 hover:border-brand-400"
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            {/* Monthly Allowance Spend Ratio */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  {ui.spendRatioLabel}
                </label>
                <span className="text-xs font-mono font-semibold text-brand-600 dark:text-brand-400">
                  {raw.allowanceSpendRatioPct}%
                </span>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={
                    Number.isFinite(Number(raw.allowanceSpendRatioPct))
                      ? Math.min(100, Math.max(0, Number(raw.allowanceSpendRatioPct)))
                      : 0
                  }
                  onChange={e =>
                    updateField('allowanceSpendRatioPct', e.target.value)
                  }
                  className="flex-1 accent-brand-500"
                />
                <input
                  type="number"
                  min={0}
                  max={100}
                  step={1}
                  value={raw.allowanceSpendRatioPct}
                  onChange={e =>
                    updateField('allowanceSpendRatioPct', e.target.value)
                  }
                  aria-label={ui.spendRatioLabel}
                  className="w-20 px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs font-mono text-right text-gray-900 dark:text-gray-100"
                />
              </div>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                {ui.spendRatioHint}
              </p>
            </div>
          </div>

          {/* Right: 3-Way Split & Rates */}
          <div className="lg:col-span-6 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Scale className="w-4 h-4 text-emerald-500" />
                <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {ui.allocationTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={() =>
                  applyRatio(
                    ageGuidance.recommendedRatio.savingsPct,
                    ageGuidance.recommendedRatio.spendingPct,
                    ageGuidance.recommendedRatio.charityPct
                  )
                }
                className="text-[11px] font-medium text-brand-600 dark:text-brand-400 hover:underline"
              >
                {ui.applyAgeRatioBtn(
                  ageGuidance.recommendedRatio.savingsPct,
                  ageGuidance.recommendedRatio.spendingPct,
                  ageGuidance.recommendedRatio.charityPct
                )}
              </button>
            </div>

            <p className="text-xs text-gray-500 dark:text-gray-400 -mt-2">
              {ui.allocationHint}
            </p>

            {/* 3-Way Ratio Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                  <PiggyBank className="w-3.5 h-3.5" />
                  {ui.savingsLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step={1}
                  value={raw.savingsPct}
                  onChange={e => updateField('savingsPct', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-white dark:bg-gray-950 text-sm font-mono text-gray-900 dark:text-gray-100"
                />
              </div>

              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-300">
                  <ShoppingBag className="w-3.5 h-3.5" />
                  {ui.spendingLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step={1}
                  value={raw.spendingPct}
                  onChange={e => updateField('spendingPct', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-amber-200 dark:border-amber-900/60 bg-white dark:bg-gray-950 text-sm font-mono text-gray-900 dark:text-gray-100"
                />
              </div>

              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-medium text-rose-700 dark:text-rose-300">
                  <Heart className="w-3.5 h-3.5" />
                  {ui.charityLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step={1}
                  value={raw.charityPct}
                  onChange={e => updateField('charityPct', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-white dark:bg-gray-950 text-sm font-mono text-gray-900 dark:text-gray-100"
                />
              </div>
            </div>

            {/* Sum validation indicator */}
            <div
              className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs ${
                ratioSumValid
                  ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                  : 'border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300'
              }`}
            >
              <div className="flex items-center gap-2 font-medium">
                {ratioSumValid ? (
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                )}
                <span>
                  {liveRatioSum === null
                    ? ui.errors.invalid_allocation
                    : ratioSumValid
                      ? `${ui.allocationSumLabel(liveRatioSum)} · ${ui.allocationSumOk}`
                      : ui.allocationSumInvalid(liveRatioSum)}
                </span>
              </div>
              {!ratioSumValid && (
                <button
                  type="button"
                  onClick={autoFixSavingsTo100}
                  className="px-2 py-1 rounded bg-rose-600 text-white text-[11px] font-semibold hover:bg-rose-700 transition-colors"
                >
                  {ui.fixAllocationBtn}
                </button>
              )}
            </div>

            {/* Annual Interest Rate */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  {ui.interestRateLabel}
                </label>
                <span className="text-[11px] text-gray-400">
                  {ui.interestRateHint}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={MIN_INTEREST_RATE_PCT}
                  max={MAX_INTEREST_RATE_PCT}
                  step={0.1}
                  value={
                    Number.isFinite(Number(raw.annualInterestRatePct))
                      ? Math.min(
                          MAX_INTEREST_RATE_PCT,
                          Math.max(
                            MIN_INTEREST_RATE_PCT,
                            Number(raw.annualInterestRatePct)
                          )
                        )
                      : 0
                  }
                  onChange={e =>
                    updateField('annualInterestRatePct', e.target.value)
                  }
                  className="flex-1 accent-emerald-500"
                />
                <div className="relative w-24">
                  <input
                    type="number"
                    min={MIN_INTEREST_RATE_PCT}
                    max={MAX_INTEREST_RATE_PCT}
                    step={0.1}
                    value={raw.annualInterestRatePct}
                    onChange={e =>
                      updateField('annualInterestRatePct', e.target.value)
                    }
                    aria-label={ui.interestRateLabel}
                    className="w-full pl-2.5 pr-6 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs font-mono text-right text-gray-900 dark:text-gray-100"
                  />
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                    %
                  </span>
                </div>
              </div>
            </div>

            {/* Annual Income Growth Rate (0-20%) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  {ui.growthRateLabel}
                </label>
                <span className="text-[11px] text-gray-400">
                  {ui.growthRateHint}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={MIN_GROWTH_RATE_PCT}
                  max={MAX_GROWTH_RATE_PCT}
                  step={1}
                  value={
                    Number.isFinite(Number(raw.annualIncomeGrowthPct))
                      ? Math.min(
                          MAX_GROWTH_RATE_PCT,
                          Math.max(
                            MIN_GROWTH_RATE_PCT,
                            Number(raw.annualIncomeGrowthPct)
                          )
                        )
                      : 0
                  }
                  onChange={e =>
                    updateField('annualIncomeGrowthPct', e.target.value)
                  }
                  className="flex-1 accent-brand-500"
                />
                <div className="relative w-24">
                  <input
                    type="number"
                    min={MIN_GROWTH_RATE_PCT}
                    max={MAX_GROWTH_RATE_PCT}
                    step={1}
                    value={raw.annualIncomeGrowthPct}
                    onChange={e =>
                      updateField('annualIncomeGrowthPct', e.target.value)
                    }
                    aria-label={ui.growthRateLabel}
                    className="w-full pl-2.5 pr-6 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs font-mono text-right text-gray-900 dark:text-gray-100"
                  />
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                    %
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Error Alert */}
        {!parsed.ok && parsed.error && (
          <div className="flex items-start gap-3 p-4 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 text-sm">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold">{ui.errors[parsed.error]}</div>
              {parsed.error === 'allocation_sum_not_100' &&
                parsed.allocationSum !== undefined && (
                  <div className="text-xs mt-1">
                    {ui.allocationSumInvalid(parsed.allocationSum)}
                  </div>
                )}
            </div>
          </div>
        )}

        {/* Results */}
        {parsed.ok && parsed.result && (
          <>
            {parsed.result.isZeroIncome && (
              <div className="flex items-start gap-3 p-4 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/25 text-amber-800 dark:text-amber-300 text-xs">
                <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-sm">
                    {ui.zeroIncomeBannerTitle}
                  </div>
                  <p className="mt-0.5 leading-relaxed">
                    {ui.zeroIncomeBannerDesc}
                  </p>
                </div>
              </div>
            )}

            {/* 4 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1">
                <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                  <Coins className="w-3.5 h-3.5 text-amber-500" />
                  <span>{ui.kpiIncomeTitle}</span>
                </div>
                <div className="text-2xl font-extrabold font-mono text-gray-900 dark:text-gray-100">
                  {formatMoney(parsed.result.annualTotalIncome)}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400 leading-snug">
                  {ui.kpiIncomeSub(
                    formatCompactMoney(parsed.result.annualLuckyMoneyTotal),
                    formatCompactMoney(parsed.result.annualAllowanceTotal),
                    formatCompactMoney(parsed.result.perChildAnnualIncome)
                  )}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1">
                <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                  <Wallet className="w-3.5 h-3.5 text-blue-500" />
                  <span>{ui.kpiAllocatableTitle}</span>
                </div>
                <div className="text-2xl font-extrabold font-mono text-gray-900 dark:text-gray-100">
                  {formatMoney(parsed.result.annualNetAllocatable)}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400 leading-snug">
                  {ui.kpiAllocatableSub(
                    formatCompactMoney(parsed.result.annualAllowanceSpent),
                    parsed.result.input.allowanceSpendRatioPct
                  )}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1">
                <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                  <PiggyBank className="w-3.5 h-3.5 text-emerald-500" />
                  <span>{ui.kpiYear1SavingsTitle}</span>
                </div>
                <div className="text-2xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400">
                  {formatMoney(parsed.result.breakdown.savingsAmount)}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400 leading-snug">
                  {ui.kpiYear1SavingsSub(
                    formatCompactMoney(parsed.result.breakdown.spendingAmount),
                    formatCompactMoney(parsed.result.breakdown.charityAmount)
                  )}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1">
                <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                  <TrendingUp className="w-3.5 h-3.5 text-indigo-500" />
                  <span>{ui.kpiYear1BalanceTitle}</span>
                </div>
                <div className="text-2xl font-extrabold font-mono text-indigo-600 dark:text-indigo-400">
                  {formatMoney(parsed.result.year1EndBalance)}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400 leading-snug">
                  {ui.kpiYear1BalanceSub(
                    formatMoney(parsed.result.year1InterestEarned),
                    parsed.result.input.annualInterestRatePct,
                    formatCompactMoney(parsed.result.year3EndBalance)
                  )}
                </div>
              </div>
            </div>

            {/* 3-Way Breakdown Donut + 3-Year Curve */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Breakdown Donut + Table */}
              <div className="lg:col-span-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
                <div>
                  <div className="flex items-center gap-2">
                    <PieChart className="w-4 h-4 text-emerald-500" />
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {ui.breakdownTitle}
                    </h3>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.breakdownSubtitle}
                  </p>
                </div>

                {/* Donut SVG */}
                <div className="flex justify-center">
                  <div className="relative w-40 h-40">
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
                      {!parsed.result.isZeroIncome &&
                        (() => {
                          const segments = [
                            {
                              key: 'savings',
                              pct: parsed.result.breakdown.savingsShareOfIncomePct,
                              color: '#10b981',
                            },
                            {
                              key: 'spending',
                              pct: parsed.result.breakdown.spendingShareOfIncomePct,
                              color: '#f59e0b',
                            },
                            {
                              key: 'charity',
                              pct: parsed.result.breakdown.charityShareOfIncomePct,
                              color: '#f43f5e',
                            },
                            {
                              key: 'allowanceSpent',
                              pct: parsed.result.breakdown.allowanceSpentShareOfIncomePct,
                              color: '#64748b',
                            },
                          ].filter(s => s.pct > 0)

                          const circumference = 2 * Math.PI * 54
                          let offset = 0
                          return segments.map(seg => {
                            const segLen = circumference * (seg.pct / 100)
                            const dashArray = `${segLen} ${Math.max(0, circumference - segLen)}`
                            const dashOffset = -offset
                            offset += segLen
                            return (
                              <circle
                                key={seg.key}
                                cx="70"
                                cy="70"
                                r="54"
                                fill="none"
                                stroke={seg.color}
                                strokeWidth="18"
                                strokeDasharray={dashArray}
                                strokeDashoffset={dashOffset}
                              />
                            )
                          })
                        })()}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
                      <span className="text-[11px] text-gray-500 dark:text-gray-400">
                        {ui.donutCenterLabel}
                      </span>
                      <span className="text-sm font-extrabold font-mono text-gray-900 dark:text-gray-100 mt-0.5">
                        {formatCompactMoney(parsed.result.annualTotalIncome)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 4-Row Breakdown List */}
                <div className="space-y-2">
                  {[
                    {
                      label: ui.jarSavings,
                      dot: 'bg-emerald-500',
                      amount: parsed.result.breakdown.savingsAmount,
                      poolPct: parsed.result.input.savingsPct,
                      incomePct: parsed.result.breakdown.savingsShareOfIncomePct,
                    },
                    {
                      label: ui.jarSpending,
                      dot: 'bg-amber-500',
                      amount: parsed.result.breakdown.spendingAmount,
                      poolPct: parsed.result.input.spendingPct,
                      incomePct: parsed.result.breakdown.spendingShareOfIncomePct,
                    },
                    {
                      label: ui.jarCharity,
                      dot: 'bg-rose-500',
                      amount: parsed.result.breakdown.charityAmount,
                      poolPct: parsed.result.input.charityPct,
                      incomePct: parsed.result.breakdown.charityShareOfIncomePct,
                    },
                    {
                      label: ui.jarAllowanceSpent,
                      dot: 'bg-slate-500',
                      amount: parsed.result.annualAllowanceSpent,
                      poolPct: null as number | null,
                      incomePct:
                        parsed.result.breakdown.allowanceSpentShareOfIncomePct,
                    },
                  ].map(row => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-900/40 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${row.dot}`}
                        />
                        <span className="font-medium text-gray-700 dark:text-gray-300 truncate">
                          {row.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5 font-mono flex-shrink-0">
                        <span className="font-semibold text-gray-900 dark:text-gray-100">
                          {formatMoney(row.amount)}
                        </span>
                        <span className="text-[11px] text-gray-500 dark:text-gray-400 w-16 text-right">
                          {row.poolPct !== null
                            ? `${row.poolPct}%`
                            : `${row.incomePct}%`}
                        </span>
                      </div>
                    </div>
                  ))}
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 pt-1">
                    {ui.waterfallNote(
                      formatMoney(parsed.result.annualTotalIncome)
                    )}
                  </p>
                </div>
              </div>

              {/* 3-Year Compound Growth Curve */}
              <div className="lg:col-span-7 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
                <div>
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-emerald-500" />
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {ui.curveTitle}
                    </h3>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.curveSubtitle(
                      parsed.result.input.annualIncomeGrowthPct,
                      parsed.result.input.annualInterestRatePct
                    )}
                  </p>
                </div>

                <ThreeYearCurveChart
                  projection={parsed.result.threeYearProjection}
                  yearTick={ui.yearTick}
                  legendEndBalance={ui.legendEndBalance}
                  legendCumPrincipal={ui.legendCumPrincipal}
                />

                {/* 3-Year Table */}
                <div>
                  <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    {ui.yearTableTitle}
                  </h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                          <th className="py-2 px-2.5 text-left font-medium">
                            {ui.colYear}
                          </th>
                          <th className="py-2 px-2.5 text-right font-medium">
                            {ui.colTotalIncome}
                          </th>
                          <th className="py-2 px-2.5 text-right font-medium">
                            {ui.colAllowanceSpent}
                          </th>
                          <th className="py-2 px-2.5 text-right font-medium">
                            {ui.colSavingsDeposit}
                          </th>
                          <th className="py-2 px-2.5 text-right font-medium">
                            {ui.colInterestEarned}
                          </th>
                          <th className="py-2 px-2.5 text-right font-medium">
                            {ui.colEndBalance}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                        {parsed.result.threeYearProjection.map(row => (
                          <tr
                            key={row.year}
                            className="hover:bg-gray-50/70 dark:hover:bg-gray-800/40"
                          >
                            <td className="py-2 px-2.5 font-medium text-gray-800 dark:text-gray-200">
                              {ui.yearTick(row.year)}
                            </td>
                            <td className="py-2 px-2.5 text-right font-mono text-gray-700 dark:text-gray-300">
                              {formatMoney(row.totalIncome)}
                            </td>
                            <td className="py-2 px-2.5 text-right font-mono text-gray-500 dark:text-gray-400">
                              {formatMoney(row.allowanceSpent)}
                            </td>
                            <td className="py-2 px-2.5 text-right font-mono text-gray-900 dark:text-gray-100">
                              {formatMoney(row.savingsDeposit)}
                            </td>
                            <td className="py-2 px-2.5 text-right font-mono text-emerald-600 dark:text-emerald-400">
                              +{formatMoney(row.interestEarned)}
                            </td>
                            <td className="py-2 px-2.5 text-right font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                              {formatMoney(row.closingBalance)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>

            {/* Strategy Horizontal Comparison */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
              <div>
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-indigo-500" />
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {ui.strategyTitle}
                  </h3>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.strategySubtitle}
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                      <th className="py-2.5 px-3 text-left font-medium">
                        {ui.colStrategy}
                      </th>
                      <th className="py-2.5 px-3 text-center font-medium">
                        {ui.colRatio}
                      </th>
                      <th className="py-2.5 px-3 text-right font-medium">
                        {ui.colY1Savings}
                      </th>
                      <th className="py-2.5 px-3 text-right font-medium">
                        {ui.colY1Balance}
                      </th>
                      <th className="py-2.5 px-3 text-right font-medium">
                        {ui.colY3Balance}
                      </th>
                      <th className="py-2.5 px-3 text-right font-medium">
                        {ui.colY3Interest}
                      </th>
                      <th className="py-2.5 px-3 text-right font-medium">
                        {ui.colDelta}
                      </th>
                      <th className="py-2.5 px-3 text-right font-medium">
                        {ui.colAction}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {parsed.result.strategyComparisons.map(item => {
                      const isSame =
                        Math.abs(
                          item.ratio.savingsPct - parsed.result.input.savingsPct
                        ) < 0.01 &&
                        Math.abs(
                          item.ratio.spendingPct -
                            parsed.result.input.spendingPct
                        ) < 0.01 &&
                        Math.abs(
                          item.ratio.charityPct - parsed.result.input.charityPct
                        ) < 0.01
                      return (
                        <tr
                          key={item.key}
                          className={
                            isSame
                              ? 'bg-brand-50/50 dark:bg-brand-950/20'
                              : 'hover:bg-gray-50/70 dark:hover:bg-gray-800/40'
                          }
                        >
                          <td className="py-2.5 px-3">
                            <div className="font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                              <span>{ui.strategyNames[item.key]}</span>
                              {isSame && (
                                <span className="px-1.5 py-0.5 rounded bg-brand-100 dark:bg-brand-900/50 text-brand-700 dark:text-brand-300 text-[10px]">
                                  {ui.currentBadge}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-gray-500 dark:text-gray-400">
                              {ui.strategyDesc[item.key]}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-center font-mono text-gray-700 dark:text-gray-300">
                            {item.ratio.savingsPct}% / {item.ratio.spendingPct}% /{' '}
                            {item.ratio.charityPct}%
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-gray-700 dark:text-gray-300">
                            {formatMoney(item.year1SavingsDeposit)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-gray-700 dark:text-gray-300">
                            {formatMoney(item.year1EndBalance)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-semibold text-gray-900 dark:text-gray-100">
                            {formatMoney(item.year3EndBalance)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-emerald-600 dark:text-emerald-400">
                            +{formatMoney(item.year3CumulativeInterest)}
                          </td>
                          <td
                            className={`py-2.5 px-3 text-right font-mono ${
                              item.deltaVsCurrentYear3Balance > 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : item.deltaVsCurrentYear3Balance < 0
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-gray-500 dark:text-gray-400'
                            }`}
                          >
                            {item.deltaVsCurrentYear3Balance > 0 ? '+' : ''}
                            {formatMoney(item.deltaVsCurrentYear3Balance)}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <button
                              type="button"
                              disabled={isSame}
                              onClick={() =>
                                applyRatio(
                                  item.ratio.savingsPct,
                                  item.ratio.spendingPct,
                                  item.ratio.charityPct
                                )
                              }
                              className={`px-2.5 py-1 rounded-md border text-[11px] font-medium transition-colors ${
                                isSame
                                  ? 'border-gray-200 dark:border-gray-800 text-gray-400 cursor-default'
                                  : 'border-brand-300 dark:border-brand-700 text-brand-700 dark:text-brand-300 hover:bg-brand-50 dark:hover:bg-brand-950/40'
                              }`}
                            >
                              {ui.applyStrategyBtn}
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Age-Stage Financial Literacy Tips */}
            <div className="bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/60 rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-amber-500" />
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {ui.tipsTitle(
                    `${ui.ageStageNames[parsed.result.input.ageStage]}（${ui.ageStageRange[parsed.result.input.ageStage]}）`
                  )}
                </h3>
              </div>
              <p className="text-xs text-amber-900 dark:text-amber-200 font-medium">
                {ui.tipsPrincipleLabel}：
                {ui.tipsPrinciple[parsed.result.input.ageStage]}
              </p>
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs text-gray-700 dark:text-gray-300">
                {ui.tipsItems[parsed.result.input.ageStage].map((tip, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 bg-white/80 dark:bg-gray-900/60 border border-amber-100 dark:border-amber-900/40 rounded-lg p-3"
                  >
                    <span className="w-5 h-5 rounded-full bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300 flex items-center justify-center font-mono font-bold flex-shrink-0">
                      {idx + 1}
                    </span>
                    <span className="leading-relaxed">{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}

        {/* Disclaimer */}
        <div className="flex items-start gap-2.5 p-4 rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
          <Info className="w-4 h-4 flex-shrink-0 mt-0.5 text-gray-400" />
          <p className="leading-relaxed">{ui.disclaimer}</p>
        </div>
      </div>
    </ToolPage>
  )
}
