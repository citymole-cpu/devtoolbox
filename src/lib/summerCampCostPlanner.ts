export type ChildAgeStage = 'preschool' | 'primary_low' | 'primary_high' | 'middle_high'
export type CampTypeId =
  | 'local_day'
  | 'specialty_interest'
  | 'domestic_overnight'
  | 'overseas_study'
export type CityTierId = 'tier1' | 'new_tier1' | 'tier2_3'
export type BudgetAlertLevel = 'zero' | 'healthy' | 'caution' | 'overspending'

export const AGE_STAGE_ORDER: ChildAgeStage[] = [
  'preschool',
  'primary_low',
  'primary_high',
  'middle_high',
]

export const CAMP_TYPE_ORDER: CampTypeId[] = [
  'local_day',
  'specialty_interest',
  'domestic_overnight',
  'overseas_study',
]

export const CITY_TIER_ORDER: CityTierId[] = ['tier1', 'new_tier1', 'tier2_3']

export const MIN_CHILDREN = 1
export const MAX_CHILDREN = 4
export const MIN_CAMP_DAYS = 3
export const MAX_CAMP_DAYS = 30
export const MAX_MONEY_INPUT = 2_000_000
export const BUDGET_ALERT_THRESHOLD_PCT = 50
export const BUDGET_HIGH_ALERT_THRESHOLD_PCT = 100
export const CURVE_BASE_DAYS = [3, 5, 7, 10, 14, 21, 30] as const

export interface CampReferenceRates {
  dailyCampFeePerChild: number
  transportPerChild: number
  gearAndInsurancePerChild: number
  pocketMoneyPerChild: number
}

export const REFERENCE_PRICES: Record<CampTypeId, Record<CityTierId, CampReferenceRates>> = {
  local_day: {
    tier1: {
      dailyCampFeePerChild: 480,
      transportPerChild: 150,
      gearAndInsurancePerChild: 300,
      pocketMoneyPerChild: 200,
    },
    new_tier1: {
      dailyCampFeePerChild: 380,
      transportPerChild: 120,
      gearAndInsurancePerChild: 260,
      pocketMoneyPerChild: 180,
    },
    tier2_3: {
      dailyCampFeePerChild: 280,
      transportPerChild: 80,
      gearAndInsurancePerChild: 200,
      pocketMoneyPerChild: 150,
    },
  },
  specialty_interest: {
    tier1: {
      dailyCampFeePerChild: 720,
      transportPerChild: 300,
      gearAndInsurancePerChild: 650,
      pocketMoneyPerChild: 350,
    },
    new_tier1: {
      dailyCampFeePerChild: 580,
      transportPerChild: 250,
      gearAndInsurancePerChild: 550,
      pocketMoneyPerChild: 300,
    },
    tier2_3: {
      dailyCampFeePerChild: 450,
      transportPerChild: 200,
      gearAndInsurancePerChild: 450,
      pocketMoneyPerChild: 250,
    },
  },
  domestic_overnight: {
    tier1: {
      dailyCampFeePerChild: 950,
      transportPerChild: 1400,
      gearAndInsurancePerChild: 800,
      pocketMoneyPerChild: 600,
    },
    new_tier1: {
      dailyCampFeePerChild: 850,
      transportPerChild: 1200,
      gearAndInsurancePerChild: 700,
      pocketMoneyPerChild: 500,
    },
    tier2_3: {
      dailyCampFeePerChild: 750,
      transportPerChild: 1000,
      gearAndInsurancePerChild: 600,
      pocketMoneyPerChild: 450,
    },
  },
  overseas_study: {
    tier1: {
      dailyCampFeePerChild: 2800,
      transportPerChild: 11000,
      gearAndInsurancePerChild: 2200,
      pocketMoneyPerChild: 3000,
    },
    new_tier1: {
      dailyCampFeePerChild: 2600,
      transportPerChild: 11500,
      gearAndInsurancePerChild: 2200,
      pocketMoneyPerChild: 2800,
    },
    tier2_3: {
      dailyCampFeePerChild: 2400,
      transportPerChild: 12000,
      gearAndInsurancePerChild: 2000,
      pocketMoneyPerChild: 2500,
    },
  },
}

export interface SummerCampRawInput {
  childCount: string
  ageStage: ChildAgeStage
  campDays: string
  campType: CampTypeId
  cityTier: CityTierId
  dailyCampFeePerChild: string
  transportPerChild: string
  gearAndInsurancePerChild: string
  pocketMoneyPerChild: string
  siblingDiscountEnabled: boolean
  siblingDiscountRatePct: string
  householdMonthlyIncome: string
}

export interface PlannerPreset {
  id: 'local_day_balanced' | 'two_kids_domestic' | 'overseas_immersion' | 'zero_cost'
  input: SummerCampRawInput
}

export function getReferenceRates(
  campType: CampTypeId,
  cityTier: CityTierId
): CampReferenceRates {
  return REFERENCE_PRICES[campType][cityTier]
}

export const PLANNER_PRESETS: PlannerPreset[] = [
  {
    id: 'local_day_balanced',
    input: {
      childCount: '1',
      ageStage: 'primary_low',
      campDays: '7',
      campType: 'local_day',
      cityTier: 'tier1',
      dailyCampFeePerChild: '480',
      transportPerChild: '150',
      gearAndInsurancePerChild: '300',
      pocketMoneyPerChild: '200',
      siblingDiscountEnabled: false,
      siblingDiscountRatePct: '10',
      householdMonthlyIncome: '25000',
    },
  },
  {
    id: 'two_kids_domestic',
    input: {
      childCount: '2',
      ageStage: 'primary_high',
      campDays: '10',
      campType: 'domestic_overnight',
      cityTier: 'new_tier1',
      dailyCampFeePerChild: '850',
      transportPerChild: '1200',
      gearAndInsurancePerChild: '700',
      pocketMoneyPerChild: '500',
      siblingDiscountEnabled: true,
      siblingDiscountRatePct: '10',
      householdMonthlyIncome: '22000',
    },
  },
  {
    id: 'overseas_immersion',
    input: {
      childCount: '1',
      ageStage: 'middle_high',
      campDays: '14',
      campType: 'overseas_study',
      cityTier: 'tier1',
      dailyCampFeePerChild: '2800',
      transportPerChild: '11000',
      gearAndInsurancePerChild: '2200',
      pocketMoneyPerChild: '3000',
      siblingDiscountEnabled: false,
      siblingDiscountRatePct: '10',
      householdMonthlyIncome: '35000',
    },
  },
  {
    id: 'zero_cost',
    input: {
      childCount: '1',
      ageStage: 'primary_low',
      campDays: '7',
      campType: 'local_day',
      cityTier: 'tier1',
      dailyCampFeePerChild: '0',
      transportPerChild: '0',
      gearAndInsurancePerChild: '0',
      pocketMoneyPerChild: '0',
      siblingDiscountEnabled: false,
      siblingDiscountRatePct: '10',
      householdMonthlyIncome: '20000',
    },
  },
]

export type PlannerErrorCode =
  | 'INVALID_CHILD_COUNT'
  | 'INVALID_CAMP_DAYS'
  | 'INVALID_MONEY_INPUT'
  | 'INVALID_DISCOUNT_RATE'
  | 'INVALID_INCOME'
  | 'OUT_OF_RANGE'

export interface CostBreakdownItem {
  key: 'campFee' | 'transport' | 'gearAndInsurance' | 'pocketMoney'
  amount: number
  sharePct: number
}

export interface CampComparisonItem {
  campType: CampTypeId
  isCurrent: boolean
  dailyCampFeePerChild: number
  campFeeNetTotal: number
  extrasTotal: number
  totalCost: number
  perChildTotalCost: number
  perChildDailyCost: number
  incomeSharePct: number
  diffVsCurrent: number
}

export interface DaysCurvePoint {
  days: number
  isCurrent: boolean
  campFeeNetTotal: number
  extrasTotal: number
  totalCost: number
  perChildTotalCost: number
  perChildDailyCost: number
}

export interface SummerCampPlannerResult {
  childCount: number
  ageStage: ChildAgeStage
  campDays: number
  campType: CampTypeId
  cityTier: CityTierId
  dailyCampFeePerChild: number
  campFeeGrossTotal: number
  siblingDiscountApplied: boolean
  siblingDiscountRatePct: number
  siblingDiscountAmount: number
  campFeeNetTotal: number
  transportTotal: number
  gearAndInsuranceTotal: number
  pocketMoneyTotal: number
  extrasTotal: number
  totalCost: number
  perChildTotalCost: number
  perChildDailyCost: number
  householdMonthlyIncome: number
  incomeSharePct: number
  budgetAlertLevel: BudgetAlertLevel
  isBudgetAlert: boolean
  breakdown: CostBreakdownItem[]
  campComparison: CampComparisonItem[]
  daysCurve: DaysCurvePoint[]
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

function roundPct(value: number): number {
  return Math.round((value + Number.EPSILON) * 10) / 10
}

function parseNonNegativeNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return 0
  const n = Number(trimmed)
  if (!Number.isFinite(n) || n < 0) return null
  return n
}

function parseIntegerInRange(
  raw: string,
  min: number,
  max: number
): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const n = Number(trimmed)
  if (!Number.isInteger(n) || n < min || n > max) return null
  return n
}

function computeBudgetAlert(
  totalCost: number,
  householdMonthlyIncome: number
): {
  incomeSharePct: number
  budgetAlertLevel: BudgetAlertLevel
  isBudgetAlert: boolean
} {
  if (totalCost === 0) {
    return {
      incomeSharePct: 0,
      budgetAlertLevel: 'zero',
      isBudgetAlert: false,
    }
  }

  const incomeSharePct =
    householdMonthlyIncome > 0
      ? roundPct((totalCost / householdMonthlyIncome) * 100)
      : 0

  if (householdMonthlyIncome <= 0) {
    return {
      incomeSharePct: 0,
      budgetAlertLevel: 'healthy',
      isBudgetAlert: false,
    }
  }

  if (incomeSharePct > BUDGET_HIGH_ALERT_THRESHOLD_PCT) {
    return {
      incomeSharePct,
      budgetAlertLevel: 'overspending',
      isBudgetAlert: true,
    }
  }

  if (incomeSharePct > BUDGET_ALERT_THRESHOLD_PCT) {
    return {
      incomeSharePct,
      budgetAlertLevel: 'caution',
      isBudgetAlert: true,
    }
  }

  return {
    incomeSharePct,
    budgetAlertLevel: 'healthy',
    isBudgetAlert: false,
  }
}

function calculateSingleCampNumbers(params: {
  childCount: number
  campDays: number
  dailyCampFeePerChild: number
  transportPerChild: number
  gearAndInsurancePerChild: number
  pocketMoneyPerChild: number
  siblingDiscountApplied: boolean
  siblingDiscountRatePct: number
  householdMonthlyIncome: number
}) {
  const effectiveDiscountFactor = params.siblingDiscountApplied
    ? 1 - params.siblingDiscountRatePct / 100
    : 1

  const campFeeGrossTotal = roundMoney(
    params.dailyCampFeePerChild * params.campDays * params.childCount
  )
  const campFeeNetTotal = roundMoney(campFeeGrossTotal * effectiveDiscountFactor)
  const siblingDiscountAmount = roundMoney(Math.max(0, campFeeGrossTotal - campFeeNetTotal))
  const transportTotal = roundMoney(params.transportPerChild * params.childCount)
  const gearAndInsuranceTotal = roundMoney(params.gearAndInsurancePerChild * params.childCount)
  const pocketMoneyTotal = roundMoney(params.pocketMoneyPerChild * params.childCount)
  const extrasTotal = roundMoney(transportTotal + gearAndInsuranceTotal + pocketMoneyTotal)
  const totalCost = roundMoney(campFeeNetTotal + extrasTotal)
  const perChildTotalCost = roundMoney(totalCost / params.childCount)
  const perChildDailyCost = roundMoney(totalCost / (params.childCount * params.campDays))
  const incomeSharePct =
    params.householdMonthlyIncome > 0
      ? roundPct((totalCost / params.householdMonthlyIncome) * 100)
      : 0

  return {
    campFeeGrossTotal,
    campFeeNetTotal,
    siblingDiscountAmount,
    transportTotal,
    gearAndInsuranceTotal,
    pocketMoneyTotal,
    extrasTotal,
    totalCost,
    perChildTotalCost,
    perChildDailyCost,
    incomeSharePct,
  }
}

export type ParseResult =
  | { ok: true; data: SummerCampPlannerResult }
  | { ok: false; error: PlannerErrorCode }

export function parseAndCalculateSummerCamp(raw: SummerCampRawInput): ParseResult {
  const childCount = parseIntegerInRange(raw.childCount, MIN_CHILDREN, MAX_CHILDREN)
  if (childCount === null) {
    return { ok: false, error: 'INVALID_CHILD_COUNT' }
  }

  const campDays = parseIntegerInRange(raw.campDays, MIN_CAMP_DAYS, MAX_CAMP_DAYS)
  if (campDays === null) {
    return { ok: false, error: 'INVALID_CAMP_DAYS' }
  }

  const dailyCampFeePerChild = parseNonNegativeNumber(raw.dailyCampFeePerChild)
  const transportPerChild = parseNonNegativeNumber(raw.transportPerChild)
  const gearAndInsurancePerChild = parseNonNegativeNumber(raw.gearAndInsurancePerChild)
  const pocketMoneyPerChild = parseNonNegativeNumber(raw.pocketMoneyPerChild)

  if (
    dailyCampFeePerChild === null ||
    transportPerChild === null ||
    gearAndInsurancePerChild === null ||
    pocketMoneyPerChild === null
  ) {
    return { ok: false, error: 'INVALID_MONEY_INPUT' }
  }

  if (
    dailyCampFeePerChild > MAX_MONEY_INPUT ||
    transportPerChild > MAX_MONEY_INPUT ||
    gearAndInsurancePerChild > MAX_MONEY_INPUT ||
    pocketMoneyPerChild > MAX_MONEY_INPUT
  ) {
    return { ok: false, error: 'OUT_OF_RANGE' }
  }

  const siblingDiscountRatePct = parseNonNegativeNumber(raw.siblingDiscountRatePct)
  if (siblingDiscountRatePct === null || siblingDiscountRatePct > 100) {
    return { ok: false, error: 'INVALID_DISCOUNT_RATE' }
  }

  const householdMonthlyIncome = parseNonNegativeNumber(raw.householdMonthlyIncome)
  if (householdMonthlyIncome === null || householdMonthlyIncome > MAX_MONEY_INPUT) {
    return { ok: false, error: 'INVALID_INCOME' }
  }

  const siblingDiscountApplied = raw.siblingDiscountEnabled && childCount >= 2

  const main = calculateSingleCampNumbers({
    childCount,
    campDays,
    dailyCampFeePerChild,
    transportPerChild,
    gearAndInsurancePerChild,
    pocketMoneyPerChild,
    siblingDiscountApplied,
    siblingDiscountRatePct,
    householdMonthlyIncome,
  })

  const alert = computeBudgetAlert(main.totalCost, householdMonthlyIncome)

  const breakdownRaw: Array<{ key: CostBreakdownItem['key']; amount: number }> = [
    { key: 'campFee', amount: main.campFeeNetTotal },
    { key: 'transport', amount: main.transportTotal },
    { key: 'gearAndInsurance', amount: main.gearAndInsuranceTotal },
    { key: 'pocketMoney', amount: main.pocketMoneyTotal },
  ]

  const breakdown: CostBreakdownItem[] = breakdownRaw.map(item => ({
    key: item.key,
    amount: item.amount,
    sharePct: main.totalCost > 0 ? roundPct((item.amount / main.totalCost) * 100) : 0,
  }))

  const campComparison: CampComparisonItem[] = CAMP_TYPE_ORDER.map(typeId => {
    if (typeId === raw.campType) {
      return {
        campType: typeId,
        isCurrent: true,
        dailyCampFeePerChild,
        campFeeNetTotal: main.campFeeNetTotal,
        extrasTotal: main.extrasTotal,
        totalCost: main.totalCost,
        perChildTotalCost: main.perChildTotalCost,
        perChildDailyCost: main.perChildDailyCost,
        incomeSharePct: alert.incomeSharePct,
        diffVsCurrent: 0,
      }
    }

    const ref = getReferenceRates(typeId, raw.cityTier)
    const calc = calculateSingleCampNumbers({
      childCount,
      campDays,
      dailyCampFeePerChild: ref.dailyCampFeePerChild,
      transportPerChild: ref.transportPerChild,
      gearAndInsurancePerChild: ref.gearAndInsurancePerChild,
      pocketMoneyPerChild: ref.pocketMoneyPerChild,
      siblingDiscountApplied,
      siblingDiscountRatePct,
      householdMonthlyIncome,
    })

    return {
      campType: typeId,
      isCurrent: false,
      dailyCampFeePerChild: ref.dailyCampFeePerChild,
      campFeeNetTotal: calc.campFeeNetTotal,
      extrasTotal: calc.extrasTotal,
      totalCost: calc.totalCost,
      perChildTotalCost: calc.perChildTotalCost,
      perChildDailyCost: calc.perChildDailyCost,
      incomeSharePct: calc.incomeSharePct,
      diffVsCurrent: roundMoney(calc.totalCost - main.totalCost),
    }
  })

  const daysSet = new Set<number>(CURVE_BASE_DAYS)
  daysSet.add(campDays)
  const sortedDays = Array.from(daysSet).sort((a, b) => a - b)

  const daysCurve: DaysCurvePoint[] = sortedDays.map(d => {
    const calc = calculateSingleCampNumbers({
      childCount,
      campDays: d,
      dailyCampFeePerChild,
      transportPerChild,
      gearAndInsurancePerChild,
      pocketMoneyPerChild,
      siblingDiscountApplied,
      siblingDiscountRatePct,
      householdMonthlyIncome,
    })
    return {
      days: d,
      isCurrent: d === campDays,
      campFeeNetTotal: calc.campFeeNetTotal,
      extrasTotal: calc.extrasTotal,
      totalCost: calc.totalCost,
      perChildTotalCost: calc.perChildTotalCost,
      perChildDailyCost: calc.perChildDailyCost,
    }
  })

  return {
    ok: true,
    data: {
      childCount,
      ageStage: raw.ageStage,
      campDays,
      campType: raw.campType,
      cityTier: raw.cityTier,
      dailyCampFeePerChild,
      campFeeGrossTotal: main.campFeeGrossTotal,
      siblingDiscountApplied,
      siblingDiscountRatePct,
      siblingDiscountAmount: main.siblingDiscountAmount,
      campFeeNetTotal: main.campFeeNetTotal,
      transportTotal: main.transportTotal,
      gearAndInsuranceTotal: main.gearAndInsuranceTotal,
      pocketMoneyTotal: main.pocketMoneyTotal,
      extrasTotal: main.extrasTotal,
      totalCost: main.totalCost,
      perChildTotalCost: main.perChildTotalCost,
      perChildDailyCost: main.perChildDailyCost,
      householdMonthlyIncome,
      incomeSharePct: alert.incomeSharePct,
      budgetAlertLevel: alert.budgetAlertLevel,
      isBudgetAlert: alert.isBudgetAlert,
      breakdown,
      campComparison,
      daysCurve,
    },
  }
}
