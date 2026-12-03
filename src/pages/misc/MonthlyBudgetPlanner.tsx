import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  BUDGET_CATEGORIES,
  MONTHLY_BUDGET_PRESETS,
  parseAndCalculateMonthlyBudget,
  type BudgetCategoryKey,
  type BudgetRuleType,
  type MonthlyBudgetCalculationOutput,
  type MonthlyBudgetErrorCode,
  type MonthlyBudgetResult,
  type MonthlyBudgetValidationFailure,
  type SavingsRating,
} from '../../lib/monthlyBudgetPlanner'
import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  Car,
  CheckCircle2,
  Gamepad2,
  HeartPulse,
  Home,
  Info,
  MoreHorizontal,
  PieChart,
  PiggyBank,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Trash2,
  TrendingUp,
  Utensils,
  Wallet,
} from 'lucide-react'

const DEFAULT_PRESET = MONTHLY_BUDGET_PRESETS[0]

const QUICK_INCOMES = [0, 5000, 10000, 15000, 20000, 30000]

type DonutMode = 'suggested' | 'actual'

const CATEGORY_STYLES: Record<
  BudgetCategoryKey,
  { stroke: string; dot: string; badge: string; bar: string }
> = {
  housing: {
    stroke: '#3b82f6',
    dot: 'bg-blue-500',
    badge: 'text-blue-600 dark:text-blue-400',
    bar: 'bg-blue-500',
  },
  dining: {
    stroke: '#f59e0b',
    dot: 'bg-amber-500',
    badge: 'text-amber-600 dark:text-amber-400',
    bar: 'bg-amber-500',
  },
  transport: {
    stroke: '#06b6d4',
    dot: 'bg-cyan-500',
    badge: 'text-cyan-600 dark:text-cyan-400',
    bar: 'bg-cyan-500',
  },
  medical: {
    stroke: '#f43f5e',
    dot: 'bg-rose-500',
    badge: 'text-rose-600 dark:text-rose-400',
    bar: 'bg-rose-500',
  },
  entertainment: {
    stroke: '#8b5cf6',
    dot: 'bg-violet-500',
    badge: 'text-violet-600 dark:text-violet-400',
    bar: 'bg-violet-500',
  },
  shopping: {
    stroke: '#ec4899',
    dot: 'bg-pink-500',
    badge: 'text-pink-600 dark:text-pink-400',
    bar: 'bg-pink-500',
  },
  education: {
    stroke: '#6366f1',
    dot: 'bg-indigo-500',
    badge: 'text-indigo-600 dark:text-indigo-400',
    bar: 'bg-indigo-500',
  },
  other: {
    stroke: '#64748b',
    dot: 'bg-slate-500',
    badge: 'text-slate-600 dark:text-slate-400',
    bar: 'bg-slate-500',
  },
}

const SAVINGS_STYLE = {
  stroke: '#10b981',
  dot: 'bg-emerald-500',
  badge: 'text-emerald-600 dark:text-emerald-400',
}

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatSignedMoney(value: number): string {
  const abs = formatMoney(Math.abs(value))
  if (value > 0.005) return `+${abs}`
  if (value < -0.005) return `-${abs}`
  return formatMoney(0)
}

function getCategoryIcon(key: BudgetCategoryKey) {
  switch (key) {
    case 'housing':
      return <Home className="w-3.5 h-3.5" />
    case 'dining':
      return <Utensils className="w-3.5 h-3.5" />
    case 'transport':
      return <Car className="w-3.5 h-3.5" />
    case 'medical':
      return <HeartPulse className="w-3.5 h-3.5" />
    case 'entertainment':
      return <Gamepad2 className="w-3.5 h-3.5" />
    case 'shopping':
      return <ShoppingBag className="w-3.5 h-3.5" />
    case 'education':
      return <BookOpen className="w-3.5 h-3.5" />
    case 'other':
      return <MoreHorizontal className="w-3.5 h-3.5" />
  }
}

interface UiCopy {
  presetsTitle: string
  presetLabels: Record<string, { title: string; subtitle: string }>
  resetBtn: string
  clearBtn: string
  copyReport: string
  incomeRuleTitle: string
  monthlyIncomeLabel: string
  monthlyIncomePlaceholder: string
  monthlyIncomeHint: string
  savingsGoalLabel: string
  savingsGoalPlaceholder: string
  savingsGoalHint: string
  budgetRuleLabel: string
  rules: Record<BudgetRuleType, { title: string; desc: string }>
  customNeedsLabel: string
  customWantsLabel: string
  customSavingsLabel: string
  customSumLabel: (sum: number, valid: boolean) => string
  expensesTitle: string
  fillSuggestedBtn: string
  zeroExpensesBtn: string
  needsGroupTag: string
  wantsGroupTag: string
  suggestedHint: (val: string) => string
  categories: Record<BudgetCategoryKey, string>
  savingsItemLabel: string
  deficitItemLabel: string
  validationTitle: string
  errors: Record<MonthlyBudgetErrorCode, string>
  customSumErrorDetail: (sum: number) => string
  zeroIncomeNotice: string
  kpiSurplusTitle: string
  kpiSurplusDeficitLabel: string
  kpiSurplusGoalMet: (goal: string) => string
  kpiSurplusGoalShort: (short: string) => string
  kpiSavingsRateTitle: string
  ratingLabels: Record<SavingsRating, string>
  ratingThresholds: Record<SavingsRating, string>
  kpiExpensesTitle: string
  kpiExpensesSub: (suggested: string, diff: string) => string
  kpiAnnualTitle: string
  kpiAnnualSub: (goalAnnual: string) => string
  bucketTitle: string
  bucketNeeds: string
  bucketWants: string
  bucketSavings: string
  bucketTargetVsActual: (targetPct: number, actualPct: string) => string
  donutTitle: string
  donutModeSuggested: string
  donutModeActual: string
  donutCenterIncome: string
  donutCenterOutflow: string
  donutEmptyNote: string
  tableTitle: string
  colCategory: string
  colGroup: string
  colSuggested: string
  colActual: string
  colDiff: string
  colStatus: string
  statusOver: (amt: string) => string
  statusSaved: (amt: string) => string
  statusOnBudget: string
  totalExpensesRow: string
  surplusRow: string
  adviceTitle: string
  overspentAlertTitle: (count: number) => string
  overspentItemText: (name: string, actual: string, suggested: string, over: string) => string
  noOverspentText: string
  deficitAlertText: (deficit: string) => string
  ratingSummary: Record<SavingsRating, (rate: string) => string>
  goalStatusMeet: (surplus: string, goal: string) => string
  goalStatusMiss: (surplus: string, goal: string, gap: string) => string
  disclaimerTitle: string
  disclaimerText: string
  report: {
    header: string
    income: string
    rule: string
    totalExpenses: string
    suggestedExpenses: string
    surplus: string
    savingsRate: string
    annualForecast: string
    savingsGoal: string
    breakdownTitle: string
    overspentHeader: string
    disclaimer: string
  }
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    presetsTitle: '常见家庭预算预设（点击一键填入）',
    presetLabels: {
      classic_10k: { title: '经典 50/30/20（月入 ¥10,000）', subtitle: '储蓄率 25% · 均衡稳健' },
      housing_over_8k: { title: '房租偏高示例（月入 ¥8,000）', subtitle: '住房超支预警演示' },
      family_20k: { title: '家庭保守 60/20/20（月入 ¥20,000）', subtitle: '含教育与住房大项' },
      high_save_15k: { title: '高储蓄自定义 45/25/30（月入 ¥15,000）', subtitle: '目标储蓄 ¥4,500/月' },
    },
    resetBtn: '恢复默认',
    clearBtn: '清空',
    copyReport: '复制预算报告',
    incomeRuleTitle: '月收入、储蓄目标与预算规则',
    monthlyIncomeLabel: '税后月收入（元）',
    monthlyIncomePlaceholder: '例如：10000（允许输入 0）',
    monthlyIncomeHint: '税后实际可支配月收入，支持 0 元场景测算',
    savingsGoalLabel: '每月储蓄目标（元）',
    savingsGoalPlaceholder: '例如：2000',
    savingsGoalHint: '用于对比实际月度结余与年度储蓄目标达成情况',
    budgetRuleLabel: '预算分配规则',
    rules: {
      classic_50_30_20: {
        title: '50 / 30 / 20 经典',
        desc: '50% 必需 · 30% 弹性 · 20% 储蓄',
      },
      conservative_60_20_20: {
        title: '60 / 20 / 20 保守',
        desc: '60% 必需 · 20% 弹性 · 20% 储蓄',
      },
      custom: {
        title: '自定义比例',
        desc: '自由设定三项百分比（总和须为 100%）',
      },
    },
    customNeedsLabel: '必需消费比例（%）',
    customWantsLabel: '弹性消费比例（%）',
    customSavingsLabel: '储蓄比例（%）',
    customSumLabel: (sum, valid) =>
      valid
        ? `当前比例合计：${sum}%（有效）`
        : `当前比例合计：${sum}%（必须恰好等于 100%）`,
    expensesTitle: '各分类实际支出（元/月）',
    fillSuggestedBtn: '按建议预算填入',
    zeroExpensesBtn: '支出全部置 0',
    needsGroupTag: '必需',
    wantsGroupTag: '弹性',
    suggestedHint: val => `建议预算：${val}`,
    categories: {
      housing: '住房（房租/房贷/物业）',
      dining: '餐饮（买菜/外食）',
      transport: '交通（通勤/油费/打车）',
      medical: '医疗（医药/体检/医保外）',
      entertainment: '娱乐（影音/聚会/休闲）',
      shopping: '购物（服饰/日用/数码）',
      education: '教育（课程/书籍/培训）',
      other: '其他（人情/杂项）',
    },
    savingsItemLabel: '月度储蓄 / 结余',
    deficitItemLabel: '月度超支赤字',
    validationTitle: '请检查输入参数',
    errors: {
      empty_income: '请输入税后月收入（可输入 0 或正数）。',
      invalid_income: '税后月收入必须为有效数字。',
      negative_income: '税后月收入不能为负数。',
      income_too_large: '税后月收入超出合理范围。',
      invalid_savings_goal: '每月储蓄目标必须为有效数字。',
      negative_savings_goal: '每月储蓄目标不能为负数。',
      savings_goal_too_large: '每月储蓄目标超出合理范围。',
      invalid_custom_ratio: '自定义比例必须为有效数字。',
      negative_custom_ratio: '自定义比例不能为负数。',
      custom_ratio_out_of_range: '单项自定义比例必须在 0% 到 100% 之间。',
      custom_ratio_sum_not_100: '自定义比例（必需 + 弹性 + 储蓄）总和必须等于 100%。',
      invalid_expense: '实际支出金额必须为有效数字。',
      negative_expense: '实际支出金额不能为负数。',
      expense_too_large: '实际支出金额超出合理范围。',
    },
    customSumErrorDetail: sum =>
      `当前合计为 ${sum}% ，请调整三项比例使总和恰好为 100%。`,
    zeroIncomeNotice:
      '当前税后月收入为 0：所有分类建议预算均为 0.00，储蓄率记为 0.0%；任何正数实际支出都会被标记为超支。',
    kpiSurplusTitle: '本月结余金额',
    kpiSurplusDeficitLabel: '月度赤字（入不敷出）',
    kpiSurplusGoalMet: goal => `已达成月储蓄目标（${goal}）`,
    kpiSurplusGoalShort: short => `距月储蓄目标还差 ${short}`,
    kpiSavingsRateTitle: '实际储蓄率',
    ratingLabels: {
      low: '偏低',
      good: '良好',
      excellent: '优秀',
    },
    ratingThresholds: {
      low: '< 10%',
      good: '10%–20%',
      excellent: '≥ 20%',
    },
    kpiExpensesTitle: '实际总支出',
    kpiExpensesSub: (suggested, diff) => `建议 ${suggested}（差额 ${diff}）`,
    kpiAnnualTitle: '年度储蓄预测',
    kpiAnnualSub: goalAnnual => `年度储蓄目标 ${goalAnnual}`,
    bucketTitle: '三大类结构对比（必需 / 弹性 / 储蓄）',
    bucketNeeds: '必需支出（Needs）',
    bucketWants: '弹性支出（Wants）',
    bucketSavings: '月度储蓄（Savings）',
    bucketTargetVsActual: (targetPct, actualPct) =>
      `目标 ${targetPct}% · 实际 ${actualPct}%`,
    donutTitle: '预算分配环形图',
    donutModeSuggested: '建议预算',
    donutModeActual: '实际分配',
    donutCenterIncome: '月收入基准',
    donutCenterOutflow: '总流出（含超支）',
    donutEmptyNote: '当前收入与实际支出均为 0，暂无可绘制的占比分布。',
    tableTitle: '各分类预算 vs 实际支出明细表',
    colCategory: '分类',
    colGroup: '属性',
    colSuggested: '建议预算',
    colActual: '实际支出',
    colDiff: '差额（实际-建议）',
    colStatus: '状态',
    statusOver: amt => `超支 ${amt}`,
    statusSaved: amt => `结余 ${amt}`,
    statusOnBudget: '刚好达标',
    totalExpensesRow: '支出合计（8 项）',
    surplusRow: '本月结余 / 储蓄',
    adviceTitle: '超支提醒与理财结论建议',
    overspentAlertTitle: count => `共有 ${count} 个分类超出建议预算，建议优先调整：`,
    overspentItemText: (name, actual, suggested, over) =>
      `${name}：实际 ${actual}，超出建议预算（${suggested}）${over}，建议下月压缩至少 ${over}。`,
    noOverspentText: '所有消费分类均控制在建议预算以内，支出结构健康。',
    deficitAlertText: deficit =>
      `当前实际总支出高于月收入，存在 ${deficit} 月度赤字，建议优先削减弹性支出或重估固定开支。`,
    ratingSummary: {
      low: rate =>
        `当前储蓄率为 ${rate}%（低于 10% 偏低）：抗风险缓冲较弱，建议先审视超支项并优先留存固定储蓄。`,
      good: rate =>
        `当前储蓄率为 ${rate}%（10%–20% 良好）：储蓄习惯稳健，可逐步向 20% 以上优化以加速资产积累。`,
      excellent: rate =>
        `当前储蓄率为 ${rate}%（20% 以上优秀）：现金流留存能力很强，建议结合应急备用金与稳健配置规划余钱。`,
    },
    goalStatusMeet: (surplus, goal) =>
      `本月结余 ${surplus} 已覆盖每月储蓄目标（${goal}），可按计划执行。`,
    goalStatusMiss: (surplus, goal, gap) =>
      `本月结余 ${surplus} 低于每月储蓄目标（${goal}），存在 ${gap} 缺口。`,
    disclaimerTitle: '口径说明与免责声明',
    disclaimerText:
      '建议预算按所选规则（如 50/30/20）拆分为必需消费（住房56%、餐饮24%、交通12%、医疗8%）与弹性消费（娱乐30%、购物35%、教育20%、其他15%）参考权重计算。所有结果仅供个人预算规划参考，不构成任何理财或投资建议。',
    report: {
      header: '家庭月度预算规划报告',
      income: '税后月收入',
      rule: '预算规则',
      totalExpenses: '实际总支出',
      suggestedExpenses: '建议总支出',
      surplus: '本月结余',
      savingsRate: '实际储蓄率',
      annualForecast: '年度储蓄预测',
      savingsGoal: '每月储蓄目标',
      breakdownTitle: '分类明细（分类 | 建议 | 实际 | 差额）',
      overspentHeader: '超支提醒',
      disclaimer: '注：以上预算测算仅供参考，不构成理财建议。',
    },
  },
  'en-US': {
    presetsTitle: 'Quick Household Presets (Click to Fill)',
    presetLabels: {
      classic_10k: { title: 'Classic 50/30/20 (10,000/mo)', subtitle: '25% savings rate · balanced' },
      housing_over_8k: { title: 'High Housing Example (8,000/mo)', subtitle: 'Housing overspend alert' },
      family_20k: { title: 'Conservative 60/20/20 (20,000/mo)', subtitle: 'Higher housing & education' },
      high_save_15k: { title: 'Custom 45/25/30 High-Save (15,000/mo)', subtitle: 'Target 4,500/mo savings' },
    },
    resetBtn: 'Reset',
    clearBtn: 'Clear',
    copyReport: 'Copy Budget Report',
    incomeRuleTitle: 'Monthly Income, Savings Goal & Budget Rule',
    monthlyIncomeLabel: 'After-Tax Monthly Income',
    monthlyIncomePlaceholder: 'e.g. 10000 (0 allowed)',
    monthlyIncomeHint: 'Net monthly take-home income (0 is supported)',
    savingsGoalLabel: 'Monthly Savings Goal',
    savingsGoalPlaceholder: 'e.g. 2000',
    savingsGoalHint: 'Compared against your actual monthly surplus and annual forecast',
    budgetRuleLabel: 'Budget Rule',
    rules: {
      classic_50_30_20: {
        title: '50 / 30 / 20 Classic',
        desc: '50% Needs · 30% Wants · 20% Savings',
      },
      conservative_60_20_20: {
        title: '60 / 20 / 20 Conservative',
        desc: '60% Needs · 20% Wants · 20% Savings',
      },
      custom: {
        title: 'Custom Ratios',
        desc: 'Set Needs / Wants / Savings % (must sum to 100%)',
      },
    },
    customNeedsLabel: 'Needs (%)',
    customWantsLabel: 'Wants (%)',
    customSavingsLabel: 'Savings (%)',
    customSumLabel: (sum, valid) =>
      valid ? `Ratio total: ${sum}% (Valid)` : `Ratio total: ${sum}% (Must equal 100%)`,
    expensesTitle: 'Actual Monthly Expenses by Category',
    fillSuggestedBtn: 'Fill Suggested Budgets',
    zeroExpensesBtn: 'Zero All Expenses',
    needsGroupTag: 'Needs',
    wantsGroupTag: 'Wants',
    suggestedHint: val => `Suggested: ${val}`,
    categories: {
      housing: 'Housing (Rent/Mortgage/HOA)',
      dining: 'Dining & Groceries',
      transport: 'Transportation',
      medical: 'Medical & Health',
      entertainment: 'Entertainment',
      shopping: 'Shopping & Personal',
      education: 'Education & Courses',
      other: 'Other Expenses',
    },
    savingsItemLabel: 'Monthly Savings / Surplus',
    deficitItemLabel: 'Monthly Deficit',
    validationTitle: 'Please Check Inputs',
    errors: {
      empty_income: 'Please enter after-tax monthly income (0 or positive number).',
      invalid_income: 'Monthly income must be a valid number.',
      negative_income: 'Monthly income cannot be negative.',
      income_too_large: 'Monthly income exceeds allowed range.',
      invalid_savings_goal: 'Monthly savings goal must be a valid number.',
      negative_savings_goal: 'Monthly savings goal cannot be negative.',
      savings_goal_too_large: 'Monthly savings goal exceeds allowed range.',
      invalid_custom_ratio: 'Custom ratios must be valid numbers.',
      negative_custom_ratio: 'Custom ratios cannot be negative.',
      custom_ratio_out_of_range: 'Each custom ratio must be between 0% and 100%.',
      custom_ratio_sum_not_100: 'Custom ratios (Needs + Wants + Savings) must sum to 100%.',
      invalid_expense: 'Expense amount must be a valid number.',
      negative_expense: 'Expense amount cannot be negative.',
      expense_too_large: 'Expense amount exceeds allowed range.',
    },
    customSumErrorDetail: sum =>
      `Current total is ${sum}%. Adjust the three ratios so they sum to exactly 100%.`,
    zeroIncomeNotice:
      'Monthly income is 0: all suggested budgets are 0.00 and savings rate is 0.0%. Any positive expense is flagged as over budget.',
    kpiSurplusTitle: 'Monthly Surplus',
    kpiSurplusDeficitLabel: 'Monthly Deficit (Overspent)',
    kpiSurplusGoalMet: goal => `Meets savings goal (${goal})`,
    kpiSurplusGoalShort: short => `${short} below savings goal`,
    kpiSavingsRateTitle: 'Actual Savings Rate',
    ratingLabels: {
      low: 'Low',
      good: 'Good',
      excellent: 'Excellent',
    },
    ratingThresholds: {
      low: '< 10%',
      good: '10%–20%',
      excellent: '≥ 20%',
    },
    kpiExpensesTitle: 'Total Actual Expenses',
    kpiExpensesSub: (suggested, diff) => `Suggested ${suggested} (Diff ${diff})`,
    kpiAnnualTitle: 'Annual Savings Forecast',
    kpiAnnualSub: goalAnnual => `Annual goal ${goalAnnual}`,
    bucketTitle: '3-Bucket Comparison (Needs / Wants / Savings)',
    bucketNeeds: 'Needs',
    bucketWants: 'Wants',
    bucketSavings: 'Savings',
    bucketTargetVsActual: (targetPct, actualPct) =>
      `Target ${targetPct}% · Actual ${actualPct}%`,
    donutTitle: 'Budget Allocation Donut Chart',
    donutModeSuggested: 'Suggested',
    donutModeActual: 'Actual',
    donutCenterIncome: 'Monthly Income',
    donutCenterOutflow: 'Total Outflow',
    donutEmptyNote: 'Both income and expenses are 0 — enter values to render chart.',
    tableTitle: 'Category Breakdown (Suggested vs. Actual)',
    colCategory: 'Category',
    colGroup: 'Group',
    colSuggested: 'Suggested',
    colActual: 'Actual',
    colDiff: 'Difference',
    colStatus: 'Status',
    statusOver: amt => `Over +${amt}`,
    statusSaved: amt => `Under -${amt}`,
    statusOnBudget: 'On Budget',
    totalExpensesRow: 'Total Expenses (8 Categories)',
    surplusRow: 'Monthly Surplus / Savings',
    adviceTitle: 'Overspend Alerts & Recommendations',
    overspentAlertTitle: count =>
      `${count} categor${count === 1 ? 'y exceeds' : 'ies exceed'} the suggested budget:`,
    overspentItemText: (name, actual, suggested, over) =>
      `${name}: actual ${actual} exceeds suggested ${suggested} by ${over}. Consider trimming at least ${over}.`,
    noOverspentText: 'All spending categories are within their suggested budgets.',
    deficitAlertText: deficit =>
      `Total expenses exceed monthly income by ${deficit}. Prioritize cutting discretionary wants or fixed costs.`,
    ratingSummary: {
      low: rate =>
        `Savings rate is ${rate}% (Low, < 10%): thin safety buffer. Trim overspent items and automate savings first.`,
      good: rate =>
        `Savings rate is ${rate}% (Good, 10%–20%): steady discipline. Aim for 20%+ over time to accelerate wealth building.`,
      excellent: rate =>
        `Savings rate is ${rate}% (Excellent, ≥ 20%): strong cash-flow retention. Keep an emergency fund and invest surplus wisely.`,
    },
    goalStatusMeet: (surplus, goal) =>
      `Monthly surplus (${surplus}) meets your savings goal (${goal}).`,
    goalStatusMiss: (surplus, goal, gap) =>
      `Monthly surplus (${surplus}) is ${gap} short of your savings goal (${goal}).`,
    disclaimerTitle: 'Methodology & Disclaimer',
    disclaimerText:
      'Suggested category budgets split the rule buckets using reference weights: Needs (Housing 56%, Dining 24%, Transport 12%, Medical 8%) and Wants (Entertainment 30%, Shopping 35%, Education 20%, Other 15%). Results are for reference only and do not constitute financial advice.',
    report: {
      header: 'Monthly Household Budget Report',
      income: 'After-Tax Income',
      rule: 'Budget Rule',
      totalExpenses: 'Actual Expenses',
      suggestedExpenses: 'Suggested Expenses',
      surplus: 'Monthly Surplus',
      savingsRate: 'Savings Rate',
      annualForecast: 'Annual Savings Forecast',
      savingsGoal: 'Monthly Savings Goal',
      breakdownTitle: 'Category Breakdown (Category | Suggested | Actual | Diff)',
      overspentHeader: 'Overspent Alerts',
      disclaimer: 'Note: For planning reference only; not financial advice.',
    },
  },
  'ja-JP': {
    presetsTitle: '家計予算プリセット（クリックで一括入力）',
    presetLabels: {
      classic_10k: { title: '定番 50/30/20（月収 10,000）', subtitle: '貯蓄率 25%・バランス型' },
      housing_over_8k: { title: '住居費超過の例（月収 8,000）', subtitle: '住居費オーバー警告デモ' },
      family_20k: { title: '堅実 60/20/20（月収 20,000）', subtitle: '住居・教育費厚め' },
      high_save_15k: { title: 'カスタム 45/25/30（月収 15,000）', subtitle: '月間貯蓄目標 4,500' },
    },
    resetBtn: '初期値に戻す',
    clearBtn: 'クリア',
    copyReport: '予算レポートをコピー',
    incomeRuleTitle: '手取り月収・貯蓄目標・予算ルール',
    monthlyIncomeLabel: '手取り月収',
    monthlyIncomePlaceholder: '例：10000（0 も入力可）',
    monthlyIncomeHint: '税引後の月間可処分所得（0 円ケースにも対応）',
    savingsGoalLabel: '毎月の貯蓄目標',
    savingsGoalPlaceholder: '例：2000',
    savingsGoalHint: '実際の月間余剰および年間貯蓄予測と比較します',
    budgetRuleLabel: '予算配分ルール',
    rules: {
      classic_50_30_20: {
        title: '50 / 30 / 20 定番',
        desc: '必要費 50%・ゆとり費 30%・貯蓄 20%',
      },
      conservative_60_20_20: {
        title: '60 / 20 / 20 保守的',
        desc: '必要費 60%・ゆとり費 20%・貯蓄 20%',
      },
      custom: {
        title: 'カスタム比率',
        desc: '3項目の割合を自由設定（合計 100% 必須）',
      },
    },
    customNeedsLabel: '必要費比率（%）',
    customWantsLabel: 'ゆとり費比率（%）',
    customSavingsLabel: '貯蓄比率（%）',
    customSumLabel: (sum, valid) =>
      valid ? `現在の合計：${sum}%（有効）` : `現在の合計：${sum}%（合計 100% にしてください）`,
    expensesTitle: '項目別の実際支出（月額）',
    fillSuggestedBtn: '推奨予算を一括反映',
    zeroExpensesBtn: '支出をすべて 0 にする',
    needsGroupTag: '必要費',
    wantsGroupTag: 'ゆとり費',
    suggestedHint: val => `推奨予算：${val}`,
    categories: {
      housing: '住居（家賃・住宅ローン・管理費）',
      dining: '食費（自炊・外食）',
      transport: '交通（通勤・ガソリン・タクシー）',
      medical: '医療（通院・薬・健診）',
      entertainment: '娯楽（サブスク・交際・趣味）',
      shopping: '買い物（衣類・日用品・家電）',
      education: '教育（書籍・講座・習い事）',
      other: 'その他（冠婚葬祭・雑費）',
    },
    savingsItemLabel: '月間貯蓄 / 余剰',
    deficitItemLabel: '月間赤字（超過分）',
    validationTitle: '入力値を確認してください',
    errors: {
      empty_income: '手取り月収を入力してください（0 以上）。',
      invalid_income: '手取り月収は有効な数値で入力してください。',
      negative_income: '手取り月収に負の値は入力できません。',
      income_too_large: '手取り月収が上限を超えています。',
      invalid_savings_goal: '毎月の貯蓄目標は有効な数値で入力してください。',
      negative_savings_goal: '毎月の貯蓄目標に負の値は入力できません。',
      savings_goal_too_large: '毎月の貯蓄目標が上限を超えています。',
      invalid_custom_ratio: 'カスタム比率は有効な数値で入力してください。',
      negative_custom_ratio: 'カスタム比率に負の値は入力できません。',
      custom_ratio_out_of_range: '各カスタム比率は 0%〜100% の範囲で入力してください。',
      custom_ratio_sum_not_100: 'カスタム比率（必要費 + ゆとり費 + 貯蓄）の合計は 100% である必要があります。',
      invalid_expense: '支出金額は有効な数値で入力してください。',
      negative_expense: '支出金額に負の値は入力できません。',
      expense_too_large: '支出金額が上限を超えています。',
    },
    customSumErrorDetail: sum =>
      `現在の合計は ${sum}% です。合計がちょうど 100% になるよう調整してください。`,
    zeroIncomeNotice:
      '手取り月収が 0 のため、全項目の推奨予算は 0.00、貯蓄率は 0.0% となります。正の支出はすべて予算超過として表示されます。',
    kpiSurplusTitle: '今月の余剰額',
    kpiSurplusDeficitLabel: '月間赤字（収入超過）',
    kpiSurplusGoalMet: goal => `月間貯蓄目標（${goal}）を達成`,
    kpiSurplusGoalShort: short => `貯蓄目標まであと ${short}`,
    kpiSavingsRateTitle: '実質貯蓄率',
    ratingLabels: {
      low: '低め',
      good: '良好',
      excellent: '優秀',
    },
    ratingThresholds: {
      low: '< 10%',
      good: '10%–20%',
      excellent: '≥ 20%',
    },
    kpiExpensesTitle: '実際支出合計',
    kpiExpensesSub: (suggested, diff) => `推奨 ${suggested}（差額 ${diff}）`,
    kpiAnnualTitle: '年間貯蓄予測',
    kpiAnnualSub: goalAnnual => `年間貯蓄目標 ${goalAnnual}`,
    bucketTitle: '3区分バランス比較（必要費 / ゆとり費 / 貯蓄）',
    bucketNeeds: '必要費（Needs）',
    bucketWants: 'ゆとり費（Wants）',
    bucketSavings: '貯蓄（Savings）',
    bucketTargetVsActual: (targetPct, actualPct) =>
      `目標 ${targetPct}% ・ 実績 ${actualPct}%`,
    donutTitle: '予算配分ドーナツチャート',
    donutModeSuggested: '推奨予算',
    donutModeActual: '実際配分',
    donutCenterIncome: '月収ベース',
    donutCenterOutflow: '総支出',
    donutEmptyNote: '収入・支出ともに 0 のため、構成比グラフを表示できません。',
    tableTitle: '項目別 推奨予算 vs 実際支出 明細',
    colCategory: '項目',
    colGroup: '区分',
    colSuggested: '推奨予算',
    colActual: '実際支出',
    colDiff: '差額（実際-推奨）',
    colStatus: '判定',
    statusOver: amt => `超過 +${amt}`,
    statusSaved: amt => `余裕 -${amt}`,
    statusOnBudget: '予算通り',
    totalExpensesRow: '支出合計（8 項目）',
    surplusRow: '今月の余剰 / 貯蓄',
    adviceTitle: '予算超過アラートと改善提案',
    overspentAlertTitle: count => `${count} 項目で推奨予算を超過しています：`,
    overspentItemText: (name, actual, suggested, over) =>
      `${name}：実績 ${actual}（推奨 ${suggested} を ${over} 超過）。翌月は ${over} 以上の見直しをおすすめします。`,
    noOverspentText: 'すべての支出項目が推奨予算内に収まっています。',
    deficitAlertText: deficit =>
      `総支出が月収を ${deficit} 上回る赤字状態です。ゆとり費や固定費の見直しを優先してください。`,
    ratingSummary: {
      low: rate =>
        `現在の貯蓄率は ${rate}%（10% 未満・低め）：緊急時の備えが薄いため、超過項目の削減と先取り貯蓄がおすすめです。`,
      good: rate =>
        `現在の貯蓄率は ${rate}%（10%–20%・良好）：安定した家計管理です。20% 以上を目指すと資産形成が加速します。`,
      excellent: rate =>
        `現在の貯蓄率は ${rate}%（20% 以上・優秀）：非常に高い貯蓄余力があります。生活防衛資金と長期運用をバランス良く検討しましょう。`,
    },
    goalStatusMeet: (surplus, goal) =>
      `今月の余剰 ${surplus} は月間貯蓄目標（${goal}）を満たしています。`,
    goalStatusMiss: (surplus, goal, gap) =>
      `今月の余剰 ${surplus} は月間貯蓄目標（${goal}）に ${gap} 届いていません。`,
    disclaimerTitle: '算出基準と免責事項',
    disclaimerText:
      '推奨予算は選択したルールの枠内を必要費（住居56%・食費24%・交通12%・医療8%）およびゆとり費（娯楽30%・買い物35%・教育20%・その他15%）の参考比率で按分しています。結果は参考値であり、投資・資産運用の助言ではありません。',
    report: {
      header: '月間家計予算プランレポート',
      income: '手取り月収',
      rule: '予算ルール',
      totalExpenses: '実際支出合計',
      suggestedExpenses: '推奨支出合計',
      surplus: '今月の余剰',
      savingsRate: '実質貯蓄率',
      annualForecast: '年間貯蓄予測',
      savingsGoal: '毎月の貯蓄目標',
      breakdownTitle: '項目別明細（項目 | 推奨 | 実際 | 差額）',
      overspentHeader: '超過アラート',
      disclaimer: '※ 本試算は参考情報であり、金融・投資助言ではありません。',
    },
  },
}

function buildExpenseState(expenses: Record<BudgetCategoryKey, number>): Record<BudgetCategoryKey, string> {
  return {
    housing: String(expenses.housing),
    dining: String(expenses.dining),
    transport: String(expenses.transport),
    medical: String(expenses.medical),
    entertainment: String(expenses.entertainment),
    shopping: String(expenses.shopping),
    education: String(expenses.education),
    other: String(expenses.other),
  }
}

interface DonutSegment {
  id: string
  label: string
  amount: number
  ratio: number
  stroke: string
  dot: string
}

function buildDonutSegments(
  result: MonthlyBudgetResult,
  mode: DonutMode,
  ui: UiCopy
): { segments: DonutSegment[]; centerAmount: number; centerLabel: string } {
  if (mode === 'suggested') {
    const total = result.monthlyIncome
    const segments: DonutSegment[] = result.categories.map(cat => ({
      id: cat.key,
      label: ui.categories[cat.key],
      amount: cat.suggestedAmount,
      ratio: total > 0 ? cat.suggestedAmount / total : 0,
      stroke: CATEGORY_STYLES[cat.key].stroke,
      dot: CATEGORY_STYLES[cat.key].dot,
    }))
    segments.push({
      id: 'savings',
      label: ui.savingsItemLabel,
      amount: result.suggestedSavings,
      ratio: total > 0 ? result.suggestedSavings / total : 0,
      stroke: SAVINGS_STYLE.stroke,
      dot: SAVINGS_STYLE.dot,
    })
    return {
      segments,
      centerAmount: result.monthlyIncome,
      centerLabel: ui.donutCenterIncome,
    }
  }

  // Actual mode
  const positiveSurplus = Math.max(0, result.actualSurplus)
  const denominator = result.isDeficit ? result.totalActualExpenses : result.monthlyIncome
  const segments: DonutSegment[] = result.categories.map(cat => ({
    id: cat.key,
    label: ui.categories[cat.key],
    amount: cat.actualAmount,
    ratio: denominator > 0 ? cat.actualAmount / denominator : 0,
    stroke: CATEGORY_STYLES[cat.key].stroke,
    dot: CATEGORY_STYLES[cat.key].dot,
  }))
  if (!result.isDeficit) {
    segments.push({
      id: 'savings',
      label: ui.savingsItemLabel,
      amount: positiveSurplus,
      ratio: denominator > 0 ? positiveSurplus / denominator : 0,
      stroke: SAVINGS_STYLE.stroke,
      dot: SAVINGS_STYLE.dot,
    })
  }
  return {
    segments,
    centerAmount: denominator,
    centerLabel: result.isDeficit ? ui.donutCenterOutflow : ui.donutCenterIncome,
  }
}

export default function MonthlyBudgetPlanner() {
  const { language } = useI18n()
  const ui = UI_COPY[language]

  const [incomeInput, setIncomeInput] = useState<string>(String(DEFAULT_PRESET.monthlyIncome))
  const [savingsGoalInput, setSavingsGoalInput] = useState<string>(
    String(DEFAULT_PRESET.monthlySavingsGoal)
  )
  const [budgetRule, setBudgetRule] = useState<BudgetRuleType>(DEFAULT_PRESET.budgetRule)
  const [customNeedsInput, setCustomNeedsInput] = useState<string>(
    String(DEFAULT_PRESET.customRatios.needsPct)
  )
  const [customWantsInput, setCustomWantsInput] = useState<string>(
    String(DEFAULT_PRESET.customRatios.wantsPct)
  )
  const [customSavingsInput, setCustomSavingsInput] = useState<string>(
    String(DEFAULT_PRESET.customRatios.savingsPct)
  )
  const [expensesInput, setExpensesInput] = useState<Record<BudgetCategoryKey, string>>(() =>
    buildExpenseState(DEFAULT_PRESET.expenses)
  )
  const [donutMode, setDonutMode] = useState<DonutMode>('suggested')

  const response = useMemo(
    () =>
      parseAndCalculateMonthlyBudget({
        monthlyIncome: incomeInput,
        budgetRule,
        customNeedsPct: customNeedsInput,
        customWantsPct: customWantsInput,
        customSavingsPct: customSavingsInput,
        monthlySavingsGoal: savingsGoalInput,
        expenses: expensesInput,
      }),
    [
      incomeInput,
      budgetRule,
      customNeedsInput,
      customWantsInput,
      customSavingsInput,
      savingsGoalInput,
      expensesInput,
    ]
  )

  const result = response.ok ? (response as MonthlyBudgetCalculationOutput).result : null
  const validationFailure = response.ok
    ? null
    : (response as MonthlyBudgetValidationFailure)

  const customRatioSumPreview = useMemo(() => {
    const n = Number(customNeedsInput)
    const w = Number(customWantsInput)
    const s = Number(customSavingsInput)
    if (!Number.isFinite(n) || !Number.isFinite(w) || !Number.isFinite(s)) return null
    return Math.round((n + w + s) * 100) / 100
  }, [customNeedsInput, customWantsInput, customSavingsInput])

  const applyPreset = (presetId: string) => {
    const preset = MONTHLY_BUDGET_PRESETS.find(p => p.id === presetId)
    if (!preset) return
    setIncomeInput(String(preset.monthlyIncome))
    setBudgetRule(preset.budgetRule)
    setCustomNeedsInput(String(preset.customRatios.needsPct))
    setCustomWantsInput(String(preset.customRatios.wantsPct))
    setCustomSavingsInput(String(preset.customRatios.savingsPct))
    setSavingsGoalInput(String(preset.monthlySavingsGoal))
    setExpensesInput(buildExpenseState(preset.expenses))
  }

  const handleReset = () => applyPreset(DEFAULT_PRESET.id)

  const handleClear = () => {
    setIncomeInput('')
    setSavingsGoalInput('0')
    setBudgetRule('classic_50_30_20')
    setCustomNeedsInput('50')
    setCustomWantsInput('30')
    setCustomSavingsInput('20')
    setExpensesInput({
      housing: '0',
      dining: '0',
      transport: '0',
      medical: '0',
      entertainment: '0',
      shopping: '0',
      education: '0',
      other: '0',
    })
  }

  const handleZeroExpenses = () => {
    setExpensesInput({
      housing: '0',
      dining: '0',
      transport: '0',
      medical: '0',
      entertainment: '0',
      shopping: '0',
      education: '0',
      other: '0',
    })
  }

  const handleFillSuggested = () => {
    if (!response.ok) return
    const next = { ...expensesInput }
    for (const cat of response.result.categories) {
      next[cat.key] = String(cat.suggestedAmount)
    }
    setExpensesInput(next)
  }

  const updateExpense = (key: BudgetCategoryKey, value: string) => {
    setExpensesInput(prev => ({ ...prev, [key]: value }))
  }

  const reportText = useMemo(() => {
    if (!response.ok) return ''
    const r = response.result
    const ruleLabel = `${r.ratios.needsPct}/${r.ratios.wantsPct}/${r.ratios.savingsPct}`
    const lines = [
      `=== ${ui.report.header} ===`,
      `${ui.report.income}: ${formatMoney(r.monthlyIncome)}`,
      `${ui.report.rule}: ${ruleLabel}`,
      `${ui.report.suggestedExpenses}: ${formatMoney(r.totalSuggestedExpenses)}`,
      `${ui.report.totalExpenses}: ${formatMoney(r.totalActualExpenses)}`,
      `${ui.report.surplus}: ${formatMoney(r.actualSurplus)}`,
      `${ui.report.savingsRate}: ${r.actualSavingsRate.toFixed(1)}% (${ui.ratingLabels[r.savingsRating]})`,
      `${ui.report.savingsGoal}: ${formatMoney(r.monthlySavingsGoal)}`,
      `${ui.report.annualForecast}: ${formatMoney(r.annualSavingsForecast)}`,
      '',
      ui.report.breakdownTitle,
      ...r.categories.map(
        cat =>
          `- ${ui.categories[cat.key]}: ${formatMoney(cat.suggestedAmount)} | ${formatMoney(cat.actualAmount)} | ${formatSignedMoney(cat.diff)}${cat.isOverBudget ? ' [!]' : ''}`
      ),
    ]
    if (r.overspentCategories.length > 0) {
      lines.push('', `${ui.report.overspentHeader}:`)
      for (const item of r.overspentCategories) {
        lines.push(
          `- ${ui.overspentItemText(
            ui.categories[item.key],
            formatMoney(item.actualAmount),
            formatMoney(item.suggestedAmount),
            formatMoney(item.diff)
          )}`
        )
      }
    }
    lines.push('', ui.report.disclaimer)
    return lines.join('\n')
  }, [response, ui])

  const donutData = useMemo(() => {
    if (!response.ok) return null
    return buildDonutSegments(response.result, donutMode, ui)
  }, [response, donutMode, ui])

  const ratingBadgeClass = (rating: SavingsRating) => {
    if (rating === 'excellent') {
      return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
    }
    if (rating === 'good') {
      return 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 border-sky-200 dark:border-sky-800'
    }
    return 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800'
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
              <CopyButton text={reportText} label={ui.copyReport} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {MONTHLY_BUDGET_PRESETS.map(preset => {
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

        {/* Income & Budget Rule */}
        <div className="card p-5 flex flex-col gap-5">
          <div className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100">
            <Wallet className="w-4 h-4 text-brand-500" />
            <h2>{ui.incomeRuleTitle}</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="mbp-income"
                className="text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                {ui.monthlyIncomeLabel}
              </label>
              <input
                id="mbp-income"
                type="number"
                min="0"
                step="100"
                value={incomeInput}
                onChange={e => setIncomeInput(e.target.value)}
                placeholder={ui.monthlyIncomePlaceholder}
                className="input-field font-mono"
              />
              <div className="flex flex-wrap items-center gap-1.5 mt-1">
                {QUICK_INCOMES.map(amt => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setIncomeInput(String(amt))}
                    className={`px-2 py-0.5 text-xs rounded border transition-colors font-mono ${
                      Number(incomeInput) === amt && incomeInput.trim() !== ''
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
                htmlFor="mbp-savings-goal"
                className="text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                {ui.savingsGoalLabel}
              </label>
              <input
                id="mbp-savings-goal"
                type="number"
                min="0"
                step="100"
                value={savingsGoalInput}
                onChange={e => setSavingsGoalInput(e.target.value)}
                placeholder={ui.savingsGoalPlaceholder}
                className="input-field font-mono"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {ui.savingsGoalHint}
              </p>
            </div>
          </div>

          {/* Rule Selector */}
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              {ui.budgetRuleLabel}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(['classic_50_30_20', 'conservative_60_20_20', 'custom'] as BudgetRuleType[]).map(
                rule => {
                  const active = budgetRule === rule
                  return (
                    <button
                      key={rule}
                      type="button"
                      onClick={() => setBudgetRule(rule)}
                      className={`text-left p-3 rounded-xl border transition-all ${
                        active
                          ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/30 ring-1 ring-brand-500/30'
                          : 'border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700'
                      }`}
                    >
                      <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {ui.rules[rule].title}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        {ui.rules[rule].desc}
                      </div>
                    </button>
                  )
                }
              )}
            </div>
          </div>

          {/* Custom Ratio Inputs */}
          {budgetRule === 'custom' && (
            <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-200 dark:border-gray-800 flex flex-col gap-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="mbp-custom-needs"
                    className="text-xs font-medium text-gray-700 dark:text-gray-300"
                  >
                    {ui.customNeedsLabel}
                  </label>
                  <input
                    id="mbp-custom-needs"
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    value={customNeedsInput}
                    onChange={e => setCustomNeedsInput(e.target.value)}
                    className="input-field font-mono"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="mbp-custom-wants"
                    className="text-xs font-medium text-gray-700 dark:text-gray-300"
                  >
                    {ui.customWantsLabel}
                  </label>
                  <input
                    id="mbp-custom-wants"
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    value={customWantsInput}
                    onChange={e => setCustomWantsInput(e.target.value)}
                    className="input-field font-mono"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="mbp-custom-savings"
                    className="text-xs font-medium text-gray-700 dark:text-gray-300"
                  >
                    {ui.customSavingsLabel}
                  </label>
                  <input
                    id="mbp-custom-savings"
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    value={customSavingsInput}
                    onChange={e => setCustomSavingsInput(e.target.value)}
                    className="input-field font-mono"
                  />
                </div>
              </div>
              {customRatioSumPreview !== null && (
                <div
                  className={`text-xs font-medium flex items-center gap-1.5 ${
                    Math.abs(customRatioSumPreview - 100) <= 0.01
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {Math.abs(customRatioSumPreview - 100) <= 0.01 ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {ui.customSumLabel(
                      customRatioSumPreview,
                      Math.abs(customRatioSumPreview - 100) <= 0.01
                    )}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Actual Expenses Inputs */}
        <div className="card p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100">
              <PiggyBank className="w-4 h-4 text-brand-500" />
              <h2>{ui.expensesTitle}</h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleFillSuggested}
                disabled={!response.ok}
                className="btn-ghost btn-sm text-xs"
              >
                {ui.fillSuggestedBtn}
              </button>
              <button
                type="button"
                onClick={handleZeroExpenses}
                className="btn-ghost btn-sm text-xs text-gray-600 dark:text-gray-400"
              >
                {ui.zeroExpensesBtn}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {BUDGET_CATEGORIES.map(cat => {
              const catResult = result
                ? result.categories.find(c => c.key === cat.key)
                : undefined
              const isOver = catResult?.isOverBudget ?? false
              const hasFieldError = validationFailure?.errorField === cat.key
              return (
                <div
                  key={cat.key}
                  className={`p-3 rounded-xl border transition-colors flex flex-col gap-1.5 ${
                    hasFieldError
                      ? 'border-rose-500 bg-rose-50/40 dark:bg-rose-950/20'
                      : isOver
                        ? 'border-rose-300 dark:border-rose-800 bg-rose-50/30 dark:bg-rose-950/10'
                        : 'border-gray-200 dark:border-gray-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <label
                      htmlFor={`mbp-exp-${cat.key}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-800 dark:text-gray-200 truncate"
                    >
                      <span className={CATEGORY_STYLES[cat.key].badge}>
                        {getCategoryIcon(cat.key)}
                      </span>
                      <span className="truncate">{ui.categories[cat.key]}</span>
                    </label>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded font-medium flex-shrink-0 ${
                        cat.group === 'needs'
                          ? 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                          : 'bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300'
                      }`}
                    >
                      {cat.group === 'needs' ? ui.needsGroupTag : ui.wantsGroupTag}
                    </span>
                  </div>

                  <input
                    id={`mbp-exp-${cat.key}`}
                    type="number"
                    min="0"
                    step="50"
                    value={expensesInput[cat.key]}
                    onChange={e => updateExpense(cat.key, e.target.value)}
                    placeholder="0"
                    className="input-field font-mono text-sm"
                  />

                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-gray-500 dark:text-gray-400">
                      {catResult
                        ? ui.suggestedHint(formatMoney(catResult.suggestedAmount))
                        : '—'}
                    </span>
                    {catResult && catResult.isOverBudget && (
                      <span className="font-semibold text-rose-600 dark:text-rose-400">
                        +{formatMoney(catResult.diff)}
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Validation Error */}
        {validationFailure && (
          <div
            role="alert"
            className="card p-4 border-rose-300 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30 flex items-start gap-3"
          >
            <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
            <div className="flex flex-col gap-1">
              <div className="text-sm font-semibold text-rose-800 dark:text-rose-200">
                {ui.validationTitle}
              </div>
              <div className="text-sm text-rose-700 dark:text-rose-300">
                {ui.errors[validationFailure.error]}
                {validationFailure.errorField &&
                  validationFailure.errorField in ui.categories && (
                    <span className="ml-1 font-semibold">
                      ({ui.categories[validationFailure.errorField as BudgetCategoryKey]})
                    </span>
                  )}
              </div>
              {validationFailure.error === 'custom_ratio_sum_not_100' &&
                validationFailure.customRatioSum !== undefined && (
                  <div className="text-xs text-rose-700 dark:text-rose-300">
                    {ui.customSumErrorDetail(validationFailure.customRatioSum)}
                  </div>
                )}
            </div>
          </div>
        )}

        {/* Results */}
        {response.ok && (
          <>
            {response.result.isZeroIncome && (
              <div className="card p-4 border-amber-300 dark:border-amber-800 bg-amber-50/60 dark:bg-amber-950/20 flex items-start gap-3">
                <Info className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-amber-800 dark:text-amber-200">
                  {ui.zeroIncomeNotice}
                </p>
              </div>
            )}

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Surplus */}
              <div className="card p-4 flex flex-col gap-1.5">
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.kpiSurplusTitle}
                </span>
                <div
                  className={`text-2xl font-extrabold font-mono ${
                    response.result.isDeficit
                      ? 'text-rose-600 dark:text-rose-400'
                      : response.result.meetsSavingsGoal
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {formatMoney(response.result.actualSurplus)}
                </div>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {response.result.isDeficit
                    ? ui.kpiSurplusDeficitLabel
                    : response.result.meetsSavingsGoal
                      ? ui.kpiSurplusGoalMet(formatMoney(response.result.monthlySavingsGoal))
                      : ui.kpiSurplusGoalShort(
                          formatMoney(Math.abs(response.result.savingsGoalDiff))
                        )}
                </span>
              </div>

              {/* Savings Rate */}
              <div className="card p-4 flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {ui.kpiSavingsRateTitle}
                  </span>
                  <span
                    className={`text-[11px] px-2 py-0.5 rounded-full border font-semibold ${ratingBadgeClass(
                      response.result.savingsRating
                    )}`}
                  >
                    {ui.ratingLabels[response.result.savingsRating]} (
                    {ui.ratingThresholds[response.result.savingsRating]})
                  </span>
                </div>
                <div className="text-2xl font-extrabold font-mono text-gray-900 dark:text-gray-100">
                  {response.result.actualSavingsRate.toFixed(1)}%
                </div>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {response.result.ratios.needsPct}/{response.result.ratios.wantsPct}/
                  {response.result.ratios.savingsPct}
                </span>
              </div>

              {/* Total Actual Expenses */}
              <div className="card p-4 flex flex-col gap-1.5">
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.kpiExpensesTitle}
                </span>
                <div
                  className={`text-2xl font-extrabold font-mono ${
                    response.result.expenseDiff > 0.005
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-gray-900 dark:text-gray-100'
                  }`}
                >
                  {formatMoney(response.result.totalActualExpenses)}
                </div>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiExpensesSub(
                    formatMoney(response.result.totalSuggestedExpenses),
                    formatSignedMoney(response.result.expenseDiff)
                  )}
                </span>
              </div>

              {/* Annual Savings Forecast */}
              <div className="card p-4 flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {ui.kpiAnnualTitle}
                  </span>
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
                </div>
                <div
                  className={`text-2xl font-extrabold font-mono ${
                    response.result.annualSavingsForecast < 0
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {formatMoney(response.result.annualSavingsForecast)}
                </div>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiAnnualSub(formatMoney(response.result.annualSavingsGoal))}
                </span>
              </div>
            </div>

            {/* 3-Bucket Structure Comparison */}
            <div className="card p-5 flex flex-col gap-4">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.bucketTitle}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  {
                    key: 'needs',
                    label: ui.bucketNeeds,
                    targetPct: response.result.ratios.needsPct,
                    actualPct: response.result.groups.needs.actualIncomePct,
                    suggested: response.result.groups.needs.suggestedAmount,
                    actual: response.result.groups.needs.actualAmount,
                    isOver: response.result.groups.needs.isOverBudget,
                    barClass: 'bg-blue-500',
                  },
                  {
                    key: 'wants',
                    label: ui.bucketWants,
                    targetPct: response.result.ratios.wantsPct,
                    actualPct: response.result.groups.wants.actualIncomePct,
                    suggested: response.result.groups.wants.suggestedAmount,
                    actual: response.result.groups.wants.actualAmount,
                    isOver: response.result.groups.wants.isOverBudget,
                    barClass: 'bg-violet-500',
                  },
                  {
                    key: 'savings',
                    label: ui.bucketSavings,
                    targetPct: response.result.ratios.savingsPct,
                    actualPct: response.result.actualSavingsRate,
                    suggested: response.result.suggestedSavings,
                    actual: response.result.actualSurplus,
                    isOver: response.result.actualSurplus < response.result.suggestedSavings - 0.005,
                    barClass: 'bg-emerald-500',
                  },
                ].map(bucket => {
                  const pctWidth = Math.max(0, Math.min(100, bucket.actualPct))
                  return (
                    <div
                      key={bucket.key}
                      className="p-3.5 rounded-xl border border-gray-200 dark:border-gray-800 flex flex-col gap-2"
                    >
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-gray-800 dark:text-gray-200">{bucket.label}</span>
                        <span
                          className={
                            bucket.isOver
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }
                        >
                          {ui.bucketTargetVsActual(
                            bucket.targetPct,
                            bucket.actualPct.toFixed(1)
                          )}
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between font-mono text-sm">
                        <span className="font-bold text-gray-900 dark:text-gray-100">
                          {formatMoney(bucket.actual)}
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          / {formatMoney(bucket.suggested)}
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            bucket.isOver ? 'bg-rose-500' : bucket.barClass
                          }`}
                          style={{ width: `${pctWidth}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Donut Chart Card (Suggested vs Actual Switchable) */}
            <div className="card p-5 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100">
                  <PieChart className="w-4 h-4 text-brand-500" />
                  <h3>{ui.donutTitle}</h3>
                </div>
                <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 p-0.5 bg-gray-50 dark:bg-gray-900">
                  <button
                    type="button"
                    onClick={() => setDonutMode('suggested')}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                      donutMode === 'suggested'
                        ? 'bg-white dark:bg-gray-800 text-brand-600 dark:text-brand-400 shadow-sm'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                    }`}
                  >
                    {ui.donutModeSuggested}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDonutMode('actual')}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                      donutMode === 'actual'
                        ? 'bg-white dark:bg-gray-800 text-brand-600 dark:text-brand-400 shadow-sm'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                    }`}
                  >
                    {ui.donutModeActual}
                  </button>
                </div>
              </div>

              {donutData && donutData.centerAmount <= 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400 py-6 text-center">
                  {ui.donutEmptyNote}
                </p>
              ) : (
                donutData && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                    {/* SVG Donut */}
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
                            return donutData.segments
                              .filter(seg => seg.ratio > 0)
                              .map(seg => {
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
                            {donutData.centerLabel}
                          </span>
                          <span className="text-base font-extrabold font-mono text-gray-900 dark:text-gray-100 mt-0.5">
                            {formatMoney(donutData.centerAmount)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Legend */}
                    <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {donutData.segments.map(seg => (
                        <div
                          key={seg.id}
                          className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${seg.dot}`} />
                            <span className="text-xs font-medium text-gray-700 dark:text-gray-300 truncate">
                              {seg.label}
                            </span>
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
                )
              )}
            </div>

            {/* Category Detail Table */}
            <div className="card p-5 flex flex-col gap-3">
              <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {ui.tableTitle}
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                      <th className="py-2.5 px-3 text-left font-medium">{ui.colCategory}</th>
                      <th className="py-2.5 px-3 text-center font-medium">{ui.colGroup}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colSuggested}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colActual}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colDiff}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colStatus}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                    {response.result.categories.map(cat => (
                      <tr
                        key={cat.key}
                        className={
                          cat.isOverBudget
                            ? 'bg-rose-50/60 dark:bg-rose-950/20'
                            : 'hover:bg-gray-50/70 dark:hover:bg-gray-900/40'
                        }
                      >
                        <td className="py-2.5 px-3 font-medium text-gray-900 dark:text-gray-100">
                          <div className="flex items-center gap-2">
                            <span className={`w-2 h-2 rounded-full ${CATEGORY_STYLES[cat.key].dot}`} />
                            <span>{ui.categories[cat.key]}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span
                            className={`text-[11px] px-2 py-0.5 rounded font-medium ${
                              cat.group === 'needs'
                                ? 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                                : 'bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300'
                            }`}
                          >
                            {cat.group === 'needs' ? ui.needsGroupTag : ui.wantsGroupTag}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-gray-700 dark:text-gray-300">
                          {formatMoney(cat.suggestedAmount)}{' '}
                          <span className="text-[11px] text-gray-400">
                            ({cat.incomeSharePct.toFixed(1)}%)
                          </span>
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right font-mono font-semibold ${
                            cat.isOverBudget
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-gray-900 dark:text-gray-100'
                          }`}
                        >
                          {formatMoney(cat.actualAmount)}
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right font-mono font-semibold ${
                            cat.isOverBudget
                              ? 'text-rose-600 dark:text-rose-400'
                              : cat.diff < -0.005
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-gray-500 dark:text-gray-400'
                          }`}
                        >
                          {formatSignedMoney(cat.diff)}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          {cat.isOverBudget ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300">
                              <AlertTriangle className="w-3 h-3" />
                              {ui.statusOver(formatMoney(cat.diff))}
                            </span>
                          ) : cat.diff < -0.005 ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                              {ui.statusSaved(formatMoney(Math.abs(cat.diff)))}
                            </span>
                          ) : (
                            <span className="text-xs text-gray-500 dark:text-gray-400">
                              {ui.statusOnBudget}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-gray-200 dark:border-gray-700 font-semibold bg-gray-50/70 dark:bg-gray-900/50">
                      <td className="py-2.5 px-3 text-gray-900 dark:text-gray-100" colSpan={2}>
                        {ui.totalExpensesRow}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-gray-700 dark:text-gray-300">
                        {formatMoney(response.result.totalSuggestedExpenses)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-gray-900 dark:text-gray-100">
                        {formatMoney(response.result.totalActualExpenses)}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono ${
                          response.result.expenseDiff > 0.005
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {formatSignedMoney(response.result.expenseDiff)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-xs text-gray-500 dark:text-gray-400">
                        —
                      </td>
                    </tr>
                    <tr className="border-t border-gray-200 dark:border-gray-800 font-semibold">
                      <td className="py-2.5 px-3 text-gray-900 dark:text-gray-100" colSpan={2}>
                        {ui.surplusRow}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-gray-700 dark:text-gray-300">
                        {formatMoney(response.result.suggestedSavings)}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono ${
                          response.result.isDeficit
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {formatMoney(response.result.actualSurplus)}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono ${
                          response.result.suggestedSavingsDiff < -0.005
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {formatSignedMoney(response.result.suggestedSavingsDiff)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs text-gray-600 dark:text-gray-300">
                        {response.result.actualSavingsRate.toFixed(1)}%
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            {/* Overspending Alerts & Financial Advice */}
            <div className="card p-5 flex flex-col gap-4">
              <div className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <h3>{ui.adviceTitle}</h3>
              </div>

              {response.result.isDeficit && (
                <div className="p-3.5 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30 flex items-start gap-2.5 text-sm text-rose-800 dark:text-rose-200">
                  <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
                  <span>
                    {ui.deficitAlertText(formatMoney(Math.abs(response.result.actualSurplus)))}
                  </span>
                </div>
              )}

              {response.result.overspentCategories.length > 0 ? (
                <div className="p-3.5 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50/40 dark:bg-rose-950/20 flex flex-col gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-rose-700 dark:text-rose-300">
                    <AlertTriangle className="w-4 h-4" />
                    <span>
                      {ui.overspentAlertTitle(response.result.overspentCategories.length)}
                    </span>
                  </div>
                  <ul className="list-disc pl-5 flex flex-col gap-1 text-xs text-rose-700 dark:text-rose-300">
                    {response.result.overspentCategories.map(item => (
                      <li key={item.key}>
                        {ui.overspentItemText(
                          ui.categories[item.key],
                          formatMoney(item.actualAmount),
                          formatMoney(item.suggestedAmount),
                          formatMoney(item.diff)
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="p-3 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/20 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  <span>{ui.noOverspentText}</span>
                </div>
              )}

              <div className="p-3.5 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-900/40 flex flex-col gap-2 text-sm text-gray-700 dark:text-gray-300">
                <div className="flex items-center gap-2">
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full border font-semibold ${ratingBadgeClass(
                      response.result.savingsRating
                    )}`}
                  >
                    {ui.ratingLabels[response.result.savingsRating]}
                  </span>
                  <span className="font-medium">
                    {ui.ratingSummary[response.result.savingsRating](
                      response.result.actualSavingsRate.toFixed(1)
                    )}
                  </span>
                </div>
                <div className="text-xs text-gray-600 dark:text-gray-400">
                  {response.result.meetsSavingsGoal
                    ? ui.goalStatusMeet(
                        formatMoney(response.result.actualSurplus),
                        formatMoney(response.result.monthlySavingsGoal)
                      )
                    : ui.goalStatusMiss(
                        formatMoney(response.result.actualSurplus),
                        formatMoney(response.result.monthlySavingsGoal),
                        formatMoney(Math.abs(response.result.savingsGoalDiff))
                      )}
                </div>
              </div>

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
