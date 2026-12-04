export const WEEKS_PER_YEAR = 52
export const MONTHS_PER_YEAR = 12
export const THREE_YEAR_MONTHS = 36

export const MAX_ANNUAL_CARD_PRICE = 100_000
export const MAX_MONTHLY_CARD_PRICE = 20_000
export const MAX_DROP_IN_PRICE = 5_000
export const MAX_WEEKLY_VISITS = 21
export const MAX_ADHERENCE_PCT = 100
export const MAX_HOME_EQUIPMENT_UPFRONT = 200_000
export const MAX_HOME_MONTHLY_CONSUMABLES = 20_000
export const MAX_OUTDOOR_ANNUAL_GEAR = 100_000
export const MAX_COMMUTE_MINUTES_PER_VISIT = 360
export const MAX_COMMUTE_FARE_PER_VISIT = 1_000
export const MAX_HOURLY_TIME_VALUE = 10_000

export const LOW_ADHERENCE_THRESHOLD_PCT = 50

export type PlanId =
  | 'gym_annual'
  | 'gym_monthly'
  | 'gym_dropin'
  | 'home'
  | 'outdoor'

export type GymPlanId = 'gym_annual' | 'gym_monthly' | 'gym_dropin'

export interface GymMembershipInput {
  annualCardPrice: string
  monthlyCardPrice: string
  dropInPrice: string
  plannedWeeklyVisits: string
  adherenceRatePct: string
  homeEquipmentUpfront: string
  homeMonthlyConsumables: string
  outdoorAnnualGearCost: string
  commuteMinutesPerVisit: string
  commuteFarePerVisit: string
  hourlyTimeValue: string
}

export type GymMembershipErrorCode =
  | 'empty_annual_card'
  | 'invalid_annual_card'
  | 'negative_annual_card'
  | 'annual_card_out_of_range'
  | 'empty_monthly_card'
  | 'invalid_monthly_card'
  | 'negative_monthly_card'
  | 'monthly_card_out_of_range'
  | 'empty_drop_in'
  | 'invalid_drop_in'
  | 'negative_drop_in'
  | 'drop_in_out_of_range'
  | 'empty_weekly_visits'
  | 'invalid_weekly_visits'
  | 'negative_weekly_visits'
  | 'weekly_visits_out_of_range'
  | 'empty_adherence_rate'
  | 'invalid_adherence_rate'
  | 'negative_adherence_rate'
  | 'adherence_rate_out_of_range'
  | 'empty_home_upfront'
  | 'invalid_home_upfront'
  | 'negative_home_upfront'
  | 'home_upfront_out_of_range'
  | 'empty_home_consumables'
  | 'invalid_home_consumables'
  | 'negative_home_consumables'
  | 'home_consumables_out_of_range'
  | 'empty_outdoor_gear'
  | 'invalid_outdoor_gear'
  | 'negative_outdoor_gear'
  | 'outdoor_gear_out_of_range'
  | 'empty_commute_minutes'
  | 'invalid_commute_minutes'
  | 'negative_commute_minutes'
  | 'commute_minutes_out_of_range'
  | 'empty_commute_fare'
  | 'invalid_commute_fare'
  | 'negative_commute_fare'
  | 'commute_fare_out_of_range'
  | 'empty_hourly_value'
  | 'invalid_hourly_value'
  | 'negative_hourly_value'
  | 'hourly_value_out_of_range'

export interface GymMembershipError {
  code: GymMembershipErrorCode
}

export interface PlanCostBreakdown {
  id: PlanId
  isGymPlan: boolean
  membershipOrGearYear1Cost: number
  commuteCashCost: number
  commuteTimeCost: number
  year1CashCost: number
  year1TotalCost: number
  threeYearCashCost: number
  threeYearTotalCost: number
  threeYearAvgAnnualCost: number
  membershipOnlyPerVisit: number | null
  effectiveCashPerVisit: number | null
  effectiveFullPerVisit: number | null
  isBestOverallYear1: boolean
  isBestOverallThreeYear: boolean
  isBestGymPlan: boolean
}

export interface AdherenceSensitivityRow {
  adherencePct: number
  annualVisits: number
  gymAnnualYear1Cost: number
  gymMonthlyYear1Cost: number
  gymDropInYear1Cost: number
  homeYear1Cost: number
  outdoorYear1Cost: number
  gymAnnualPerVisit: number | null
  gymMonthlyPerVisit: number | null
  gymDropInPerVisit: number | null
  bestGymPlan: GymPlanId
  bestOverallYear1Plan: PlanId
  isCurrent: boolean
}

export interface ThreeYearCurvePoint {
  month: number
  homeCumulative: number
  gymAnnualCumulative: number
  gymMonthlyCumulative: number
  gymDropInCumulative: number
  outdoorCumulative: number
}

export type AdviceMode =
  | 'zero_adherence'
  | 'commute_reversed'
  | 'home_or_outdoor_best'
  | 'dropin_best'
  | 'monthly_best'
  | 'annual_best'

export interface GymMembershipResult {
  annualCardPrice: number
  monthlyCardPrice: number
  dropInPrice: number
  plannedWeeklyVisits: number
  adherenceRatePct: number
  homeEquipmentUpfront: number
  homeMonthlyConsumables: number
  outdoorAnnualGearCost: number
  commuteMinutesPerVisit: number
  commuteFarePerVisit: number
  hourlyTimeValue: number

  plannedAnnualVisits: number
  actualAnnualVisits: number
  actualMonthlyVisits: number

  annualCommuteFare: number
  annualCommuteHours: number
  annualCommuteTimeCost: number
  annualCommuteTotalCost: number

  plans: PlanCostBreakdown[]
  bestGymPlan: GymPlanId
  bestOverallYear1Plan: PlanId
  bestOverallThreeYearPlan: PlanId
  bestPlanWithoutCommute: PlanId
  commuteReversedConclusion: boolean
  commuteReversedToNonGym: boolean

  // Breakeven & thresholds
  breakevenAnnualVsDropInVisits: number | null
  breakevenAnnualVsDropInAdherencePct: number | null
  breakevenAnnualVsMonthlyMonths: number | null
  breakevenMonthlyVsDropInVisits: number | null
  breakevenMonthlyVsDropInAdherencePct: number | null
  homeVsGymAnnualPaybackMonths: number | null

  adherenceRows: AdherenceSensitivityRow[]
  threeYearCurve: ThreeYearCurvePoint[]
  adviceMode: AdviceMode
  shouldWarnLowAdherence: boolean
}

export type GymMembershipOutput =
  | { ok: true; data: GymMembershipResult }
  | { ok: false; error: GymMembershipError }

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
  | { ok: false; error: GymMembershipError }

function parseField(
  raw: string,
  max: number,
  codeMap: Record<ParseFailReason, GymMembershipErrorCode>
): FieldResult {
  const res = parseNonNegativeNumber(raw, max)
  if ('reason' in res) {
    return { ok: false, error: { code: codeMap[res.reason] } }
  }
  return { ok: true, value: res.value }
}

function pickLowestPlan<T extends PlanId>(
  entries: Array<{ id: T; cost: number }>
): T {
  let best = entries[0]
  for (let i = 1; i < entries.length; i++) {
    if (entries[i].cost < best.cost - 1e-9) {
      best = entries[i]
    }
  }
  return best.id
}

function safePerVisit(totalCost: number, visits: number): number | null {
  if (visits <= 1e-9) return null
  return round2(totalCost / visits)
}

export function calculateGymMembership(
  input: GymMembershipInput
): GymMembershipOutput {
  const annualCard = parseField(input.annualCardPrice, MAX_ANNUAL_CARD_PRICE, {
    empty: 'empty_annual_card',
    invalid: 'invalid_annual_card',
    negative: 'negative_annual_card',
    out_of_range: 'annual_card_out_of_range',
  })
  if ('error' in annualCard) return { ok: false, error: annualCard.error }

  const monthlyCard = parseField(input.monthlyCardPrice, MAX_MONTHLY_CARD_PRICE, {
    empty: 'empty_monthly_card',
    invalid: 'invalid_monthly_card',
    negative: 'negative_monthly_card',
    out_of_range: 'monthly_card_out_of_range',
  })
  if ('error' in monthlyCard) return { ok: false, error: monthlyCard.error }

  const dropIn = parseField(input.dropInPrice, MAX_DROP_IN_PRICE, {
    empty: 'empty_drop_in',
    invalid: 'invalid_drop_in',
    negative: 'negative_drop_in',
    out_of_range: 'drop_in_out_of_range',
  })
  if ('error' in dropIn) return { ok: false, error: dropIn.error }

  const weeklyVisits = parseField(input.plannedWeeklyVisits, MAX_WEEKLY_VISITS, {
    empty: 'empty_weekly_visits',
    invalid: 'invalid_weekly_visits',
    negative: 'negative_weekly_visits',
    out_of_range: 'weekly_visits_out_of_range',
  })
  if ('error' in weeklyVisits) return { ok: false, error: weeklyVisits.error }

  const adherence = parseField(input.adherenceRatePct, MAX_ADHERENCE_PCT, {
    empty: 'empty_adherence_rate',
    invalid: 'invalid_adherence_rate',
    negative: 'negative_adherence_rate',
    out_of_range: 'adherence_rate_out_of_range',
  })
  if ('error' in adherence) return { ok: false, error: adherence.error }

  const homeUpfront = parseField(
    input.homeEquipmentUpfront,
    MAX_HOME_EQUIPMENT_UPFRONT,
    {
      empty: 'empty_home_upfront',
      invalid: 'invalid_home_upfront',
      negative: 'negative_home_upfront',
      out_of_range: 'home_upfront_out_of_range',
    }
  )
  if ('error' in homeUpfront) return { ok: false, error: homeUpfront.error }

  const homeConsumables = parseField(
    input.homeMonthlyConsumables,
    MAX_HOME_MONTHLY_CONSUMABLES,
    {
      empty: 'empty_home_consumables',
      invalid: 'invalid_home_consumables',
      negative: 'negative_home_consumables',
      out_of_range: 'home_consumables_out_of_range',
    }
  )
  if ('error' in homeConsumables) return { ok: false, error: homeConsumables.error }

  const outdoorGear = parseField(
    input.outdoorAnnualGearCost,
    MAX_OUTDOOR_ANNUAL_GEAR,
    {
      empty: 'empty_outdoor_gear',
      invalid: 'invalid_outdoor_gear',
      negative: 'negative_outdoor_gear',
      out_of_range: 'outdoor_gear_out_of_range',
    }
  )
  if ('error' in outdoorGear) return { ok: false, error: outdoorGear.error }

  const commuteMinutes = parseField(
    input.commuteMinutesPerVisit,
    MAX_COMMUTE_MINUTES_PER_VISIT,
    {
      empty: 'empty_commute_minutes',
      invalid: 'invalid_commute_minutes',
      negative: 'negative_commute_minutes',
      out_of_range: 'commute_minutes_out_of_range',
    }
  )
  if ('error' in commuteMinutes) return { ok: false, error: commuteMinutes.error }

  const commuteFare = parseField(
    input.commuteFarePerVisit,
    MAX_COMMUTE_FARE_PER_VISIT,
    {
      empty: 'empty_commute_fare',
      invalid: 'invalid_commute_fare',
      negative: 'negative_commute_fare',
      out_of_range: 'commute_fare_out_of_range',
    }
  )
  if ('error' in commuteFare) return { ok: false, error: commuteFare.error }

  const hourlyValue = parseField(input.hourlyTimeValue, MAX_HOURLY_TIME_VALUE, {
    empty: 'empty_hourly_value',
    invalid: 'invalid_hourly_value',
    negative: 'negative_hourly_value',
    out_of_range: 'hourly_value_out_of_range',
  })
  if ('error' in hourlyValue) return { ok: false, error: hourlyValue.error }

  const annPrice = annualCard.value
  const monPrice = monthlyCard.value
  const dropPrice = dropIn.value
  const wkVisits = weeklyVisits.value
  const adhPct = adherence.value
  const hUpfront = homeUpfront.value
  const hMonthly = homeConsumables.value
  const outGear = outdoorGear.value
  const comMin = commuteMinutes.value
  const comFare = commuteFare.value
  const hVal = hourlyValue.value

  const rawPlannedAnnualVisits = wkVisits * WEEKS_PER_YEAR
  const rawActualAnnualVisits = rawPlannedAnnualVisits * (adhPct / 100)
  const plannedAnnualVisits = round1(rawPlannedAnnualVisits)
  const actualAnnualVisits = round1(rawActualAnnualVisits)
  const actualMonthlyVisits = round1(rawActualAnnualVisits / MONTHS_PER_YEAR)

  const rawCommuteFare = rawActualAnnualVisits * comFare
  const rawCommuteHours = (rawActualAnnualVisits * comMin) / 60
  const rawCommuteTimeCost = rawCommuteHours * hVal
  const annualCommuteFare = round2(rawCommuteFare)
  const annualCommuteHours = round1(rawCommuteHours)
  const annualCommuteTimeCost = round2(rawCommuteTimeCost)
  const annualCommuteTotalCost = round2(rawCommuteFare + rawCommuteTimeCost)

  // Membership / gear annual base costs (Year 1)
  const gymAnnualBase = round2(annPrice)
  const gymMonthlyBase = round2(monPrice * MONTHS_PER_YEAR)
  const gymDropInBase = round2(rawActualAnnualVisits * dropPrice)
  const homeYear1Base = round2(hUpfront + hMonthly * MONTHS_PER_YEAR)
  const outdoorYear1Base = round2(outGear)

  // Raw plan construction helper
  const rawPlans: Array<{
    id: PlanId
    isGymPlan: boolean
    baseYear1: number
    commuteCash: number
    commuteTime: number
    threeYearCash: number
    threeYearTotal: number
  }> = [
    {
      id: 'gym_annual',
      isGymPlan: true,
      baseYear1: gymAnnualBase,
      commuteCash: annualCommuteFare,
      commuteTime: annualCommuteTimeCost,
      threeYearCash: round2((gymAnnualBase + rawCommuteFare) * 3),
      threeYearTotal: round2((gymAnnualBase + rawCommuteFare + rawCommuteTimeCost) * 3),
    },
    {
      id: 'gym_monthly',
      isGymPlan: true,
      baseYear1: gymMonthlyBase,
      commuteCash: annualCommuteFare,
      commuteTime: annualCommuteTimeCost,
      threeYearCash: round2((gymMonthlyBase + rawCommuteFare) * 3),
      threeYearTotal: round2((gymMonthlyBase + rawCommuteFare + rawCommuteTimeCost) * 3),
    },
    {
      id: 'gym_dropin',
      isGymPlan: true,
      baseYear1: gymDropInBase,
      commuteCash: annualCommuteFare,
      commuteTime: annualCommuteTimeCost,
      threeYearCash: round2((gymDropInBase + rawCommuteFare) * 3),
      threeYearTotal: round2((gymDropInBase + rawCommuteFare + rawCommuteTimeCost) * 3),
    },
    {
      id: 'home',
      isGymPlan: false,
      baseYear1: homeYear1Base,
      commuteCash: 0,
      commuteTime: 0,
      threeYearCash: round2(hUpfront + hMonthly * THREE_YEAR_MONTHS),
      threeYearTotal: round2(hUpfront + hMonthly * THREE_YEAR_MONTHS),
    },
    {
      id: 'outdoor',
      isGymPlan: false,
      baseYear1: outdoorYear1Base,
      commuteCash: 0,
      commuteTime: 0,
      threeYearCash: round2(outdoorYear1Base * 3),
      threeYearTotal: round2(outdoorYear1Base * 3),
    },
  ]

  const bestGymPlan = pickLowestPlan<GymPlanId>(
    rawPlans
      .filter((p): p is typeof p & { id: GymPlanId } => p.isGymPlan)
      .map(p => ({
        id: p.id,
        cost: p.baseYear1 + p.commuteCash + p.commuteTime,
      }))
  )

  const bestOverallYear1Plan = pickLowestPlan<PlanId>(
    rawPlans.map(p => ({
      id: p.id,
      cost: p.baseYear1 + p.commuteCash + p.commuteTime,
    }))
  )

  const bestOverallThreeYearPlan = pickLowestPlan<PlanId>(
    rawPlans.map(p => ({
      id: p.id,
      cost: p.threeYearTotal,
    }))
  )

  const bestPlanWithoutCommute = pickLowestPlan<PlanId>(
    rawPlans.map(p => ({
      id: p.id,
      cost: p.baseYear1,
    }))
  )

  const isGymPlanId = (id: PlanId): boolean =>
    id === 'gym_annual' || id === 'gym_monthly' || id === 'gym_dropin'

  const commuteReversedConclusion =
    bestPlanWithoutCommute !== bestOverallYear1Plan &&
    annualCommuteTotalCost > 0.01

  const commuteReversedToNonGym =
    isGymPlanId(bestPlanWithoutCommute) && !isGymPlanId(bestOverallYear1Plan)

  const plans: PlanCostBreakdown[] = rawPlans.map(p => {
    const year1CashCost = round2(p.baseYear1 + p.commuteCash)
    const year1TotalCost = round2(year1CashCost + p.commuteTime)
    return {
      id: p.id,
      isGymPlan: p.isGymPlan,
      membershipOrGearYear1Cost: p.baseYear1,
      commuteCashCost: p.commuteCash,
      commuteTimeCost: p.commuteTime,
      year1CashCost,
      year1TotalCost,
      threeYearCashCost: p.threeYearCash,
      threeYearTotalCost: p.threeYearTotal,
      threeYearAvgAnnualCost: round2(p.threeYearTotal / 3),
      membershipOnlyPerVisit: safePerVisit(p.baseYear1, rawActualAnnualVisits),
      effectiveCashPerVisit: safePerVisit(year1CashCost, rawActualAnnualVisits),
      effectiveFullPerVisit: safePerVisit(year1TotalCost, rawActualAnnualVisits),
      isBestOverallYear1: p.id === bestOverallYear1Plan,
      isBestOverallThreeYear: p.id === bestOverallThreeYearPlan,
      isBestGymPlan: p.id === bestGymPlan,
    }
  })

  // Breakeven metrics
  let breakevenAnnualVsDropInVisits: number | null = null
  let breakevenAnnualVsDropInAdherencePct: number | null = null
  if (dropPrice > 1e-9) {
    const exactVisits = annPrice / dropPrice
    breakevenAnnualVsDropInVisits = Math.ceil(exactVisits)
    if (rawPlannedAnnualVisits > 1e-9) {
      breakevenAnnualVsDropInAdherencePct = round1(
        (exactVisits / rawPlannedAnnualVisits) * 100
      )
    }
  }

  let breakevenAnnualVsMonthlyMonths: number | null = null
  if (monPrice > 1e-9) {
    breakevenAnnualVsMonthlyMonths = round1(annPrice / monPrice)
  }

  let breakevenMonthlyVsDropInVisits: number | null = null
  let breakevenMonthlyVsDropInAdherencePct: number | null = null
  if (dropPrice > 1e-9) {
    const exactMonthlyVisits = (monPrice * MONTHS_PER_YEAR) / dropPrice
    breakevenMonthlyVsDropInVisits = Math.ceil(exactMonthlyVisits)
    if (rawPlannedAnnualVisits > 1e-9) {
      breakevenMonthlyVsDropInAdherencePct = round1(
        (exactMonthlyVisits / rawPlannedAnnualVisits) * 100
      )
    }
  }

  // Home vs Gym Annual 3-year payback (months)
  const gymAnnualMonthlyBurn = (annPrice + rawCommuteFare + rawCommuteTimeCost) / 12
  let homeVsGymAnnualPaybackMonths: number | null = null
  if (hUpfront <= 1e-9) {
    if (hMonthly < gymAnnualMonthlyBurn - 1e-9) {
      homeVsGymAnnualPaybackMonths = 0
    }
  } else if (gymAnnualMonthlyBurn > hMonthly + 1e-9) {
    const payback = hUpfront / (gymAnnualMonthlyBurn - hMonthly)
    if (payback <= THREE_YEAR_MONTHS) {
      homeVsGymAnnualPaybackMonths = round1(payback)
    }
  }

  // Adherence sensitivity table (0%..100% + current adherence)
  const baseRates = [0, 20, 40, 50, 60, 80, 100]
  const roundedCurrentAdh = round1(adhPct)
  const rateSet = new Set<number>(baseRates)
  rateSet.add(roundedCurrentAdh)
  const sortedRates = [...rateSet].sort((a, b) => a - b)

  const adherenceRows: AdherenceSensitivityRow[] = sortedRates.map(rate => {
    const visitsRaw = rawPlannedAnnualVisits * (rate / 100)
    const visits = round1(visitsRaw)
    const commPerYear = visitsRaw * (comFare + (comMin / 60) * hVal)
    const gAnnualCost = round2(annPrice + commPerYear)
    const gMonthlyCost = round2(monPrice * MONTHS_PER_YEAR + commPerYear)
    const gDropCost = round2(visitsRaw * dropPrice + commPerYear)

    const bestGymAtRate = pickLowestPlan<GymPlanId>([
      { id: 'gym_annual', cost: gAnnualCost },
      { id: 'gym_monthly', cost: gMonthlyCost },
      { id: 'gym_dropin', cost: gDropCost },
    ])

    const bestOverallAtRate = pickLowestPlan<PlanId>([
      { id: 'gym_annual', cost: gAnnualCost },
      { id: 'gym_monthly', cost: gMonthlyCost },
      { id: 'gym_dropin', cost: gDropCost },
      { id: 'home', cost: homeYear1Base },
      { id: 'outdoor', cost: outdoorYear1Base },
    ])

    return {
      adherencePct: rate,
      annualVisits: visits,
      gymAnnualYear1Cost: gAnnualCost,
      gymMonthlyYear1Cost: gMonthlyCost,
      gymDropInYear1Cost: gDropCost,
      homeYear1Cost: homeYear1Base,
      outdoorYear1Cost: outdoorYear1Base,
      gymAnnualPerVisit: safePerVisit(gAnnualCost, visitsRaw),
      gymMonthlyPerVisit: safePerVisit(gMonthlyCost, visitsRaw),
      gymDropInPerVisit: safePerVisit(gDropCost, visitsRaw),
      bestGymPlan: bestGymAtRate,
      bestOverallYear1Plan: bestOverallAtRate,
      isCurrent: Math.abs(rate - roundedCurrentAdh) < 0.05,
    }
  })

  // 3-Year Cumulative Cost Curve (0 to 36 months, step 3 months)
  const gymMonthlyMonthlyBurn =
    (monPrice * MONTHS_PER_YEAR + rawCommuteFare + rawCommuteTimeCost) / 12
  const gymDropInMonthlyBurn =
    (rawActualAnnualVisits * dropPrice + rawCommuteFare + rawCommuteTimeCost) / 12
  const outdoorMonthlyBurn = outGear / 12

  const threeYearCurve: ThreeYearCurvePoint[] = []
  for (let m = 0; m <= THREE_YEAR_MONTHS; m += 3) {
    threeYearCurve.push({
      month: m,
      homeCumulative: round2(hUpfront + hMonthly * m),
      gymAnnualCumulative: round2(gymAnnualMonthlyBurn * m),
      gymMonthlyCumulative: round2(gymMonthlyMonthlyBurn * m),
      gymDropInCumulative: round2(gymDropInMonthlyBurn * m),
      outdoorCumulative: round2(outdoorMonthlyBurn * m),
    })
  }

  // Advice mode
  const shouldWarnLowAdherence =
    rawActualAnnualVisits === 0 ||
    adhPct < LOW_ADHERENCE_THRESHOLD_PCT ||
    (breakevenAnnualVsDropInAdherencePct !== null &&
      adhPct < breakevenAnnualVsDropInAdherencePct)

  let adviceMode: AdviceMode = 'annual_best'
  if (rawActualAnnualVisits <= 1e-9) {
    adviceMode = 'zero_adherence'
  } else if (commuteReversedToNonGym) {
    adviceMode = 'commute_reversed'
  } else if (
    bestOverallYear1Plan === 'home' ||
    bestOverallYear1Plan === 'outdoor'
  ) {
    adviceMode = 'home_or_outdoor_best'
  } else if (bestOverallYear1Plan === 'gym_dropin') {
    adviceMode = 'dropin_best'
  } else if (bestOverallYear1Plan === 'gym_monthly') {
    adviceMode = 'monthly_best'
  } else {
    adviceMode = 'annual_best'
  }

  return {
    ok: true,
    data: {
      annualCardPrice: annPrice,
      monthlyCardPrice: monPrice,
      dropInPrice: dropPrice,
      plannedWeeklyVisits: wkVisits,
      adherenceRatePct: adhPct,
      homeEquipmentUpfront: hUpfront,
      homeMonthlyConsumables: hMonthly,
      outdoorAnnualGearCost: outGear,
      commuteMinutesPerVisit: comMin,
      commuteFarePerVisit: comFare,
      hourlyTimeValue: hVal,

      plannedAnnualVisits,
      actualAnnualVisits,
      actualMonthlyVisits,

      annualCommuteFare,
      annualCommuteHours,
      annualCommuteTimeCost,
      annualCommuteTotalCost,

      plans,
      bestGymPlan,
      bestOverallYear1Plan,
      bestOverallThreeYearPlan,
      bestPlanWithoutCommute,
      commuteReversedConclusion,
      commuteReversedToNonGym,

      breakevenAnnualVsDropInVisits,
      breakevenAnnualVsDropInAdherencePct,
      breakevenAnnualVsMonthlyMonths,
      breakevenMonthlyVsDropInVisits,
      breakevenMonthlyVsDropInAdherencePct,
      homeVsGymAnnualPaybackMonths,

      adherenceRows,
      threeYearCurve,
      adviceMode,
      shouldWarnLowAdherence,
    },
  }
}
