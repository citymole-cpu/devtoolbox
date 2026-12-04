export const MAX_MEALS_PER_MONTH = 300
export const MAX_PRICE_PER_MEAL = 10_000
export const MAX_COOKING_MINUTES_PER_MEAL = 600
export const MAX_HOURLY_TIME_VALUE = 100_000
export const MAX_MONTHLY_UTILITY_COST = 50_000

export const HIGH_TAKEOUT_SHARE_PCT = 60
export const MEDIUM_TAKEOUT_SHARE_PCT = 30
export const HIGH_TAKEOUT_ORDERS_PER_MONTH = 30
export const MEDIUM_TAKEOUT_ORDERS_PER_MONTH = 15

export interface TakeoutVsCookingInput {
  takeoutOrdersPerMonth: string
  takeoutPricePerOrder: string
  cookingIngredientCostPerMeal: string
  cookingMealsPerMonth: string
  cookingMinutesPerMeal: string
  hourlyTimeValue: string
  monthlyUtilityAndCookwareCost: string
}

export type TakeoutVsCookingErrorCode =
  | 'empty_takeout_orders'
  | 'invalid_takeout_orders'
  | 'negative_takeout_orders'
  | 'takeout_orders_out_of_range'
  | 'empty_takeout_price'
  | 'invalid_takeout_price'
  | 'negative_takeout_price'
  | 'takeout_price_out_of_range'
  | 'empty_ingredient_cost'
  | 'invalid_ingredient_cost'
  | 'negative_ingredient_cost'
  | 'ingredient_cost_out_of_range'
  | 'empty_cooking_meals'
  | 'invalid_cooking_meals'
  | 'negative_cooking_meals'
  | 'cooking_meals_out_of_range'
  | 'zero_total_meals'
  | 'empty_cooking_minutes'
  | 'invalid_cooking_minutes'
  | 'negative_cooking_minutes'
  | 'cooking_minutes_out_of_range'
  | 'empty_hourly_value'
  | 'invalid_hourly_value'
  | 'negative_hourly_value'
  | 'hourly_value_out_of_range'
  | 'empty_utility_cost'
  | 'invalid_utility_cost'
  | 'negative_utility_cost'
  | 'utility_cost_out_of_range'

export interface TakeoutVsCookingError {
  code: TakeoutVsCookingErrorCode
}

export type WinnerSide = 'cooking' | 'takeout' | 'tie'
export type HealthAlertLevel = 'none' | 'low' | 'moderate' | 'high'
export type AdviceTier = 'strong_cook' | 'balanced_cook' | 'time_reversed' | 'takeout_cheaper'

export interface HybridPlanOption {
  cookingSharePct: number
  takeoutSharePct: number
  cookingMealsPerMonth: number
  takeoutMealsPerMonth: number
  monthlyCashCost: number
  monthlyTimeCost: number
  monthlyFullCost: number
  annualCashCost: number
  annualFullCost: number
  annualCashSavingsVsTakeout: number
  annualFullSavingsVsTakeout: number
  monthlyCookingHours: number
  isRecommended: boolean
}

export interface TimeSensitivityPoint {
  hourlyWage: number
  cookingMonthlyTimeCost: number
  cookingMonthlyFullCost: number
  monthlyNetSavings: number
  annualNetSavings: number
  winner: WinnerSide
  isCurrent: boolean
}

export interface TakeoutVsCookingResult {
  takeoutOrdersPerMonth: number
  takeoutPricePerOrder: number
  cookingIngredientCostPerMeal: number
  cookingMealsPerMonth: number
  cookingMinutesPerMeal: number
  hourlyTimeValue: number
  monthlyUtilityAndCookwareCost: number
  totalMealsPerMonth: number
  cookingHoursPerMeal: number

  // Apples-to-apples 100% Takeout vs 100% Cooking (on totalMealsPerMonth)
  allTakeoutMonthlyCost: number
  allTakeoutAnnualCost: number
  takeoutPerMealCost: number

  allCookingCashMonthlyCost: number
  allCookingCashAnnualCost: number
  cookingCashPerMealCost: number

  allCookingMonthlyHours: number
  allCookingAnnualHours: number
  allCookingTimeMonthlyCost: number
  allCookingTimeAnnualCost: number
  allCookingFullMonthlyCost: number
  allCookingFullAnnualCost: number
  cookingFullPerMealCost: number

  monthlyCashSavingsWithCooking: number
  annualCashSavingsWithCooking: number
  monthlyFullSavingsWithCooking: number
  annualFullSavingsWithCooking: number
  cashWinner: WinnerSide
  fullWinner: WinnerSide
  timeReversedConclusion: boolean

  // Current mixed lifestyle breakdown
  currentTakeoutMonthlyCost: number
  currentCookingIngredientMonthlyCost: number
  currentCookingUtilityMonthlyCost: number
  currentCookingCashMonthlyCost: number
  currentCookingMonthlyHours: number
  currentCookingTimeMonthlyCost: number
  currentTotalCashMonthlyCost: number
  currentTotalCashAnnualCost: number
  currentTotalFullMonthlyCost: number
  currentTotalFullAnnualCost: number
  currentSavingsVsAllTakeoutCashAnnual: number
  currentSavingsVsAllTakeoutFullAnnual: number

  // Share & health alert
  takeoutSharePct: number
  cookingSharePct: number
  healthAlertLevel: HealthAlertLevel

  // Hybrid recommendations
  recommendedCookingSharePct: number
  recommendedCookingMeals: number
  recommendedTakeoutMeals: number
  hybridOptions: HybridPlanOption[]

  // Time sensitivity analysis
  breakevenHourlyWage: number | null
  breakevenCookingMinutesPerMeal: number | null
  sensitivityPoints: TimeSensitivityPoint[]

  // Conclusion tier
  adviceTier: AdviceTier
}

export type TakeoutVsCookingOutput =
  | { ok: true; data: TakeoutVsCookingResult }
  | { ok: false; error: TakeoutVsCookingError }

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
  | { ok: false; error: TakeoutVsCookingError }

function parseField(
  raw: string,
  max: number,
  codeMap: Record<ParseFailReason, TakeoutVsCookingErrorCode>
): FieldResult {
  const res = parseNonNegativeNumber(raw, max)
  if ('reason' in res) {
    return { ok: false, error: { code: codeMap[res.reason] } }
  }
  return { ok: true, value: res.value }
}

function resolveWinner(diff: number): WinnerSide {
  if (Math.abs(diff) < 0.01) return 'tie'
  return diff > 0 ? 'cooking' : 'takeout'
}

export function calculateTakeoutVsCooking(
  input: TakeoutVsCookingInput
): TakeoutVsCookingOutput {
  const takeoutOrders = parseField(input.takeoutOrdersPerMonth, MAX_MEALS_PER_MONTH, {
    empty: 'empty_takeout_orders',
    invalid: 'invalid_takeout_orders',
    negative: 'negative_takeout_orders',
    out_of_range: 'takeout_orders_out_of_range',
  })
  if ('error' in takeoutOrders) return { ok: false, error: takeoutOrders.error }

  const takeoutPrice = parseField(input.takeoutPricePerOrder, MAX_PRICE_PER_MEAL, {
    empty: 'empty_takeout_price',
    invalid: 'invalid_takeout_price',
    negative: 'negative_takeout_price',
    out_of_range: 'takeout_price_out_of_range',
  })
  if ('error' in takeoutPrice) return { ok: false, error: takeoutPrice.error }

  const ingredientCost = parseField(input.cookingIngredientCostPerMeal, MAX_PRICE_PER_MEAL, {
    empty: 'empty_ingredient_cost',
    invalid: 'invalid_ingredient_cost',
    negative: 'negative_ingredient_cost',
    out_of_range: 'ingredient_cost_out_of_range',
  })
  if ('error' in ingredientCost) return { ok: false, error: ingredientCost.error }

  const cookingMeals = parseField(input.cookingMealsPerMonth, MAX_MEALS_PER_MONTH, {
    empty: 'empty_cooking_meals',
    invalid: 'invalid_cooking_meals',
    negative: 'negative_cooking_meals',
    out_of_range: 'cooking_meals_out_of_range',
  })
  if ('error' in cookingMeals) return { ok: false, error: cookingMeals.error }

  const totalMealsPerMonth = round1(takeoutOrders.value + cookingMeals.value)
  if (totalMealsPerMonth <= 0) {
    return { ok: false, error: { code: 'zero_total_meals' } }
  }

  const cookingMinutes = parseField(input.cookingMinutesPerMeal, MAX_COOKING_MINUTES_PER_MEAL, {
    empty: 'empty_cooking_minutes',
    invalid: 'invalid_cooking_minutes',
    negative: 'negative_cooking_minutes',
    out_of_range: 'cooking_minutes_out_of_range',
  })
  if ('error' in cookingMinutes) return { ok: false, error: cookingMinutes.error }

  const hourlyValue = parseField(input.hourlyTimeValue, MAX_HOURLY_TIME_VALUE, {
    empty: 'empty_hourly_value',
    invalid: 'invalid_hourly_value',
    negative: 'negative_hourly_value',
    out_of_range: 'hourly_value_out_of_range',
  })
  if ('error' in hourlyValue) return { ok: false, error: hourlyValue.error }

  const utilityCost = parseField(
    input.monthlyUtilityAndCookwareCost,
    MAX_MONTHLY_UTILITY_COST,
    {
      empty: 'empty_utility_cost',
      invalid: 'invalid_utility_cost',
      negative: 'negative_utility_cost',
      out_of_range: 'utility_cost_out_of_range',
    }
  )
  if ('error' in utilityCost) return { ok: false, error: utilityCost.error }

  const tOrders = takeoutOrders.value
  const tPrice = takeoutPrice.value
  const cIng = ingredientCost.value
  const cMeals = cookingMeals.value
  const cMin = cookingMinutes.value
  const hVal = hourlyValue.value
  const uCost = utilityCost.value
  const cookingHoursPerMeal = cMin / 60

  // 1. Apples-to-apples 100% comparison on totalMealsPerMonth
  const allTakeoutMonthlyCost = round2(totalMealsPerMonth * tPrice)
  const allTakeoutAnnualCost = round2(allTakeoutMonthlyCost * 12)
  const takeoutPerMealCost = round2(tPrice)

  const allCookingCashMonthlyCost = round2(totalMealsPerMonth * cIng + uCost)
  const allCookingCashAnnualCost = round2(allCookingCashMonthlyCost * 12)
  const cookingCashPerMealCost = round2(cIng + uCost / totalMealsPerMonth)

  const allCookingMonthlyHours = round2(totalMealsPerMonth * cookingHoursPerMeal)
  const allCookingAnnualHours = round2(allCookingMonthlyHours * 12)
  const allCookingTimeMonthlyCost = round2(allCookingMonthlyHours * hVal)
  const allCookingTimeAnnualCost = round2(allCookingTimeMonthlyCost * 12)
  const allCookingFullMonthlyCost = round2(allCookingCashMonthlyCost + allCookingTimeMonthlyCost)
  const allCookingFullAnnualCost = round2(allCookingFullMonthlyCost * 12)
  const cookingFullPerMealCost = round2(cookingCashPerMealCost + cookingHoursPerMeal * hVal)

  const monthlyCashSavingsWithCooking = round2(allTakeoutMonthlyCost - allCookingCashMonthlyCost)
  const annualCashSavingsWithCooking = round2(allTakeoutAnnualCost - allCookingCashAnnualCost)
  const monthlyFullSavingsWithCooking = round2(allTakeoutMonthlyCost - allCookingFullMonthlyCost)
  const annualFullSavingsWithCooking = round2(allTakeoutAnnualCost - allCookingFullAnnualCost)

  const cashWinner = resolveWinner(monthlyCashSavingsWithCooking)
  const fullWinner = resolveWinner(monthlyFullSavingsWithCooking)
  const timeReversedConclusion = cashWinner === 'cooking' && fullWinner === 'takeout'

  // 2. Current mixed lifestyle
  const currentTakeoutMonthlyCost = round2(tOrders * tPrice)
  const currentCookingIngredientMonthlyCost = round2(cMeals * cIng)
  const currentCookingUtilityMonthlyCost = cMeals > 0 ? round2(uCost) : 0
  const currentCookingCashMonthlyCost = round2(
    currentCookingIngredientMonthlyCost + currentCookingUtilityMonthlyCost
  )
  const currentCookingMonthlyHours = round2(cMeals * cookingHoursPerMeal)
  const currentCookingTimeMonthlyCost = round2(currentCookingMonthlyHours * hVal)

  const currentTotalCashMonthlyCost = round2(
    currentTakeoutMonthlyCost + currentCookingCashMonthlyCost
  )
  const currentTotalCashAnnualCost = round2(currentTotalCashMonthlyCost * 12)
  const currentTotalFullMonthlyCost = round2(
    currentTotalCashMonthlyCost + currentCookingTimeMonthlyCost
  )
  const currentTotalFullAnnualCost = round2(currentTotalFullMonthlyCost * 12)

  const currentSavingsVsAllTakeoutCashAnnual = round2(
    allTakeoutAnnualCost - currentTotalCashAnnualCost
  )
  const currentSavingsVsAllTakeoutFullAnnual = round2(
    allTakeoutAnnualCost - currentTotalFullAnnualCost
  )

  // 3. Share & health alert
  const takeoutSharePct = round1((tOrders / totalMealsPerMonth) * 100)
  const cookingSharePct = round1(100 - takeoutSharePct)

  let healthAlertLevel: HealthAlertLevel = 'low'
  if (tOrders === 0) {
    healthAlertLevel = 'none'
  } else if (
    takeoutSharePct >= HIGH_TAKEOUT_SHARE_PCT ||
    tOrders >= HIGH_TAKEOUT_ORDERS_PER_MONTH
  ) {
    healthAlertLevel = 'high'
  } else if (
    takeoutSharePct >= MEDIUM_TAKEOUT_SHARE_PCT ||
    tOrders >= MEDIUM_TAKEOUT_ORDERS_PER_MONTH
  ) {
    healthAlertLevel = 'moderate'
  }

  // 4. Hybrid plan recommendation
  let recommendedCookingSharePct = 80
  if (fullWinner === 'cooking') {
    recommendedCookingSharePct = allCookingMonthlyHours * 0.8 <= 45 ? 80 : 70
  } else if (timeReversedConclusion) {
    recommendedCookingSharePct = 30
  } else if (fullWinner === 'tie') {
    recommendedCookingSharePct = 50
  } else {
    recommendedCookingSharePct = 30
  }

  const hybridPercentages = [0, 30, 50, 70, 80, 100]
  const hybridOptions: HybridPlanOption[] = hybridPercentages.map(cookingPct => {
    const takeoutPct = 100 - cookingPct
    const mealsCooking = round1((totalMealsPerMonth * cookingPct) / 100)
    const mealsTakeout = round1(totalMealsPerMonth - mealsCooking)
    const monthlyCash = round2(
      mealsTakeout * tPrice + mealsCooking * cIng + (mealsCooking > 0 ? uCost : 0)
    )
    const monthlyTime = round2(mealsCooking * cookingHoursPerMeal * hVal)
    const monthlyFull = round2(monthlyCash + monthlyTime)
    const annualCash = round2(monthlyCash * 12)
    const annualFull = round2(monthlyFull * 12)
    return {
      cookingSharePct: cookingPct,
      takeoutSharePct: takeoutPct,
      cookingMealsPerMonth: mealsCooking,
      takeoutMealsPerMonth: mealsTakeout,
      monthlyCashCost: monthlyCash,
      monthlyTimeCost: monthlyTime,
      monthlyFullCost: monthlyFull,
      annualCashCost: annualCash,
      annualFullCost: annualFull,
      annualCashSavingsVsTakeout: round2(allTakeoutAnnualCost - annualCash),
      annualFullSavingsVsTakeout: round2(allTakeoutAnnualCost - annualFull),
      monthlyCookingHours: round1(mealsCooking * cookingHoursPerMeal),
      isRecommended: cookingPct === recommendedCookingSharePct,
    }
  })

  const recommendedOption =
    hybridOptions.find(opt => opt.isRecommended) ?? hybridOptions[hybridOptions.length - 2]

  // 5. Time cost sensitivity analysis
  const rawMonthlyCashDiff = allTakeoutMonthlyCost - allCookingCashMonthlyCost
  const rawMonthlyHours = totalMealsPerMonth * cookingHoursPerMeal
  let breakevenHourlyWage: number | null = null
  if (rawMonthlyHours > 1e-9 && rawMonthlyCashDiff > 0) {
    breakevenHourlyWage = round2(rawMonthlyCashDiff / rawMonthlyHours)
  }

  let breakevenCookingMinutesPerMeal: number | null = null
  const cashGapPerMeal = tPrice - cIng - uCost / totalMealsPerMonth
  if (hVal > 1e-9 && cashGapPerMeal > 0) {
    breakevenCookingMinutesPerMeal = round1((cashGapPerMeal / hVal) * 60)
  }

  const baseWages = [0, 20, 40, 60, 80, 120, 200]
  const roundedUserWage = round2(hVal)
  const wageSet = new Set<number>(baseWages)
  wageSet.add(roundedUserWage)
  if (roundedUserWage > 200) {
    wageSet.add(round2(roundedUserWage * 1.5))
  }
  const sortedWages = [...wageSet].sort((a, b) => a - b)

  const sensitivityPoints: TimeSensitivityPoint[] = sortedWages.map(wage => {
    const timeCost = round2(rawMonthlyHours * wage)
    const fullCost = round2(allCookingCashMonthlyCost + timeCost)
    const monthlyNet = round2(allTakeoutMonthlyCost - fullCost)
    return {
      hourlyWage: wage,
      cookingMonthlyTimeCost: timeCost,
      cookingMonthlyFullCost: fullCost,
      monthlyNetSavings: monthlyNet,
      annualNetSavings: round2(monthlyNet * 12),
      winner: resolveWinner(monthlyNet),
      isCurrent: Math.abs(wage - roundedUserWage) < 0.01,
    }
  })

  // 6. Advice tier
  let adviceTier: AdviceTier = 'balanced_cook'
  if (cashWinner === 'takeout') {
    adviceTier = 'takeout_cheaper'
  } else if (timeReversedConclusion) {
    adviceTier = 'time_reversed'
  } else if (annualFullSavingsWithCooking >= 5000) {
    adviceTier = 'strong_cook'
  } else {
    adviceTier = 'balanced_cook'
  }

  return {
    ok: true,
    data: {
      takeoutOrdersPerMonth: tOrders,
      takeoutPricePerOrder: tPrice,
      cookingIngredientCostPerMeal: cIng,
      cookingMealsPerMonth: cMeals,
      cookingMinutesPerMeal: cMin,
      hourlyTimeValue: hVal,
      monthlyUtilityAndCookwareCost: uCost,
      totalMealsPerMonth,
      cookingHoursPerMeal,

      allTakeoutMonthlyCost,
      allTakeoutAnnualCost,
      takeoutPerMealCost,

      allCookingCashMonthlyCost,
      allCookingCashAnnualCost,
      cookingCashPerMealCost,

      allCookingMonthlyHours,
      allCookingAnnualHours,
      allCookingTimeMonthlyCost,
      allCookingTimeAnnualCost,
      allCookingFullMonthlyCost,
      allCookingFullAnnualCost,
      cookingFullPerMealCost,

      monthlyCashSavingsWithCooking,
      annualCashSavingsWithCooking,
      monthlyFullSavingsWithCooking,
      annualFullSavingsWithCooking,
      cashWinner,
      fullWinner,
      timeReversedConclusion,

      currentTakeoutMonthlyCost,
      currentCookingIngredientMonthlyCost,
      currentCookingUtilityMonthlyCost,
      currentCookingCashMonthlyCost,
      currentCookingMonthlyHours,
      currentCookingTimeMonthlyCost,
      currentTotalCashMonthlyCost,
      currentTotalCashAnnualCost,
      currentTotalFullMonthlyCost,
      currentTotalFullAnnualCost,
      currentSavingsVsAllTakeoutCashAnnual,
      currentSavingsVsAllTakeoutFullAnnual,

      takeoutSharePct,
      cookingSharePct,
      healthAlertLevel,

      recommendedCookingSharePct,
      recommendedCookingMeals: recommendedOption.cookingMealsPerMonth,
      recommendedTakeoutMeals: recommendedOption.takeoutMealsPerMonth,
      hybridOptions,

      breakevenHourlyWage,
      breakevenCookingMinutesPerMeal,
      sensitivityPoints,

      adviceTier,
    },
  }
}
