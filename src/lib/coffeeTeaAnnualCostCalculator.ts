export const WEEKS_PER_YEAR = 52
export const MONTHS_PER_YEAR = 12

export const MAX_DAYS_PER_WEEK = 7
export const MAX_CUPS_PER_DAY = 20
export const MAX_PRICE_PER_CUP = 1000
export const MAX_HOMEMADE_COST_PART = 1000
export const MAX_MEMBERSHIP_MONTHLY_FEE = 5000
export const MAX_MONTHLY_INCOME = 10_000_000

export const HIGH_ANNUAL_SPEND_THRESHOLD = 3000
export const MEDIUM_ANNUAL_SPEND_THRESHOLD = 1500

export interface CoffeeTeaAnnualCostInput {
  purchaseDaysPerWeek: string
  coffeeCupsPerDay: string
  coffeePricePerCup: string
  teaCupsPerDay: string
  teaPricePerCup: string
  homemadeBeanTeaCost: string
  homemadeMilkCost: string
  homemadeSupplyCost: string
  membershipMonthlyFee: string
  membershipDiscountedPrice: string
  monthlyIncome: string
}

export type CoffeeTeaErrorCode =
  | 'empty_days_per_week'
  | 'invalid_days_per_week'
  | 'negative_days_per_week'
  | 'days_per_week_out_of_range'
  | 'empty_coffee_cups'
  | 'invalid_coffee_cups'
  | 'negative_coffee_cups'
  | 'coffee_cups_out_of_range'
  | 'empty_coffee_price'
  | 'invalid_coffee_price'
  | 'negative_coffee_price'
  | 'coffee_price_out_of_range'
  | 'empty_tea_cups'
  | 'invalid_tea_cups'
  | 'negative_tea_cups'
  | 'tea_cups_out_of_range'
  | 'empty_tea_price'
  | 'invalid_tea_price'
  | 'negative_tea_price'
  | 'tea_price_out_of_range'
  | 'empty_homemade_base'
  | 'invalid_homemade_base'
  | 'negative_homemade_base'
  | 'homemade_base_out_of_range'
  | 'empty_homemade_milk'
  | 'invalid_homemade_milk'
  | 'negative_homemade_milk'
  | 'homemade_milk_out_of_range'
  | 'empty_homemade_supply'
  | 'invalid_homemade_supply'
  | 'negative_homemade_supply'
  | 'homemade_supply_out_of_range'
  | 'empty_membership_fee'
  | 'invalid_membership_fee'
  | 'negative_membership_fee'
  | 'membership_fee_out_of_range'
  | 'empty_membership_price'
  | 'invalid_membership_price'
  | 'negative_membership_price'
  | 'membership_price_out_of_range'
  | 'empty_monthly_income'
  | 'invalid_monthly_income'
  | 'negative_monthly_income'
  | 'monthly_income_out_of_range'

export interface CoffeeTeaError {
  code: CoffeeTeaErrorCode
}

export type PlanId = 'current' | 'voucher' | 'homemade'

export type IncomeRatingTier =
  | 'no_income'
  | 'zero'
  | 'low'
  | 'moderate'
  | 'elevated'
  | 'high'

export type HealthAlertLevel = 'none' | 'low' | 'moderate' | 'high'

export type AdviceTier =
  | 'zero_habit'
  | 'over_threshold_homemade'
  | 'over_threshold_voucher'
  | 'moderate_optimize'
  | 'low_spend'

export interface PlanComparisonItem {
  id: PlanId
  annualCost: number
  monthlyCost: number
  avgPricePerCup: number
  annualSavingsVsCurrent: number
  savingsPctVsCurrent: number
  isRecommended: boolean
}

export type ReductionStepId =
  | 'less_one_cup_week'
  | 'less_one_day_week'
  | 'less_two_days_week'
  | 'less_one_cup_day'
  | 'switch_to_voucher'
  | 'switch_to_homemade'

export interface ReductionLadderItem {
  id: ReductionStepId
  cupsSavedPerYear: number
  newAnnualCost: number
  annualSavings: number
  monthlySavings: number
  savingsPct: number
}

export interface CoffeeTeaAnnualCostResult {
  purchaseDaysPerWeek: number
  coffeeCupsPerDay: number
  coffeePricePerCup: number
  teaCupsPerDay: number
  teaPricePerCup: number
  homemadeBeanTeaCost: number
  homemadeMilkCost: number
  homemadeSupplyCost: number
  homemadePerCupCost: number
  membershipMonthlyFee: number
  membershipDiscountedPrice: number
  monthlyIncome: number

  weeklyCoffeeCups: number
  weeklyTeaCups: number
  weeklyTotalCups: number
  annualCoffeeCups: number
  annualTeaCups: number
  annualTotalCups: number

  currentAnnualCoffeeCost: number
  currentAnnualTeaCost: number
  currentAnnualCost: number
  currentMonthlyCost: number
  currentWeeklyCost: number
  averagePricePerCup: number
  coffeeSharePct: number
  teaSharePct: number

  homemadeAnnualCost: number
  homemadeMonthlyCost: number
  homemadeAnnualSavings: number
  homemadeSavingsPct: number

  voucherAnnualCost: number
  voucherMonthlyCost: number
  voucherAvgPricePerCup: number
  voucherAnnualSavings: number
  voucherSavingsPct: number
  voucherBreakevenMonthlyCups: number | null

  bestPlanId: PlanId
  plans: PlanComparisonItem[]

  savePerYearOneLessDayPerWeek: number
  savePerYearOneLessCupPerWeek: number
  savePerYearOneLessCupPerDay: number
  reductionLadder: ReductionLadderItem[]

  incomeRatioPct: number | null
  incomeRatingTier: IncomeRatingTier

  isOverSpendThreshold: boolean
  adviceTier: AdviceTier

  estimatedDailyCaffeineMg: number
  estimatedDailyAddedSugarG: number
  healthLevel: HealthAlertLevel
  referenceAnnualDeliveryFeeAt4Yuan: number
}

export type CoffeeTeaOutput =
  | { ok: true; data: CoffeeTeaAnnualCostResult }
  | { ok: false; error: CoffeeTeaError }

function round1(value: number): number {
  return Math.round(value * 10) / 10
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

type ParseFailReason = 'empty' | 'invalid' | 'negative' | 'out_of_range'

type ParseResult =
  | { ok: true; value: number }
  | { ok: false; reason: ParseFailReason }

function parseNonNegativeNumber(raw: string, max: number): ParseResult {
  const trimmed = raw.trim()
  if (trimmed === '') {
    return { ok: false, reason: 'empty' }
  }
  const num = Number(trimmed)
  if (!Number.isFinite(num)) {
    return { ok: false, reason: 'invalid' }
  }
  if (num < 0) {
    return { ok: false, reason: 'negative' }
  }
  if (num > max) {
    return { ok: false, reason: 'out_of_range' }
  }
  return { ok: true, value: num }
}

type FieldResult =
  | { ok: true; value: number }
  | { ok: false; error: CoffeeTeaError }

function parseField(
  raw: string,
  max: number,
  codeMap: Record<ParseFailReason, CoffeeTeaErrorCode>
): FieldResult {
  const res = parseNonNegativeNumber(raw, max)
  if ('reason' in res) {
    return { ok: false, error: { code: codeMap[res.reason] } }
  }
  return { ok: true, value: res.value }
}

function resolveIncomeRating(
  annualCost: number,
  monthlyIncome: number
): { ratioPct: number | null; tier: IncomeRatingTier } {
  if (monthlyIncome <= 0) {
    return { ratioPct: null, tier: 'no_income' }
  }
  if (annualCost <= 0) {
    return { ratioPct: 0, tier: 'zero' }
  }
  const annualIncome = monthlyIncome * MONTHS_PER_YEAR
  const ratioPct = round2((annualCost / annualIncome) * 100)
  if (ratioPct < 2) return { ratioPct, tier: 'low' }
  if (ratioPct < 5) return { ratioPct, tier: 'moderate' }
  if (ratioPct < 10) return { ratioPct, tier: 'elevated' }
  return { ratioPct, tier: 'high' }
}

export function calculateCoffeeTeaAnnualCost(
  input: CoffeeTeaAnnualCostInput
): CoffeeTeaOutput {
  const daysRes = parseField(input.purchaseDaysPerWeek, MAX_DAYS_PER_WEEK, {
    empty: 'empty_days_per_week',
    invalid: 'invalid_days_per_week',
    negative: 'negative_days_per_week',
    out_of_range: 'days_per_week_out_of_range',
  })
  if ('error' in daysRes) return { ok: false, error: daysRes.error }

  const coffeeCupsRes = parseField(input.coffeeCupsPerDay, MAX_CUPS_PER_DAY, {
    empty: 'empty_coffee_cups',
    invalid: 'invalid_coffee_cups',
    negative: 'negative_coffee_cups',
    out_of_range: 'coffee_cups_out_of_range',
  })
  if ('error' in coffeeCupsRes) return { ok: false, error: coffeeCupsRes.error }

  const coffeePriceRes = parseField(input.coffeePricePerCup, MAX_PRICE_PER_CUP, {
    empty: 'empty_coffee_price',
    invalid: 'invalid_coffee_price',
    negative: 'negative_coffee_price',
    out_of_range: 'coffee_price_out_of_range',
  })
  if ('error' in coffeePriceRes) return { ok: false, error: coffeePriceRes.error }

  const teaCupsRes = parseField(input.teaCupsPerDay, MAX_CUPS_PER_DAY, {
    empty: 'empty_tea_cups',
    invalid: 'invalid_tea_cups',
    negative: 'negative_tea_cups',
    out_of_range: 'tea_cups_out_of_range',
  })
  if ('error' in teaCupsRes) return { ok: false, error: teaCupsRes.error }

  const teaPriceRes = parseField(input.teaPricePerCup, MAX_PRICE_PER_CUP, {
    empty: 'empty_tea_price',
    invalid: 'invalid_tea_price',
    negative: 'negative_tea_price',
    out_of_range: 'tea_price_out_of_range',
  })
  if ('error' in teaPriceRes) return { ok: false, error: teaPriceRes.error }

  const baseCostRes = parseField(input.homemadeBeanTeaCost, MAX_HOMEMADE_COST_PART, {
    empty: 'empty_homemade_base',
    invalid: 'invalid_homemade_base',
    negative: 'negative_homemade_base',
    out_of_range: 'homemade_base_out_of_range',
  })
  if ('error' in baseCostRes) return { ok: false, error: baseCostRes.error }

  const milkCostRes = parseField(input.homemadeMilkCost, MAX_HOMEMADE_COST_PART, {
    empty: 'empty_homemade_milk',
    invalid: 'invalid_homemade_milk',
    negative: 'negative_homemade_milk',
    out_of_range: 'homemade_milk_out_of_range',
  })
  if ('error' in milkCostRes) return { ok: false, error: milkCostRes.error }

  const supplyCostRes = parseField(input.homemadeSupplyCost, MAX_HOMEMADE_COST_PART, {
    empty: 'empty_homemade_supply',
    invalid: 'invalid_homemade_supply',
    negative: 'negative_homemade_supply',
    out_of_range: 'homemade_supply_out_of_range',
  })
  if ('error' in supplyCostRes) return { ok: false, error: supplyCostRes.error }

  const feeRes = parseField(input.membershipMonthlyFee, MAX_MEMBERSHIP_MONTHLY_FEE, {
    empty: 'empty_membership_fee',
    invalid: 'invalid_membership_fee',
    negative: 'negative_membership_fee',
    out_of_range: 'membership_fee_out_of_range',
  })
  if ('error' in feeRes) return { ok: false, error: feeRes.error }

  const discPriceRes = parseField(input.membershipDiscountedPrice, MAX_PRICE_PER_CUP, {
    empty: 'empty_membership_price',
    invalid: 'invalid_membership_price',
    negative: 'negative_membership_price',
    out_of_range: 'membership_price_out_of_range',
  })
  if ('error' in discPriceRes) return { ok: false, error: discPriceRes.error }

  const incomeRes = parseField(input.monthlyIncome, MAX_MONTHLY_INCOME, {
    empty: 'empty_monthly_income',
    invalid: 'invalid_monthly_income',
    negative: 'negative_monthly_income',
    out_of_range: 'monthly_income_out_of_range',
  })
  if ('error' in incomeRes) return { ok: false, error: incomeRes.error }

  const purchaseDaysPerWeek = daysRes.value
  const coffeeCupsPerDay = coffeeCupsRes.value
  const coffeePricePerCup = coffeePriceRes.value
  const teaCupsPerDay = teaCupsRes.value
  const teaPricePerCup = teaPriceRes.value
  const homemadeBeanTeaCost = baseCostRes.value
  const homemadeMilkCost = milkCostRes.value
  const homemadeSupplyCost = supplyCostRes.value
  const homemadePerCupCost = round2(homemadeBeanTeaCost + homemadeMilkCost + homemadeSupplyCost)
  const membershipMonthlyFee = feeRes.value
  const membershipDiscountedPrice = discPriceRes.value
  const monthlyIncome = incomeRes.value

  const weeklyCoffeeCups = round2(purchaseDaysPerWeek * coffeeCupsPerDay)
  const weeklyTeaCups = round2(purchaseDaysPerWeek * teaCupsPerDay)
  const weeklyTotalCups = round2(weeklyCoffeeCups + weeklyTeaCups)
  const annualCoffeeCups = round2(weeklyCoffeeCups * WEEKS_PER_YEAR)
  const annualTeaCups = round2(weeklyTeaCups * WEEKS_PER_YEAR)
  const annualTotalCups = round2(weeklyTotalCups * WEEKS_PER_YEAR)

  const currentAnnualCoffeeCost = round2(annualCoffeeCups * coffeePricePerCup)
  const currentAnnualTeaCost = round2(annualTeaCups * teaPricePerCup)
  const currentAnnualCost = round2(currentAnnualCoffeeCost + currentAnnualTeaCost)
  const currentMonthlyCost = round2(currentAnnualCost / MONTHS_PER_YEAR)
  const currentWeeklyCost = round2(currentAnnualCost / WEEKS_PER_YEAR)
  const averagePricePerCup = annualTotalCups > 0 ? round2(currentAnnualCost / annualTotalCups) : 0

  const coffeeSharePct =
    currentAnnualCost > 0 ? round1((currentAnnualCoffeeCost / currentAnnualCost) * 100) : 0
  const teaSharePct =
    currentAnnualCost > 0 ? round1(100 - coffeeSharePct) : 0

  const homemadeAnnualCost = round2(annualTotalCups * homemadePerCupCost)
  const homemadeMonthlyCost = round2(homemadeAnnualCost / MONTHS_PER_YEAR)
  const homemadeAnnualSavings = round2(currentAnnualCost - homemadeAnnualCost)
  const homemadeSavingsPct =
    currentAnnualCost > 0 ? round1((homemadeAnnualSavings / currentAnnualCost) * 100) : 0

  const voucherAnnualCost = round2(
    membershipMonthlyFee * MONTHS_PER_YEAR + annualTotalCups * membershipDiscountedPrice
  )
  const voucherMonthlyCost = round2(voucherAnnualCost / MONTHS_PER_YEAR)
  const voucherAvgPricePerCup =
    annualTotalCups > 0 ? round2(voucherAnnualCost / annualTotalCups) : 0
  const voucherAnnualSavings = round2(currentAnnualCost - voucherAnnualCost)
  const voucherSavingsPct =
    currentAnnualCost > 0 ? round1((voucherAnnualSavings / currentAnnualCost) * 100) : 0

  const unitSpread = averagePricePerCup - membershipDiscountedPrice
  const voucherBreakevenMonthlyCups =
    annualTotalCups > 0 && membershipMonthlyFee > 0 && unitSpread > 0
      ? Math.ceil(membershipMonthlyFee / unitSpread)
      : null

  // Pick cheapest plan
  let bestPlanId: PlanId = 'current'
  if (annualTotalCups === 0) {
    bestPlanId = 'current'
  } else {
    const candidates: Array<{ id: PlanId; cost: number }> = [
      { id: 'homemade', cost: homemadeAnnualCost },
      { id: 'voucher', cost: voucherAnnualCost },
      { id: 'current', cost: currentAnnualCost },
    ]
    candidates.sort((a, b) => a.cost - b.cost)
    bestPlanId = candidates[0].id
  }

  const plans: PlanComparisonItem[] = [
    {
      id: 'current',
      annualCost: currentAnnualCost,
      monthlyCost: currentMonthlyCost,
      avgPricePerCup: averagePricePerCup,
      annualSavingsVsCurrent: 0,
      savingsPctVsCurrent: 0,
      isRecommended: bestPlanId === 'current',
    },
    {
      id: 'voucher',
      annualCost: voucherAnnualCost,
      monthlyCost: voucherMonthlyCost,
      avgPricePerCup: voucherAvgPricePerCup,
      annualSavingsVsCurrent: voucherAnnualSavings,
      savingsPctVsCurrent: voucherSavingsPct,
      isRecommended: bestPlanId === 'voucher',
    },
    {
      id: 'homemade',
      annualCost: homemadeAnnualCost,
      monthlyCost: homemadeMonthlyCost,
      avgPricePerCup: annualTotalCups > 0 ? homemadePerCupCost : 0,
      annualSavingsVsCurrent: homemadeAnnualSavings,
      savingsPctVsCurrent: homemadeSavingsPct,
      isRecommended: bestPlanId === 'homemade',
    },
  ]

  // Reduction ladder
  const dailySpendPerPurchaseDay =
    coffeeCupsPerDay * coffeePricePerCup + teaCupsPerDay * teaPricePerCup
  const dailyCupsPerPurchaseDay = coffeeCupsPerDay + teaCupsPerDay

  const oneLessDay = Math.min(purchaseDaysPerWeek, 1)
  const savePerYearOneLessDayPerWeek = round2(
    oneLessDay * dailySpendPerPurchaseDay * WEEKS_PER_YEAR
  )
  const cupsSavedOneLessDay = round2(oneLessDay * dailyCupsPerPurchaseDay * WEEKS_PER_YEAR)

  const twoLessDays = Math.min(purchaseDaysPerWeek, 2)
  const savePerYearTwoLessDaysPerWeek = round2(
    twoLessDays * dailySpendPerPurchaseDay * WEEKS_PER_YEAR
  )
  const cupsSavedTwoLessDays = round2(twoLessDays * dailyCupsPerPurchaseDay * WEEKS_PER_YEAR)

  const oneLessCupPerWeek = Math.min(weeklyTotalCups, 1)
  const savePerYearOneLessCupPerWeek = round2(
    oneLessCupPerWeek * averagePricePerCup * WEEKS_PER_YEAR
  )
  const cupsSavedOneLessCupPerWeek = round2(oneLessCupPerWeek * WEEKS_PER_YEAR)

  const oneLessCupPerDay = Math.min(dailyCupsPerPurchaseDay, 1)
  const savePerYearOneLessCupPerDay = round2(
    purchaseDaysPerWeek * oneLessCupPerDay * averagePricePerCup * WEEKS_PER_YEAR
  )
  const cupsSavedOneLessCupPerDay = round2(
    purchaseDaysPerWeek * oneLessCupPerDay * WEEKS_PER_YEAR
  )

  const makeLadderItem = (
    id: ReductionStepId,
    cupsSaved: number,
    annualSavings: number
  ): ReductionLadderItem => {
    const newAnnualCost = round2(Math.max(0, currentAnnualCost - annualSavings))
    const monthlySavings = round2(annualSavings / MONTHS_PER_YEAR)
    const savingsPct =
      currentAnnualCost > 0 ? round1((annualSavings / currentAnnualCost) * 100) : 0
    return {
      id,
      cupsSavedPerYear: cupsSaved,
      newAnnualCost,
      annualSavings,
      monthlySavings,
      savingsPct,
    }
  }

  const reductionLadder: ReductionLadderItem[] = [
    makeLadderItem(
      'less_one_cup_week',
      cupsSavedOneLessCupPerWeek,
      savePerYearOneLessCupPerWeek
    ),
    makeLadderItem(
      'less_one_day_week',
      cupsSavedOneLessDay,
      savePerYearOneLessDayPerWeek
    ),
    makeLadderItem(
      'less_two_days_week',
      cupsSavedTwoLessDays,
      savePerYearTwoLessDaysPerWeek
    ),
    makeLadderItem(
      'less_one_cup_day',
      cupsSavedOneLessCupPerDay,
      savePerYearOneLessCupPerDay
    ),
    makeLadderItem('switch_to_voucher', 0, voucherAnnualSavings),
    makeLadderItem('switch_to_homemade', 0, homemadeAnnualSavings),
  ]

  const { ratioPct: incomeRatioPct, tier: incomeRatingTier } = resolveIncomeRating(
    currentAnnualCost,
    monthlyIncome
  )

  const isOverSpendThreshold = currentAnnualCost >= HIGH_ANNUAL_SPEND_THRESHOLD

  let adviceTier: AdviceTier = 'low_spend'
  if (annualTotalCups === 0 || currentAnnualCost === 0) {
    adviceTier = 'zero_habit'
  } else if (isOverSpendThreshold || incomeRatingTier === 'elevated' || incomeRatingTier === 'high') {
    adviceTier =
      voucherAnnualCost < homemadeAnnualCost && voucherAnnualSavings > 0
        ? 'over_threshold_voucher'
        : 'over_threshold_homemade'
  } else if (currentAnnualCost >= MEDIUM_ANNUAL_SPEND_THRESHOLD) {
    adviceTier = 'moderate_optimize'
  }

  const avgDailyCoffee = weeklyCoffeeCups / 7
  const avgDailyTea = weeklyTeaCups / 7
  const estimatedDailyCaffeineMg = Math.round(avgDailyCoffee * 95 + avgDailyTea * 50)
  const estimatedDailyAddedSugarG = Math.round(avgDailyTea * 25)

  let healthLevel: HealthAlertLevel = 'low'
  if (weeklyTotalCups === 0) {
    healthLevel = 'none'
  } else if (
    estimatedDailyCaffeineMg > 300 ||
    avgDailyTea >= 1 ||
    estimatedDailyAddedSugarG >= 25
  ) {
    healthLevel = 'high'
  } else if (estimatedDailyCaffeineMg > 150 || weeklyTeaCups >= 3) {
    healthLevel = 'moderate'
  }

  const referenceAnnualDeliveryFeeAt4Yuan = round2(purchaseDaysPerWeek * 4 * WEEKS_PER_YEAR)

  return {
    ok: true,
    data: {
      purchaseDaysPerWeek,
      coffeeCupsPerDay,
      coffeePricePerCup,
      teaCupsPerDay,
      teaPricePerCup,
      homemadeBeanTeaCost,
      homemadeMilkCost,
      homemadeSupplyCost,
      homemadePerCupCost,
      membershipMonthlyFee,
      membershipDiscountedPrice,
      monthlyIncome,
      weeklyCoffeeCups,
      weeklyTeaCups,
      weeklyTotalCups,
      annualCoffeeCups,
      annualTeaCups,
      annualTotalCups,
      currentAnnualCoffeeCost,
      currentAnnualTeaCost,
      currentAnnualCost,
      currentMonthlyCost,
      currentWeeklyCost,
      averagePricePerCup,
      coffeeSharePct,
      teaSharePct,
      homemadeAnnualCost,
      homemadeMonthlyCost,
      homemadeAnnualSavings,
      homemadeSavingsPct,
      voucherAnnualCost,
      voucherMonthlyCost,
      voucherAvgPricePerCup,
      voucherAnnualSavings,
      voucherSavingsPct,
      voucherBreakevenMonthlyCups,
      bestPlanId,
      plans,
      savePerYearOneLessDayPerWeek,
      savePerYearOneLessCupPerWeek,
      savePerYearOneLessCupPerDay,
      reductionLadder,
      incomeRatioPct,
      incomeRatingTier,
      isOverSpendThreshold,
      adviceTier,
      estimatedDailyCaffeineMg,
      estimatedDailyAddedSugarG,
      healthLevel,
      referenceAnnualDeliveryFeeAt4Yuan,
    },
  }
}
