export type ChildAgeStageKey = 'preschool' | 'primary' | 'middle'

export type AllocationStrategyKey = 'conservative' | 'balanced' | 'experience'

export type LuckyMoneyPlannerErrorCode =
  | 'empty_child_count'
  | 'invalid_child_count'
  | 'child_count_out_of_range'
  | 'empty_lucky_money'
  | 'invalid_lucky_money'
  | 'lucky_money_out_of_range'
  | 'empty_monthly_allowance'
  | 'invalid_monthly_allowance'
  | 'monthly_allowance_out_of_range'
  | 'empty_allowance_spend_ratio'
  | 'invalid_allowance_spend_ratio'
  | 'allowance_spend_ratio_out_of_range'
  | 'empty_allocation'
  | 'invalid_allocation'
  | 'allocation_out_of_range'
  | 'allocation_sum_not_100'
  | 'empty_interest_rate'
  | 'invalid_interest_rate'
  | 'interest_rate_out_of_range'
  | 'empty_growth_rate'
  | 'invalid_growth_rate'
  | 'growth_rate_out_of_range'

export const MIN_CHILD_COUNT = 1
export const MAX_CHILD_COUNT = 3
export const MAX_LUCKY_MONEY_PER_CHILD = 1_000_000
export const MAX_MONTHLY_ALLOWANCE_PER_CHILD = 100_000
export const MIN_INTEREST_RATE_PCT = 0
export const MAX_INTEREST_RATE_PCT = 5
export const MIN_GROWTH_RATE_PCT = 0
export const MAX_GROWTH_RATE_PCT = 20

export interface AllocationRatio {
  savingsPct: number
  spendingPct: number
  charityPct: number
}

export interface AgeStageGuidance {
  key: ChildAgeStageKey
  recommendedRatio: AllocationRatio
}

export const AGE_STAGE_GUIDANCE: Record<ChildAgeStageKey, AgeStageGuidance> = {
  preschool: {
    key: 'preschool',
    recommendedRatio: { savingsPct: 70, spendingPct: 20, charityPct: 10 },
  },
  primary: {
    key: 'primary',
    recommendedRatio: { savingsPct: 50, spendingPct: 35, charityPct: 15 },
  },
  middle: {
    key: 'middle',
    recommendedRatio: { savingsPct: 45, spendingPct: 40, charityPct: 15 },
  },
}

export interface AllocationStrategyPreset {
  key: AllocationStrategyKey
  ratio: AllocationRatio
}

export const ALLOCATION_STRATEGY_PRESETS: AllocationStrategyPreset[] = [
  {
    key: 'conservative',
    ratio: { savingsPct: 70, spendingPct: 20, charityPct: 10 },
  },
  {
    key: 'balanced',
    ratio: { savingsPct: 50, spendingPct: 35, charityPct: 15 },
  },
  {
    key: 'experience',
    ratio: { savingsPct: 30, spendingPct: 55, charityPct: 15 },
  },
]

export interface LuckyMoneyScenarioPreset {
  id: string
  childCount: number
  annualLuckyMoneyPerChild: number
  monthlyAllowancePerChild: number
  allowanceSpendRatioPct: number
  savingsPct: number
  spendingPct: number
  charityPct: number
  annualInterestRatePct: number
  annualIncomeGrowthPct: number
  ageStage: ChildAgeStageKey
}

export const LUCKY_MONEY_SCENARIO_PRESETS: LuckyMoneyScenarioPreset[] = [
  {
    id: 'primary_single_balanced',
    childCount: 1,
    annualLuckyMoneyPerChild: 4000,
    monthlyAllowancePerChild: 200,
    allowanceSpendRatioPct: 70,
    savingsPct: 50,
    spendingPct: 35,
    charityPct: 15,
    annualInterestRatePct: 2.0,
    annualIncomeGrowthPct: 5,
    ageStage: 'primary',
  },
  {
    id: 'preschool_conservative',
    childCount: 1,
    annualLuckyMoneyPerChild: 6000,
    monthlyAllowancePerChild: 50,
    allowanceSpendRatioPct: 50,
    savingsPct: 70,
    spendingPct: 20,
    charityPct: 10,
    annualInterestRatePct: 2.5,
    annualIncomeGrowthPct: 5,
    ageStage: 'preschool',
  },
  {
    id: 'two_kids_primary_middle',
    childCount: 2,
    annualLuckyMoneyPerChild: 3500,
    monthlyAllowancePerChild: 300,
    allowanceSpendRatioPct: 75,
    savingsPct: 50,
    spendingPct: 35,
    charityPct: 15,
    annualInterestRatePct: 2.2,
    annualIncomeGrowthPct: 6,
    ageStage: 'middle',
  },
  {
    id: 'middle_experience',
    childCount: 1,
    annualLuckyMoneyPerChild: 5000,
    monthlyAllowancePerChild: 500,
    allowanceSpendRatioPct: 80,
    savingsPct: 30,
    spendingPct: 55,
    charityPct: 15,
    annualInterestRatePct: 1.8,
    annualIncomeGrowthPct: 8,
    ageStage: 'middle',
  },
]

export interface LuckyMoneyPlannerRawInput {
  childCount: string
  annualLuckyMoneyPerChild: string
  monthlyAllowancePerChild: string
  allowanceSpendRatioPct: string
  savingsPct: string
  spendingPct: string
  charityPct: string
  annualInterestRatePct: string
  annualIncomeGrowthPct: string
  ageStage: ChildAgeStageKey
}

export interface LuckyMoneyPlannerInput {
  childCount: number
  annualLuckyMoneyPerChild: number
  monthlyAllowancePerChild: number
  allowanceSpendRatioPct: number
  savingsPct: number
  spendingPct: number
  charityPct: number
  annualInterestRatePct: number
  annualIncomeGrowthPct: number
  ageStage: ChildAgeStageKey
}

export interface ThreeWayBreakdown {
  savingsAmount: number
  spendingAmount: number
  charityAmount: number
  savingsShareOfIncomePct: number
  spendingShareOfIncomePct: number
  charityShareOfIncomePct: number
  allowanceSpentShareOfIncomePct: number
}

export interface YearlyGrowthPoint {
  year: number
  luckyMoneyIncome: number
  allowanceIncome: number
  totalIncome: number
  allowanceSpent: number
  unspentAllowance: number
  netAllocatable: number
  savingsDeposit: number
  spendingBudget: number
  charityFund: number
  openingBalance: number
  interestEarned: number
  closingBalance: number
  cumulativePrincipal: number
  cumulativeInterest: number
}

export interface StrategyComparisonItem {
  key: AllocationStrategyKey
  ratio: AllocationRatio
  year1SavingsDeposit: number
  year1SpendingFund: number
  year1CharityFund: number
  year1EndBalance: number
  year3EndBalance: number
  year3CumulativePrincipal: number
  year3CumulativeInterest: number
  deltaVsCurrentYear3Balance: number
}

export interface LuckyMoneyPlannerResult {
  input: LuckyMoneyPlannerInput
  annualLuckyMoneyTotal: number
  annualAllowanceTotal: number
  annualTotalIncome: number
  perChildAnnualIncome: number
  annualAllowanceSpent: number
  annualUnspentAllowance: number
  annualNetAllocatable: number
  breakdown: ThreeWayBreakdown
  year1EndBalance: number
  year1InterestEarned: number
  year3EndBalance: number
  year3CumulativePrincipal: number
  year3CumulativeInterest: number
  threeYearProjection: YearlyGrowthPoint[]
  strategyComparisons: StrategyComparisonItem[]
  isZeroIncome: boolean
  effectiveSavingsRateOfTotalIncomePct: number
}

export interface LuckyMoneyPlannerParseResult {
  ok: boolean
  result?: LuckyMoneyPlannerResult
  error?: LuckyMoneyPlannerErrorCode
  allocationSum?: number
}

function round2(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100
}

function parseFiniteNumber(
  raw: string
): { ok: boolean; value: number; reason?: 'empty' | 'invalid' } {
  const trimmed = raw.trim()
  if (trimmed === '') return { ok: false, value: NaN, reason: 'empty' }
  const num = Number(trimmed)
  if (!Number.isFinite(num)) return { ok: false, value: NaN, reason: 'invalid' }
  return { ok: true, value: num }
}

function projectThreeYears(
  annualLuckyMoneyTotal: number,
  annualAllowanceTotal: number,
  allowanceSpendRatioPct: number,
  ratio: AllocationRatio,
  annualInterestRatePct: number,
  annualIncomeGrowthPct: number
): YearlyGrowthPoint[] {
  const growth = annualIncomeGrowthPct / 100
  const rate = annualInterestRatePct / 100
  const spendRatio = allowanceSpendRatioPct / 100
  const points: YearlyGrowthPoint[] = []

  let openingBalance = 0
  let cumulativePrincipal = 0
  let cumulativeInterest = 0

  for (let year = 1; year <= 3; year++) {
    const factor = Math.pow(1 + growth, year - 1)
    const luckyMoneyIncome = annualLuckyMoneyTotal * factor
    const allowanceIncome = annualAllowanceTotal * factor
    const totalIncome = luckyMoneyIncome + allowanceIncome
    const allowanceSpent = allowanceIncome * spendRatio
    const unspentAllowance = allowanceIncome - allowanceSpent
    const netAllocatable = luckyMoneyIncome + unspentAllowance

    const savingsDeposit = netAllocatable * (ratio.savingsPct / 100)
    const spendingBudget = netAllocatable * (ratio.spendingPct / 100)
    const charityFund = netAllocatable * (ratio.charityPct / 100)

    const interestEarned = (openingBalance + savingsDeposit) * rate
    const closingBalance = openingBalance + savingsDeposit + interestEarned

    cumulativePrincipal += savingsDeposit
    cumulativeInterest += interestEarned

    points.push({
      year,
      luckyMoneyIncome: round2(luckyMoneyIncome),
      allowanceIncome: round2(allowanceIncome),
      totalIncome: round2(totalIncome),
      allowanceSpent: round2(allowanceSpent),
      unspentAllowance: round2(unspentAllowance),
      netAllocatable: round2(netAllocatable),
      savingsDeposit: round2(savingsDeposit),
      spendingBudget: round2(spendingBudget),
      charityFund: round2(charityFund),
      openingBalance: round2(openingBalance),
      interestEarned: round2(interestEarned),
      closingBalance: round2(closingBalance),
      cumulativePrincipal: round2(cumulativePrincipal),
      cumulativeInterest: round2(cumulativeInterest),
    })

    openingBalance = closingBalance
  }

  return points
}

export function calculateLuckyMoneyAllowancePlan(
  input: LuckyMoneyPlannerInput
): LuckyMoneyPlannerResult {
  const annualLuckyMoneyTotal = round2(
    input.annualLuckyMoneyPerChild * input.childCount
  )
  const annualAllowanceTotal = round2(
    input.monthlyAllowancePerChild * 12 * input.childCount
  )
  const annualTotalIncome = round2(annualLuckyMoneyTotal + annualAllowanceTotal)
  const perChildAnnualIncome = round2(
    input.annualLuckyMoneyPerChild + input.monthlyAllowancePerChild * 12
  )

  const annualAllowanceSpent = round2(
    annualAllowanceTotal * (input.allowanceSpendRatioPct / 100)
  )
  const annualUnspentAllowance = round2(
    annualAllowanceTotal - annualAllowanceSpent
  )
  const annualNetAllocatable = round2(
    annualLuckyMoneyTotal + annualUnspentAllowance
  )

  const currentRatio: AllocationRatio = {
    savingsPct: input.savingsPct,
    spendingPct: input.spendingPct,
    charityPct: input.charityPct,
  }

  const threeYearProjection = projectThreeYears(
    annualLuckyMoneyTotal,
    annualAllowanceTotal,
    input.allowanceSpendRatioPct,
    currentRatio,
    input.annualInterestRatePct,
    input.annualIncomeGrowthPct
  )

  const year1 = threeYearProjection[0]
  const year3 = threeYearProjection[2]

  const savingsAmount = year1.savingsDeposit
  const spendingAmount = year1.spendingBudget
  const charityAmount = year1.charityFund

  const safeIncomeDiv = (amount: number): number =>
    annualTotalIncome > 0 ? round2((amount / annualTotalIncome) * 100) : 0

  const breakdown: ThreeWayBreakdown = {
    savingsAmount,
    spendingAmount,
    charityAmount,
    savingsShareOfIncomePct: safeIncomeDiv(savingsAmount),
    spendingShareOfIncomePct: safeIncomeDiv(spendingAmount),
    charityShareOfIncomePct: safeIncomeDiv(charityAmount),
    allowanceSpentShareOfIncomePct: safeIncomeDiv(annualAllowanceSpent),
  }

  const strategyComparisons: StrategyComparisonItem[] =
    ALLOCATION_STRATEGY_PRESETS.map(preset => {
      const series = projectThreeYears(
        annualLuckyMoneyTotal,
        annualAllowanceTotal,
        input.allowanceSpendRatioPct,
        preset.ratio,
        input.annualInterestRatePct,
        input.annualIncomeGrowthPct
      )
      const sY1 = series[0]
      const sY3 = series[2]
      return {
        key: preset.key,
        ratio: preset.ratio,
        year1SavingsDeposit: sY1.savingsDeposit,
        year1SpendingFund: sY1.spendingBudget,
        year1CharityFund: sY1.charityFund,
        year1EndBalance: sY1.closingBalance,
        year3EndBalance: sY3.closingBalance,
        year3CumulativePrincipal: sY3.cumulativePrincipal,
        year3CumulativeInterest: sY3.cumulativeInterest,
        deltaVsCurrentYear3Balance: round2(
          sY3.closingBalance - year3.closingBalance
        ),
      }
    })

  return {
    input,
    annualLuckyMoneyTotal,
    annualAllowanceTotal,
    annualTotalIncome,
    perChildAnnualIncome,
    annualAllowanceSpent,
    annualUnspentAllowance,
    annualNetAllocatable,
    breakdown,
    year1EndBalance: year1.closingBalance,
    year1InterestEarned: year1.interestEarned,
    year3EndBalance: year3.closingBalance,
    year3CumulativePrincipal: year3.cumulativePrincipal,
    year3CumulativeInterest: year3.cumulativeInterest,
    threeYearProjection,
    strategyComparisons,
    isZeroIncome: annualTotalIncome === 0,
    effectiveSavingsRateOfTotalIncomePct: safeIncomeDiv(savingsAmount),
  }
}

export function parseAndCalculateLuckyMoneyPlan(
  raw: LuckyMoneyPlannerRawInput
): LuckyMoneyPlannerParseResult {
  const childCountParsed = parseFiniteNumber(raw.childCount)
  if (!childCountParsed.ok) {
    return {
      ok: false,
      error:
        childCountParsed.reason === 'empty'
          ? 'empty_child_count'
          : 'invalid_child_count',
    }
  }
  if (
    !Number.isInteger(childCountParsed.value) ||
    childCountParsed.value < MIN_CHILD_COUNT ||
    childCountParsed.value > MAX_CHILD_COUNT
  ) {
    return { ok: false, error: 'child_count_out_of_range' }
  }

  const luckyMoneyParsed = parseFiniteNumber(raw.annualLuckyMoneyPerChild)
  if (!luckyMoneyParsed.ok) {
    return {
      ok: false,
      error:
        luckyMoneyParsed.reason === 'empty'
          ? 'empty_lucky_money'
          : 'invalid_lucky_money',
    }
  }
  if (
    luckyMoneyParsed.value < 0 ||
    luckyMoneyParsed.value > MAX_LUCKY_MONEY_PER_CHILD
  ) {
    return { ok: false, error: 'lucky_money_out_of_range' }
  }

  const allowanceParsed = parseFiniteNumber(raw.monthlyAllowancePerChild)
  if (!allowanceParsed.ok) {
    return {
      ok: false,
      error:
        allowanceParsed.reason === 'empty'
          ? 'empty_monthly_allowance'
          : 'invalid_monthly_allowance',
    }
  }
  if (
    allowanceParsed.value < 0 ||
    allowanceParsed.value > MAX_MONTHLY_ALLOWANCE_PER_CHILD
  ) {
    return { ok: false, error: 'monthly_allowance_out_of_range' }
  }

  const spendRatioParsed = parseFiniteNumber(raw.allowanceSpendRatioPct)
  if (!spendRatioParsed.ok) {
    return {
      ok: false,
      error:
        spendRatioParsed.reason === 'empty'
          ? 'empty_allowance_spend_ratio'
          : 'invalid_allowance_spend_ratio',
    }
  }
  if (spendRatioParsed.value < 0 || spendRatioParsed.value > 100) {
    return { ok: false, error: 'allowance_spend_ratio_out_of_range' }
  }

  const savingsParsed = parseFiniteNumber(raw.savingsPct)
  const spendingParsed = parseFiniteNumber(raw.spendingPct)
  const charityParsed = parseFiniteNumber(raw.charityPct)

  if (!savingsParsed.ok || !spendingParsed.ok || !charityParsed.ok) {
    const anyEmpty =
      (!savingsParsed.ok && savingsParsed.reason === 'empty') ||
      (!spendingParsed.ok && spendingParsed.reason === 'empty') ||
      (!charityParsed.ok && charityParsed.reason === 'empty')
    return {
      ok: false,
      error: anyEmpty ? 'empty_allocation' : 'invalid_allocation',
    }
  }

  if (
    savingsParsed.value < 0 ||
    savingsParsed.value > 100 ||
    spendingParsed.value < 0 ||
    spendingParsed.value > 100 ||
    charityParsed.value < 0 ||
    charityParsed.value > 100
  ) {
    return { ok: false, error: 'allocation_out_of_range' }
  }

  const allocationSum = round2(
    savingsParsed.value + spendingParsed.value + charityParsed.value
  )
  if (Math.abs(allocationSum - 100) > 0.01) {
    return {
      ok: false,
      error: 'allocation_sum_not_100',
      allocationSum,
    }
  }

  const interestParsed = parseFiniteNumber(raw.annualInterestRatePct)
  if (!interestParsed.ok) {
    return {
      ok: false,
      error:
        interestParsed.reason === 'empty'
          ? 'empty_interest_rate'
          : 'invalid_interest_rate',
    }
  }
  if (
    interestParsed.value < MIN_INTEREST_RATE_PCT ||
    interestParsed.value > MAX_INTEREST_RATE_PCT
  ) {
    return { ok: false, error: 'interest_rate_out_of_range' }
  }

  const growthParsed = parseFiniteNumber(raw.annualIncomeGrowthPct)
  if (!growthParsed.ok) {
    return {
      ok: false,
      error:
        growthParsed.reason === 'empty'
          ? 'empty_growth_rate'
          : 'invalid_growth_rate',
    }
  }
  if (
    growthParsed.value < MIN_GROWTH_RATE_PCT ||
    growthParsed.value > MAX_GROWTH_RATE_PCT
  ) {
    return { ok: false, error: 'growth_rate_out_of_range' }
  }

  const result = calculateLuckyMoneyAllowancePlan({
    childCount: childCountParsed.value,
    annualLuckyMoneyPerChild: luckyMoneyParsed.value,
    monthlyAllowancePerChild: allowanceParsed.value,
    allowanceSpendRatioPct: spendRatioParsed.value,
    savingsPct: savingsParsed.value,
    spendingPct: spendingParsed.value,
    charityPct: charityParsed.value,
    annualInterestRatePct: interestParsed.value,
    annualIncomeGrowthPct: growthParsed.value,
    ageStage: raw.ageStage,
  })

  return { ok: true, result }
}
