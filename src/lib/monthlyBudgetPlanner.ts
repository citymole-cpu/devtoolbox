export type BudgetRuleType = 'classic_50_30_20' | 'conservative_60_20_20' | 'custom'

export type BudgetGroupKey = 'needs' | 'wants' | 'savings'

export type BudgetCategoryKey =
  | 'housing'
  | 'dining'
  | 'transport'
  | 'medical'
  | 'entertainment'
  | 'shopping'
  | 'education'
  | 'other'

export type SavingsRating = 'low' | 'good' | 'excellent'

export type MonthlyBudgetErrorCode =
  | 'empty_income'
  | 'invalid_income'
  | 'negative_income'
  | 'income_too_large'
  | 'invalid_savings_goal'
  | 'negative_savings_goal'
  | 'savings_goal_too_large'
  | 'invalid_custom_ratio'
  | 'negative_custom_ratio'
  | 'custom_ratio_out_of_range'
  | 'custom_ratio_sum_not_100'
  | 'invalid_expense'
  | 'negative_expense'
  | 'expense_too_large'

export interface BudgetCategoryConfig {
  key: BudgetCategoryKey
  group: 'needs' | 'wants'
  groupWeight: number
}

export const BUDGET_CATEGORIES: BudgetCategoryConfig[] = [
  { key: 'housing', group: 'needs', groupWeight: 0.56 },
  { key: 'dining', group: 'needs', groupWeight: 0.24 },
  { key: 'transport', group: 'needs', groupWeight: 0.12 },
  { key: 'medical', group: 'needs', groupWeight: 0.08 },
  { key: 'entertainment', group: 'wants', groupWeight: 0.30 },
  { key: 'shopping', group: 'wants', groupWeight: 0.35 },
  { key: 'education', group: 'wants', groupWeight: 0.20 },
  { key: 'other', group: 'wants', groupWeight: 0.15 },
]

export const MAX_MONTHLY_AMOUNT = 100_000_000

export interface BudgetRuleRatios {
  needsPct: number
  wantsPct: number
  savingsPct: number
}

export const PRESET_RULE_RATIOS: Record<Exclude<BudgetRuleType, 'custom'>, BudgetRuleRatios> = {
  classic_50_30_20: { needsPct: 50, wantsPct: 30, savingsPct: 20 },
  conservative_60_20_20: { needsPct: 60, wantsPct: 20, savingsPct: 20 },
}

export type ExpenseMap = Record<BudgetCategoryKey, number>

export interface MonthlyBudgetInput {
  monthlyIncome: number
  budgetRule: BudgetRuleType
  customRatios?: BudgetRuleRatios
  expenses: ExpenseMap
  monthlySavingsGoal: number
}

export interface MonthlyBudgetPreset {
  id: string
  monthlyIncome: number
  budgetRule: BudgetRuleType
  customRatios: BudgetRuleRatios
  monthlySavingsGoal: number
  expenses: ExpenseMap
}

export const MONTHLY_BUDGET_PRESETS: MonthlyBudgetPreset[] = [
  {
    id: 'classic_10k',
    monthlyIncome: 10000,
    budgetRule: 'classic_50_30_20',
    customRatios: { needsPct: 50, wantsPct: 30, savingsPct: 20 },
    monthlySavingsGoal: 2000,
    expenses: {
      housing: 2800,
      dining: 1200,
      transport: 600,
      medical: 400,
      entertainment: 800,
      shopping: 900,
      education: 500,
      other: 300,
    },
  },
  {
    id: 'housing_over_8k',
    monthlyIncome: 8000,
    budgetRule: 'classic_50_30_20',
    customRatios: { needsPct: 50, wantsPct: 30, savingsPct: 20 },
    monthlySavingsGoal: 1600,
    expenses: {
      housing: 3200,
      dining: 1300,
      transport: 500,
      medical: 200,
      entertainment: 700,
      shopping: 900,
      education: 300,
      other: 300,
    },
  },
  {
    id: 'family_20k',
    monthlyIncome: 20000,
    budgetRule: 'conservative_60_20_20',
    customRatios: { needsPct: 60, wantsPct: 20, savingsPct: 20 },
    monthlySavingsGoal: 4000,
    expenses: {
      housing: 6500,
      dining: 2800,
      transport: 1200,
      medical: 800,
      entertainment: 1000,
      shopping: 1400,
      education: 1500,
      other: 600,
    },
  },
  {
    id: 'high_save_15k',
    monthlyIncome: 15000,
    budgetRule: 'custom',
    customRatios: { needsPct: 45, wantsPct: 25, savingsPct: 30 },
    monthlySavingsGoal: 4500,
    expenses: {
      housing: 3600,
      dining: 1600,
      transport: 700,
      medical: 400,
      entertainment: 900,
      shopping: 1100,
      education: 800,
      other: 400,
    },
  },
]

export interface CategoryBudgetResult {
  key: BudgetCategoryKey
  group: 'needs' | 'wants'
  groupWeight: number
  incomeSharePct: number
  suggestedAmount: number
  actualAmount: number
  diff: number
  usagePct: number | null
  actualIncomePct: number
  actualExpenseSharePct: number
  isOverBudget: boolean
}

export interface GroupBudgetSummary {
  group: 'needs' | 'wants'
  targetPct: number
  suggestedAmount: number
  actualAmount: number
  diff: number
  actualIncomePct: number
  isOverBudget: boolean
}

export interface MonthlyBudgetResult {
  monthlyIncome: number
  isZeroIncome: boolean
  budgetRule: BudgetRuleType
  ratios: BudgetRuleRatios
  categories: CategoryBudgetResult[]
  overspentCategories: CategoryBudgetResult[]
  groups: {
    needs: GroupBudgetSummary
    wants: GroupBudgetSummary
  }
  totalSuggestedExpenses: number
  totalActualExpenses: number
  expenseDiff: number
  suggestedSavings: number
  monthlySavingsGoal: number
  actualSurplus: number
  isDeficit: boolean
  actualSavingsRate: number
  savingsRating: SavingsRating
  savingsGoalDiff: number
  meetsSavingsGoal: boolean
  suggestedSavingsDiff: number
  meetsRuleSavings: boolean
  annualSavingsForecast: number
  annualSavingsGoal: number
  annualSuggestedSavings: number
  annualIncome: number
  annualExpenses: number
}

export interface MonthlyBudgetCalculationOutput {
  ok: true
  result: MonthlyBudgetResult
}

export interface MonthlyBudgetValidationFailure {
  ok: false
  error: MonthlyBudgetErrorCode
  errorField?: BudgetCategoryKey | 'needsPct' | 'wantsPct' | 'savingsPct'
  customRatioSum?: number
}

export type MonthlyBudgetResponse =
  | MonthlyBudgetCalculationOutput
  | MonthlyBudgetValidationFailure

export interface MonthlyBudgetRawInput {
  monthlyIncome: string
  budgetRule: BudgetRuleType
  customNeedsPct: string
  customWantsPct: string
  customSavingsPct: string
  monthlySavingsGoal: string
  expenses: Record<BudgetCategoryKey, string>
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

function parseFiniteNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (trimmed === '') return null
  const parsed = Number(trimmed)
  if (!Number.isFinite(parsed)) return NaN
  return parsed
}

export function getSavingsRating(savingsRate: number): SavingsRating {
  if (savingsRate < 10) return 'low'
  if (savingsRate < 20) return 'good'
  return 'excellent'
}

export function validateAndCalculateMonthlyBudget(
  input: MonthlyBudgetInput
): MonthlyBudgetResponse {
  if (!Number.isFinite(input.monthlyIncome)) {
    return { ok: false, error: 'invalid_income' }
  }
  if (input.monthlyIncome < 0) {
    return { ok: false, error: 'negative_income' }
  }
  if (input.monthlyIncome > MAX_MONTHLY_AMOUNT) {
    return { ok: false, error: 'income_too_large' }
  }

  if (!Number.isFinite(input.monthlySavingsGoal)) {
    return { ok: false, error: 'invalid_savings_goal' }
  }
  if (input.monthlySavingsGoal < 0) {
    return { ok: false, error: 'negative_savings_goal' }
  }
  if (input.monthlySavingsGoal > MAX_MONTHLY_AMOUNT) {
    return { ok: false, error: 'savings_goal_too_large' }
  }

  let ratios: BudgetRuleRatios
  if (input.budgetRule === 'custom') {
    const custom = input.customRatios
    if (!custom) {
      return { ok: false, error: 'invalid_custom_ratio' }
    }
    const fields: Array<['needsPct' | 'wantsPct' | 'savingsPct', number]> = [
      ['needsPct', custom.needsPct],
      ['wantsPct', custom.wantsPct],
      ['savingsPct', custom.savingsPct],
    ]
    for (const [field, val] of fields) {
      if (!Number.isFinite(val)) {
        return { ok: false, error: 'invalid_custom_ratio', errorField: field }
      }
      if (val < 0) {
        return { ok: false, error: 'negative_custom_ratio', errorField: field }
      }
      if (val > 100) {
        return { ok: false, error: 'custom_ratio_out_of_range', errorField: field }
      }
    }
    const sum = round2(custom.needsPct + custom.wantsPct + custom.savingsPct)
    if (Math.abs(sum - 100) > 0.01) {
      return {
        ok: false,
        error: 'custom_ratio_sum_not_100',
        customRatioSum: sum,
      }
    }
    ratios = {
      needsPct: round2(custom.needsPct),
      wantsPct: round2(custom.wantsPct),
      savingsPct: round2(custom.savingsPct),
    }
  } else {
    ratios = PRESET_RULE_RATIOS[input.budgetRule]
  }

  for (const cat of BUDGET_CATEGORIES) {
    const val = input.expenses[cat.key]
    if (!Number.isFinite(val)) {
      return { ok: false, error: 'invalid_expense', errorField: cat.key }
    }
    if (val < 0) {
      return { ok: false, error: 'negative_expense', errorField: cat.key }
    }
    if (val > MAX_MONTHLY_AMOUNT) {
      return { ok: false, error: 'expense_too_large', errorField: cat.key }
    }
  }

  const income = round2(input.monthlyIncome)
  const isZeroIncome = income === 0
  const totalActualExpenses = round2(
    BUDGET_CATEGORIES.reduce((sum, cat) => sum + input.expenses[cat.key], 0)
  )

  const categories: CategoryBudgetResult[] = BUDGET_CATEGORIES.map(cat => {
    const groupTargetPct = cat.group === 'needs' ? ratios.needsPct : ratios.wantsPct
    const incomeSharePct = round2(groupTargetPct * cat.groupWeight)
    const suggestedAmount = round2((income * groupTargetPct * cat.groupWeight) / 100)
    const actualAmount = round2(input.expenses[cat.key])
    const diff = round2(actualAmount - suggestedAmount)
    const isOverBudget = diff > 0.005
    const usagePct =
      suggestedAmount > 0
        ? round2((actualAmount / suggestedAmount) * 100)
        : actualAmount > 0
          ? null
          : 0
    const actualIncomePct = income > 0 ? round2((actualAmount / income) * 100) : 0
    const actualExpenseSharePct =
      totalActualExpenses > 0 ? round2((actualAmount / totalActualExpenses) * 100) : 0

    return {
      key: cat.key,
      group: cat.group,
      groupWeight: cat.groupWeight,
      incomeSharePct,
      suggestedAmount,
      actualAmount,
      diff,
      usagePct,
      actualIncomePct,
      actualExpenseSharePct,
      isOverBudget,
    }
  })

  const buildGroupSummary = (group: 'needs' | 'wants'): GroupBudgetSummary => {
    const targetPct = group === 'needs' ? ratios.needsPct : ratios.wantsPct
    const suggestedAmount = round2((income * targetPct) / 100)
    const actualAmount = round2(
      categories
        .filter(c => c.group === group)
        .reduce((sum, c) => sum + c.actualAmount, 0)
    )
    const diff = round2(actualAmount - suggestedAmount)
    return {
      group,
      targetPct,
      suggestedAmount,
      actualAmount,
      diff,
      actualIncomePct: income > 0 ? round2((actualAmount / income) * 100) : 0,
      isOverBudget: diff > 0.005,
    }
  }

  const needsSummary = buildGroupSummary('needs')
  const wantsSummary = buildGroupSummary('wants')

  const totalSuggestedExpenses = round2(
    needsSummary.suggestedAmount + wantsSummary.suggestedAmount
  )
  const expenseDiff = round2(totalActualExpenses - totalSuggestedExpenses)
  const suggestedSavings = round2((income * ratios.savingsPct) / 100)
  const monthlySavingsGoal = round2(input.monthlySavingsGoal)
  const actualSurplus = round2(income - totalActualExpenses)
  const isDeficit = actualSurplus < 0
  const actualSavingsRate = income > 0 ? round2((actualSurplus / income) * 100) : 0
  const savingsRating = getSavingsRating(actualSavingsRate)
  const savingsGoalDiff = round2(actualSurplus - monthlySavingsGoal)
  const suggestedSavingsDiff = round2(actualSurplus - suggestedSavings)

  const overspentCategories = categories
    .filter(c => c.isOverBudget)
    .sort((a, b) => b.diff - a.diff)

  return {
    ok: true,
    result: {
      monthlyIncome: income,
      isZeroIncome,
      budgetRule: input.budgetRule,
      ratios,
      categories,
      overspentCategories,
      groups: {
        needs: needsSummary,
        wants: wantsSummary,
      },
      totalSuggestedExpenses,
      totalActualExpenses,
      expenseDiff,
      suggestedSavings,
      monthlySavingsGoal,
      actualSurplus,
      isDeficit,
      actualSavingsRate,
      savingsRating,
      savingsGoalDiff,
      meetsSavingsGoal: savingsGoalDiff >= -0.005,
      suggestedSavingsDiff,
      meetsRuleSavings: suggestedSavingsDiff >= -0.005,
      annualSavingsForecast: round2(actualSurplus * 12),
      annualSavingsGoal: round2(monthlySavingsGoal * 12),
      annualSuggestedSavings: round2(suggestedSavings * 12),
      annualIncome: round2(income * 12),
      annualExpenses: round2(totalActualExpenses * 12),
    },
  }
}

export function parseAndCalculateMonthlyBudget(
  raw: MonthlyBudgetRawInput
): MonthlyBudgetResponse {
  const incomeParsed = parseFiniteNumber(raw.monthlyIncome)
  if (incomeParsed === null) {
    return { ok: false, error: 'empty_income' }
  }
  if (Number.isNaN(incomeParsed)) {
    return { ok: false, error: 'invalid_income' }
  }

  const goalParsed = parseFiniteNumber(raw.monthlySavingsGoal)
  const monthlySavingsGoal = goalParsed === null ? 0 : goalParsed
  if (Number.isNaN(monthlySavingsGoal)) {
    return { ok: false, error: 'invalid_savings_goal' }
  }

  let customRatios: BudgetRuleRatios | undefined
  if (raw.budgetRule === 'custom') {
    const nParsed = parseFiniteNumber(raw.customNeedsPct)
    const wParsed = parseFiniteNumber(raw.customWantsPct)
    const sParsed = parseFiniteNumber(raw.customSavingsPct)

    if (nParsed === null || Number.isNaN(nParsed)) {
      return { ok: false, error: 'invalid_custom_ratio', errorField: 'needsPct' }
    }
    if (wParsed === null || Number.isNaN(wParsed)) {
      return { ok: false, error: 'invalid_custom_ratio', errorField: 'wantsPct' }
    }
    if (sParsed === null || Number.isNaN(sParsed)) {
      return { ok: false, error: 'invalid_custom_ratio', errorField: 'savingsPct' }
    }
    customRatios = {
      needsPct: nParsed,
      wantsPct: wParsed,
      savingsPct: sParsed,
    }
  }

  const expenses = {} as ExpenseMap
  for (const cat of BUDGET_CATEGORIES) {
    const valParsed = parseFiniteNumber(raw.expenses[cat.key] ?? '')
    if (valParsed === null) {
      expenses[cat.key] = 0
    } else if (Number.isNaN(valParsed)) {
      return { ok: false, error: 'invalid_expense', errorField: cat.key }
    } else {
      expenses[cat.key] = valParsed
    }
  }

  return validateAndCalculateMonthlyBudget({
    monthlyIncome: incomeParsed,
    budgetRule: raw.budgetRule,
    customRatios,
    expenses,
    monthlySavingsGoal,
  })
}
