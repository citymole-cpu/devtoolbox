export type ExpenseCategoryKey =
  | 'housing'
  | 'living'
  | 'dependents'
  | 'insurance'
  | 'other'

export type IncomeStabilityKey =
  | 'dual_income'
  | 'single_income'
  | 'freelance'
  | 'self_employed'

export type CoverageTierMonths = 3 | 6 | 9 | 12
export type TargetTierMode = 'auto' | CoverageTierMonths
export type DebtBurdenLevel = 'low' | 'moderate' | 'high'
export type StorageLayerKey = 'demand' | 'money_market' | 'short_term_deposit'

export type EmergencyFundConclusionCode =
  | 'zero_expense'
  | 'already_reached'
  | 'zero_contribution'
  | 'unreachable_horizon'
  | 'on_track_fast'
  | 'on_track_moderate'
  | 'on_track_slow'

export type EmergencyFundErrorField =
  | ExpenseCategoryKey
  | 'monthlyIncome'
  | 'existingSavings'
  | 'monthlyContribution'
  | 'annualYieldPct'

export type EmergencyFundErrorCode =
  | 'empty_yield'
  | 'invalid_number'
  | 'negative_value'
  | 'value_too_large'
  | 'yield_out_of_range'

export const EXPENSE_CATEGORIES: ExpenseCategoryKey[] = [
  'housing',
  'living',
  'dependents',
  'insurance',
  'other',
]

export const INCOME_STABILITY_OPTIONS: IncomeStabilityKey[] = [
  'dual_income',
  'single_income',
  'freelance',
  'self_employed',
]

export const COVERAGE_TIERS: CoverageTierMonths[] = [3, 6, 9, 12]

export interface YieldPreset {
  id: 'demand' | 'money_market' | 'short_term_cd'
  ratePct: number
}

export const YIELD_PRESETS: YieldPreset[] = [
  { id: 'demand', ratePct: 0.2 },
  { id: 'money_market', ratePct: 1.8 },
  { id: 'short_term_cd', ratePct: 2.2 },
]

export interface EmergencyScenarioPreset {
  id: string
  expenses: Record<ExpenseCategoryKey, number>
  monthlyIncome: number
  incomeStability: IncomeStabilityKey
  existingSavings: number
  monthlyContribution: number
  annualYieldPct: number
}

export const EMERGENCY_SCENARIO_PRESETS: EmergencyScenarioPreset[] = [
  {
    id: 'dual_income_15k',
    expenses: {
      housing: 6000,
      living: 5000,
      dependents: 2000,
      insurance: 1000,
      other: 1000,
    },
    monthlyIncome: 28000,
    incomeStability: 'dual_income',
    existingSavings: 30000,
    monthlyContribution: 5000,
    annualYieldPct: 1.8,
  },
  {
    id: 'freelance_single',
    expenses: {
      housing: 4000,
      living: 3500,
      dependents: 1000,
      insurance: 800,
      other: 700,
    },
    monthlyIncome: 18000,
    incomeStability: 'freelance',
    existingSavings: 25000,
    monthlyContribution: 4000,
    annualYieldPct: 1.8,
  },
  {
    id: 'single_income_family',
    expenses: {
      housing: 5500,
      living: 4000,
      dependents: 2500,
      insurance: 1200,
      other: 800,
    },
    monthlyIncome: 22000,
    incomeStability: 'single_income',
    existingSavings: 40000,
    monthlyContribution: 3500,
    annualYieldPct: 1.8,
  },
  {
    id: 'self_employed_high',
    expenses: {
      housing: 6000,
      living: 4500,
      dependents: 2000,
      insurance: 1500,
      other: 1000,
    },
    monthlyIncome: 30000,
    incomeStability: 'self_employed',
    existingSavings: 60000,
    monthlyContribution: 6000,
    annualYieldPct: 2.2,
  },
]

export const MAX_MONEY_AMOUNT = 1_000_000_000
export const MAX_YIELD_PCT = 50
const MAX_SIMULATION_MONTHS = 600

export interface EmergencyFundInput {
  expenses: Record<ExpenseCategoryKey, number>
  monthlyIncome: number
  incomeStability: IncomeStabilityKey
  existingSavings: number
  monthlyContribution: number
  annualYieldPct: number
  targetTierMode: TargetTierMode
}

export interface EmergencyFundRawInput {
  expenses: Record<ExpenseCategoryKey, string>
  monthlyIncome: string
  incomeStability: IncomeStabilityKey
  existingSavings: string
  monthlyContribution: string
  annualYieldPct: string
  targetTierMode: TargetTierMode
}

export interface ExpenseBreakdownItem {
  key: ExpenseCategoryKey
  amount: number
  sharePct: number
}

export interface TierComparisonItem {
  months: CoverageTierMonths
  targetAmount: number
  gap: number
  surplus: number
  isCovered: boolean
  monthsToReach: number | null
  isRecommended: boolean
  isSelected: boolean
}

export interface StorageLayerItem {
  key: StorageLayerKey
  sharePct: number
  refYieldPct: number
  targetAmount: number
  currentAmount: number
  estimatedAnnualInterest: number
}

export interface MonthlyProjectionPoint {
  month: number
  balance: number
  principal: number
  yieldEarned: number
  targetAmount: number
}

export interface EmergencyFundResult {
  expenses: ExpenseBreakdownItem[]
  totalMonthlyExpense: number
  monthlyIncome: number
  incomeStability: IncomeStabilityKey
  existingSavings: number
  monthlyContribution: number
  annualYieldPct: number
  targetTierMode: TargetTierMode
  autoRecommendedMonths: CoverageTierMonths
  effectiveTargetMonths: CoverageTierMonths
  debtBurdenLevel: DebtBurdenLevel
  housingRatioPct: number | null
  expenseToIncomeRatioPct: number | null
  monthlySurplusCapacity: number
  isContributionExceedsSurplus: boolean
  recommendedTarget: number
  autoRecommendedTarget: number
  currentCoverageMonths: number | null
  fundingGap: number
  surplus: number
  completionPct: number
  isZeroExpense: boolean
  isGoalReached: boolean
  monthsToReachTarget: number | null
  suggestedMonthlyFor12Months: number
  tierComparisons: TierComparisonItem[]
  storageLayers: StorageLayerItem[]
  blendedRefYieldPct: number
  estimatedAnnualInterestAtTarget: number
  projectionSeries: MonthlyProjectionPoint[]
  conclusionCode: EmergencyFundConclusionCode
}

export type EmergencyFundParseResponse =
  | { result: EmergencyFundResult }
  | { error: EmergencyFundErrorCode; errorField: EmergencyFundErrorField }

function roundMoney(val: number): number {
  return Math.round(val * 100) / 100
}

function parseOptionalNumber(
  raw: string,
  field: EmergencyFundErrorField,
  allowEmptyAsZero = true
): { value: number } | { error: EmergencyFundErrorCode; errorField: EmergencyFundErrorField } {
  const trimmed = raw.trim()
  if (trimmed === '') {
    if (allowEmptyAsZero) {
      return { value: 0 }
    }
    return { error: 'empty_yield', errorField: field }
  }
  const num = Number(trimmed)
  if (!Number.isFinite(num)) {
    return { error: 'invalid_number', errorField: field }
  }
  if (num < 0) {
    return { error: 'negative_value', errorField: field }
  }
  if (field === 'annualYieldPct') {
    if (num > MAX_YIELD_PCT) {
      return { error: 'yield_out_of_range', errorField: field }
    }
  } else if (num > MAX_MONEY_AMOUNT) {
    return { error: 'value_too_large', errorField: field }
  }
  return { value: num }
}

/**
 * Assess debt & household fixed-expense pressure to weight the base coverage tier.
 */
export function assessDebtAndRecommendation(
  incomeStability: IncomeStabilityKey,
  monthlyIncome: number,
  housingExpense: number,
  dependentsExpense: number,
  totalMonthlyExpense: number
): {
  autoRecommendedMonths: CoverageTierMonths
  debtBurdenLevel: DebtBurdenLevel
  housingRatioPct: number | null
  expenseToIncomeRatioPct: number | null
} {
  const housingRatio = monthlyIncome > 0 ? housingExpense / monthlyIncome : null
  const expenseRatio = monthlyIncome > 0 ? totalMonthlyExpense / monthlyIncome : null

  let debtBurdenLevel: DebtBurdenLevel = 'low'
  if (
    (housingRatio !== null && housingRatio >= 0.4) ||
    (expenseRatio !== null && expenseRatio >= 0.75)
  ) {
    debtBurdenLevel = 'high'
  } else if (
    (housingRatio !== null && housingRatio >= 0.25) ||
    (expenseRatio !== null && expenseRatio >= 0.5) ||
    (housingExpense > 0 && dependentsExpense > 0)
  ) {
    debtBurdenLevel = 'moderate'
  }

  let baseMonths: number
  switch (incomeStability) {
    case 'dual_income':
      baseMonths = 3
      if (debtBurdenLevel !== 'low' && totalMonthlyExpense > 0) {
        baseMonths = 6
      }
      break
    case 'single_income':
      baseMonths = 6
      if (debtBurdenLevel === 'high' && totalMonthlyExpense > 0) {
        baseMonths = 9
      }
      break
    case 'freelance':
      baseMonths = 9
      if (
        totalMonthlyExpense > 0 &&
        ((housingRatio !== null && housingRatio >= 0.45) ||
          (expenseRatio !== null && expenseRatio >= 0.8))
      ) {
        baseMonths = 12
      }
      break
    case 'self_employed':
      baseMonths = 12
      break
  }

  const clampedMonths = Math.min(12, Math.max(3, baseMonths)) as CoverageTierMonths

  return {
    autoRecommendedMonths: clampedMonths,
    debtBurdenLevel,
    housingRatioPct: housingRatio !== null ? Math.round(housingRatio * 1000) / 10 : null,
    expenseToIncomeRatioPct: expenseRatio !== null ? Math.round(expenseRatio * 1000) / 10 : null,
  }
}

/**
 * Simulate months required to reach a target savings amount with monthly compounding.
 */
export function simulateMonthsToReach(
  existingSavings: number,
  monthlyContribution: number,
  annualYieldPct: number,
  targetAmount: number
): number | null {
  if (existingSavings >= targetAmount) {
    return 0
  }
  if (monthlyContribution <= 0 && (annualYieldPct <= 0 || existingSavings <= 0)) {
    return null
  }

  const monthlyRate = annualYieldPct / 100 / 12
  let balance = existingSavings
  for (let m = 1; m <= MAX_SIMULATION_MONTHS; m++) {
    balance = balance * (1 + monthlyRate) + monthlyContribution
    if (balance + 1e-6 >= targetAmount) {
      return m
    }
  }
  return null
}

/**
 * Solve required monthly contribution to close gap within targetMonths at given annual yield.
 */
export function solveMonthlyContributionForMonths(
  existingSavings: number,
  annualYieldPct: number,
  targetAmount: number,
  months: number
): number {
  if (existingSavings >= targetAmount || months <= 0) {
    return 0
  }
  const monthlyRate = annualYieldPct / 100 / 12
  if (monthlyRate === 0) {
    return roundMoney(Math.max(0, targetAmount - existingSavings) / months)
  }
  const growthFactor = Math.pow(1 + monthlyRate, months)
  const remaining = targetAmount - existingSavings * growthFactor
  if (remaining <= 0) {
    return 0
  }
  const required = (remaining * monthlyRate) / (growthFactor - 1)
  return roundMoney(Math.max(0, required))
}

export function calculateEmergencyFund(input: EmergencyFundInput): EmergencyFundResult {
  const totalMonthlyExpense = roundMoney(
    EXPENSE_CATEGORIES.reduce((sum, key) => sum + input.expenses[key], 0)
  )

  const expenses: ExpenseBreakdownItem[] = EXPENSE_CATEGORIES.map(key => {
    const amount = roundMoney(input.expenses[key])
    const sharePct =
      totalMonthlyExpense > 0
        ? Math.round((amount / totalMonthlyExpense) * 1000) / 10
        : 0
    return { key, amount, sharePct }
  })

  const {
    autoRecommendedMonths,
    debtBurdenLevel,
    housingRatioPct,
    expenseToIncomeRatioPct,
  } = assessDebtAndRecommendation(
    input.incomeStability,
    input.monthlyIncome,
    input.expenses.housing,
    input.expenses.dependents,
    totalMonthlyExpense
  )

  const effectiveTargetMonths: CoverageTierMonths =
    input.targetTierMode === 'auto' ? autoRecommendedMonths : input.targetTierMode

  const isZeroExpense = totalMonthlyExpense === 0
  const recommendedTarget = roundMoney(totalMonthlyExpense * effectiveTargetMonths)
  const autoRecommendedTarget = roundMoney(totalMonthlyExpense * autoRecommendedMonths)

  const currentCoverageMonths =
    totalMonthlyExpense > 0
      ? Math.round((input.existingSavings / totalMonthlyExpense) * 10) / 10
      : null

  const fundingGap = roundMoney(Math.max(0, recommendedTarget - input.existingSavings))
  const surplus = roundMoney(Math.max(0, input.existingSavings - recommendedTarget))
  const isGoalReached = !isZeroExpense && input.existingSavings >= recommendedTarget
  const completionPct =
    recommendedTarget > 0
      ? Math.min(100, Math.round((input.existingSavings / recommendedTarget) * 1000) / 10)
      : 0

  const monthsToReachTarget = isZeroExpense
    ? 0
    : simulateMonthsToReach(
        input.existingSavings,
        input.monthlyContribution,
        input.annualYieldPct,
        recommendedTarget
      )

  const suggestedMonthlyFor12Months = isZeroExpense
    ? 0
    : solveMonthlyContributionForMonths(
        input.existingSavings,
        input.annualYieldPct,
        recommendedTarget,
        12
      )

  const tierComparisons: TierComparisonItem[] = COVERAGE_TIERS.map(months => {
    const targetAmount = roundMoney(totalMonthlyExpense * months)
    const gap = roundMoney(Math.max(0, targetAmount - input.existingSavings))
    const tierSurplus = roundMoney(Math.max(0, input.existingSavings - targetAmount))
    return {
      months,
      targetAmount,
      gap,
      surplus: tierSurplus,
      isCovered: !isZeroExpense && input.existingSavings >= targetAmount,
      monthsToReach: isZeroExpense
        ? 0
        : simulateMonthsToReach(
            input.existingSavings,
            input.monthlyContribution,
            input.annualYieldPct,
            targetAmount
          ),
      isRecommended: months === autoRecommendedMonths,
      isSelected: months === effectiveTargetMonths,
    }
  })

  // Layered storage strategy: adapt slightly when target is 3 months vs >= 6 months
  const layerSplit =
    effectiveTargetMonths <= 3
      ? [
          { key: 'demand' as StorageLayerKey, sharePct: 30, refYieldPct: 0.2 },
          { key: 'money_market' as StorageLayerKey, sharePct: 50, refYieldPct: 1.8 },
          { key: 'short_term_deposit' as StorageLayerKey, sharePct: 20, refYieldPct: 2.2 },
        ]
      : [
          { key: 'demand' as StorageLayerKey, sharePct: 20, refYieldPct: 0.2 },
          { key: 'money_market' as StorageLayerKey, sharePct: 40, refYieldPct: 1.8 },
          { key: 'short_term_deposit' as StorageLayerKey, sharePct: 40, refYieldPct: 2.2 },
        ]

  const storageLayers: StorageLayerItem[] = layerSplit.map(layer => {
    const targetAmount = roundMoney((recommendedTarget * layer.sharePct) / 100)
    const currentAmount = roundMoney((input.existingSavings * layer.sharePct) / 100)
    const estimatedAnnualInterest = roundMoney((targetAmount * layer.refYieldPct) / 100)
    return {
      key: layer.key,
      sharePct: layer.sharePct,
      refYieldPct: layer.refYieldPct,
      targetAmount,
      currentAmount,
      estimatedAnnualInterest,
    }
  })

  const blendedRefYieldPct =
    Math.round(
      layerSplit.reduce((sum, l) => sum + (l.sharePct / 100) * l.refYieldPct, 0) * 100
    ) / 100

  const estimatedAnnualInterestAtTarget = roundMoney(
    storageLayers.reduce((sum, l) => sum + l.estimatedAnnualInterest, 0)
  )

  const monthlySurplusCapacity = roundMoney(input.monthlyIncome - totalMonthlyExpense)
  const isContributionExceedsSurplus =
    input.monthlyIncome > 0 && input.monthlyContribution > Math.max(0, monthlySurplusCapacity)

  // Build monthly projection curve
  const horizonMonths = isZeroExpense
    ? 12
    : isGoalReached
      ? 12
      : monthsToReachTarget !== null
        ? Math.min(Math.max(monthsToReachTarget, 12), 120)
        : 36

  const monthlyRate = input.annualYieldPct / 100 / 12
  const projectionSeries: MonthlyProjectionPoint[] = [
    {
      month: 0,
      balance: roundMoney(input.existingSavings),
      principal: roundMoney(input.existingSavings),
      yieldEarned: 0,
      targetAmount: recommendedTarget,
    },
  ]

  let balance = input.existingSavings
  let principal = input.existingSavings
  for (let m = 1; m <= horizonMonths; m++) {
    balance = balance * (1 + monthlyRate) + input.monthlyContribution
    principal += input.monthlyContribution
    projectionSeries.push({
      month: m,
      balance: roundMoney(balance),
      principal: roundMoney(principal),
      yieldEarned: roundMoney(Math.max(0, balance - principal)),
      targetAmount: recommendedTarget,
    })
  }

  let conclusionCode: EmergencyFundConclusionCode
  if (isZeroExpense) {
    conclusionCode = 'zero_expense'
  } else if (isGoalReached) {
    conclusionCode = 'already_reached'
  } else if (input.monthlyContribution === 0) {
    conclusionCode = 'zero_contribution'
  } else if (monthsToReachTarget === null) {
    conclusionCode = 'unreachable_horizon'
  } else if (monthsToReachTarget <= 12) {
    conclusionCode = 'on_track_fast'
  } else if (monthsToReachTarget <= 36) {
    conclusionCode = 'on_track_moderate'
  } else {
    conclusionCode = 'on_track_slow'
  }

  return {
    expenses,
    totalMonthlyExpense,
    monthlyIncome: roundMoney(input.monthlyIncome),
    incomeStability: input.incomeStability,
    existingSavings: roundMoney(input.existingSavings),
    monthlyContribution: roundMoney(input.monthlyContribution),
    annualYieldPct: input.annualYieldPct,
    targetTierMode: input.targetTierMode,
    autoRecommendedMonths,
    effectiveTargetMonths,
    debtBurdenLevel,
    housingRatioPct,
    expenseToIncomeRatioPct,
    monthlySurplusCapacity,
    isContributionExceedsSurplus,
    recommendedTarget,
    autoRecommendedTarget,
    currentCoverageMonths,
    fundingGap,
    surplus,
    completionPct,
    isZeroExpense,
    isGoalReached,
    monthsToReachTarget,
    suggestedMonthlyFor12Months,
    tierComparisons,
    storageLayers,
    blendedRefYieldPct,
    estimatedAnnualInterestAtTarget,
    projectionSeries,
    conclusionCode,
  }
}

export function parseAndCalculateEmergencyFund(
  raw: EmergencyFundRawInput
): EmergencyFundParseResponse {
  const expenses = {} as Record<ExpenseCategoryKey, number>
  for (const key of EXPENSE_CATEGORIES) {
    const parsed = parseOptionalNumber(raw.expenses[key], key, true)
    if ('error' in parsed) return parsed
    expenses[key] = parsed.value
  }

  const incomeParsed = parseOptionalNumber(raw.monthlyIncome, 'monthlyIncome', true)
  if ('error' in incomeParsed) return incomeParsed

  const existingParsed = parseOptionalNumber(raw.existingSavings, 'existingSavings', true)
  if ('error' in existingParsed) return existingParsed

  const contribParsed = parseOptionalNumber(
    raw.monthlyContribution,
    'monthlyContribution',
    true
  )
  if ('error' in contribParsed) return contribParsed

  const yieldParsed = parseOptionalNumber(raw.annualYieldPct, 'annualYieldPct', false)
  if ('error' in yieldParsed) return yieldParsed

  const result = calculateEmergencyFund({
    expenses,
    monthlyIncome: incomeParsed.value,
    incomeStability: raw.incomeStability,
    existingSavings: existingParsed.value,
    monthlyContribution: contribParsed.value,
    annualYieldPct: yieldParsed.value,
    targetTierMode: raw.targetTierMode,
  })

  return { result }
}
