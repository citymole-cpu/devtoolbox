export type DestinationTierId =
  | 'nearby'
  | 'domestic_long'
  | 'outbound_short'
  | 'outbound_long'

export const DESTINATION_TIER_ORDER: DestinationTierId[] = [
  'nearby',
  'domestic_long',
  'outbound_short',
  'outbound_long',
]

export const MIN_TRIPS = 1
export const MAX_TRIPS = 6
export const MIN_DAYS = 1
export const MAX_DAYS = 30
export const MIN_ADULTS = 0
export const MAX_ADULTS = 20
export const MIN_CHILDREN = 0
export const MAX_CHILDREN = 20
export const MAX_CHILD_RATIO_PCT = 100
export const DEFAULT_CHILD_COST_RATIO_PCT = 50
export const MAX_MONEY_INPUT = 10_000_000
export const MAX_INCOME_INPUT = 100_000_000

export const INCOME_CAUTION_THRESHOLD_PCT = 5
export const INCOME_HIGH_THRESHOLD_PCT = 10

export interface TierDailyReference {
  dailyTotal: number
  transport: number
  accommodation: number
  meals: number
  tickets: number
  defaultDays: number
}

/**
 * Reference per-adult daily travel spending (RMB/person/day) including
 * transport, accommodation, meals, and tickets/activities.
 */
export const TIER_REFERENCE_BREAKDOWN: Record<DestinationTierId, TierDailyReference> = {
  nearby: {
    dailyTotal: 360,
    transport: 80,
    accommodation: 140,
    meals: 90,
    tickets: 50,
    defaultDays: 2,
  },
  domestic_long: {
    dailyTotal: 850,
    transport: 280,
    accommodation: 300,
    meals: 150,
    tickets: 120,
    defaultDays: 5,
  },
  outbound_short: {
    dailyTotal: 1550,
    transport: 520,
    accommodation: 550,
    meals: 280,
    tickets: 200,
    defaultDays: 6,
  },
  outbound_long: {
    dailyTotal: 2800,
    transport: 1000,
    accommodation: 950,
    meals: 500,
    tickets: 350,
    defaultDays: 10,
  },
}

export interface TripRawConfig {
  tier: DestinationTierId
  adults: string
  children: string
  days: string
  dailyCostPerAdult: string
}

export interface FamilyAnnualTravelRawInput {
  tripCount: string
  trips: TripRawConfig[]
  childCostRatioPct: string
  annualFixedCost: string
  annualNetIncome: string
}

export interface FamilyTravelPreset {
  id:
    | 'weekend_nearby'
    | 'balanced_family'
    | 'multi_generation'
    | 'outbound_explorer'
  input: FamilyAnnualTravelRawInput
}

function makeTrip(
  tier: DestinationTierId,
  adults = 2,
  children = 1,
  days?: number,
  dailyCostPerAdult?: number
): TripRawConfig {
  const ref = TIER_REFERENCE_BREAKDOWN[tier]
  return {
    tier,
    adults: String(adults),
    children: String(children),
    days: String(days ?? ref.defaultDays),
    dailyCostPerAdult: String(dailyCostPerAdult ?? ref.dailyTotal),
  }
}

export function createDefaultTripPool(
  baseTrips: TripRawConfig[] = []
): TripRawConfig[] {
  const defaults: TripRawConfig[] = [
    makeTrip('nearby', 2, 1, 2, 360),
    makeTrip('nearby', 2, 1, 3, 360),
    makeTrip('domestic_long', 2, 1, 5, 850),
    makeTrip('nearby', 2, 1, 2, 360),
    makeTrip('outbound_short', 2, 1, 6, 1550),
    makeTrip('nearby', 2, 1, 2, 360),
  ]
  return defaults.map((fallback, idx) => baseTrips[idx] ?? fallback)
}

export const FAMILY_TRAVEL_PRESETS: FamilyTravelPreset[] = [
  {
    id: 'balanced_family',
    input: {
      tripCount: '3',
      trips: createDefaultTripPool([
        makeTrip('nearby', 2, 1, 2, 360),
        makeTrip('nearby', 2, 1, 3, 380),
        makeTrip('domestic_long', 2, 1, 5, 850),
      ]),
      childCostRatioPct: '50',
      annualFixedCost: '1200',
      annualNetIncome: '300000',
    },
  },
  {
    id: 'weekend_nearby',
    input: {
      tripCount: '4',
      trips: createDefaultTripPool([
        makeTrip('nearby', 2, 1, 2, 350),
        makeTrip('nearby', 2, 1, 2, 350),
        makeTrip('nearby', 2, 1, 3, 380),
        makeTrip('nearby', 2, 1, 2, 350),
      ]),
      childCostRatioPct: '50',
      annualFixedCost: '800',
      annualNetIncome: '240000',
    },
  },
  {
    id: 'multi_generation',
    input: {
      tripCount: '2',
      trips: createDefaultTripPool([
        makeTrip('nearby', 4, 1, 3, 360),
        makeTrip('domestic_long', 4, 1, 6, 820),
      ]),
      childCostRatioPct: '50',
      annualFixedCost: '1600',
      annualNetIncome: '360000',
    },
  },
  {
    id: 'outbound_explorer',
    input: {
      tripCount: '3',
      trips: createDefaultTripPool([
        makeTrip('nearby', 2, 1, 2, 380),
        makeTrip('outbound_short', 2, 1, 6, 1550),
        makeTrip('outbound_long', 2, 1, 10, 2800),
      ]),
      childCostRatioPct: '60',
      annualFixedCost: '3000',
      annualNetIncome: '500000',
    },
  },
]

export type TravelPlannerErrorCode =
  | 'invalid_trip_count'
  | 'invalid_adults'
  | 'invalid_children'
  | 'empty_travelers'
  | 'invalid_days'
  | 'invalid_daily_cost'
  | 'invalid_child_ratio'
  | 'invalid_fixed_cost'
  | 'invalid_income'

export type IncomeAlertLevel = 'healthy' | 'caution' | 'high' | 'no_income'

export interface TripBreakdown {
  tripIndex: number
  tier: DestinationTierId
  adults: number
  children: number
  headcount: number
  effectiveTravelers: number
  days: number
  dailyCostPerAdult: number
  dailyCostPerChild: number
  adultTotal: number
  childTotal: number
  tripTotal: number
  dailyAverage: number
  perPersonAverage: number
  shareOfAnnualPct: number
}

export interface TierComparisonRow {
  tier: DestinationTierId
  referenceDailyPerAdult: number
  tripsSubtotal: number
  annualTotal: number
  perPersonAnnual: number
  diffFromCurrent: number
  incomeSharePct: number | null
}

export interface FrequencyCurvePoint {
  tripCount: number
  tripsSubtotal: number
  annualTotal: number
  incomeSharePct: number | null
  isCurrent: boolean
}

export interface FamilyAnnualTravelResult {
  tripCount: number
  childCostRatioPct: number
  annualFixedCost: number
  annualNetIncome: number
  tripBreakdowns: TripBreakdown[]
  tripsSubtotal: number
  annualTotal: number
  totalTravelDays: number
  totalPersonTrips: number
  maxFamilyHeadcount: number
  averageHeadcountPerTrip: number
  perPersonAnnualCost: number
  overallTripDailyAverage: number
  incomeSharePct: number | null
  incomeAlertLevel: IncomeAlertLevel
  cautionThresholdAmount: number
  highThresholdAmount: number
  tierComparison: TierComparisonRow[]
  frequencyCurve: FrequencyCurvePoint[]
}

export type FamilyAnnualTravelParseResult =
  | { data: FamilyAnnualTravelResult }
  | { error: TravelPlannerErrorCode; errorTripIndex?: number }

function parseStrictNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const n = Number(trimmed)
  return Number.isFinite(n) ? n : null
}

function parseStrictIntInRange(
  raw: string,
  min: number,
  max: number
): number | null {
  const n = parseStrictNumber(raw)
  if (n === null || !Number.isInteger(n) || n < min || n > max) {
    return null
  }
  return n
}

export function parseAndCalculateFamilyAnnualTravel(
  raw: FamilyAnnualTravelRawInput
): FamilyAnnualTravelParseResult {
  const tripCount = parseStrictIntInRange(raw.tripCount, MIN_TRIPS, MAX_TRIPS)
  if (tripCount === null) {
    return { error: 'invalid_trip_count' }
  }

  const childCostRatioPct = parseStrictNumber(raw.childCostRatioPct)
  if (
    childCostRatioPct === null ||
    childCostRatioPct < 0 ||
    childCostRatioPct > MAX_CHILD_RATIO_PCT
  ) {
    return { error: 'invalid_child_ratio' }
  }

  const annualFixedCost = parseStrictNumber(raw.annualFixedCost)
  if (
    annualFixedCost === null ||
    annualFixedCost < 0 ||
    annualFixedCost > MAX_MONEY_INPUT
  ) {
    return { error: 'invalid_fixed_cost' }
  }

  const annualNetIncome = parseStrictNumber(raw.annualNetIncome)
  if (
    annualNetIncome === null ||
    annualNetIncome < 0 ||
    annualNetIncome > MAX_INCOME_INPUT
  ) {
    return { error: 'invalid_income' }
  }

  const childRatio = childCostRatioPct / 100
  const rawTrips = raw.trips ?? []

  interface TempTrip {
    tripIndex: number
    tier: DestinationTierId
    adults: number
    children: number
    headcount: number
    effectiveTravelers: number
    days: number
    dailyCostPerAdult: number
    dailyCostPerChild: number
    adultTotal: number
    childTotal: number
    tripTotal: number
    dailyAverage: number
    perPersonAverage: number
  }

  const tempTrips: TempTrip[] = []

  for (let i = 0; i < tripCount; i++) {
    const tripCfg = rawTrips[i]
    if (!tripCfg) {
      return { error: 'invalid_days', errorTripIndex: i + 1 }
    }

    const adults = parseStrictIntInRange(tripCfg.adults, MIN_ADULTS, MAX_ADULTS)
    if (adults === null) {
      return { error: 'invalid_adults', errorTripIndex: i + 1 }
    }

    const children = parseStrictIntInRange(
      tripCfg.children,
      MIN_CHILDREN,
      MAX_CHILDREN
    )
    if (children === null) {
      return { error: 'invalid_children', errorTripIndex: i + 1 }
    }

    const headcount = adults + children
    if (headcount < 1) {
      return { error: 'empty_travelers', errorTripIndex: i + 1 }
    }

    const days = parseStrictIntInRange(tripCfg.days, MIN_DAYS, MAX_DAYS)
    if (days === null) {
      return { error: 'invalid_days', errorTripIndex: i + 1 }
    }

    const dailyCostPerAdult = parseStrictNumber(tripCfg.dailyCostPerAdult)
    if (
      dailyCostPerAdult === null ||
      dailyCostPerAdult < 0 ||
      dailyCostPerAdult > MAX_MONEY_INPUT
    ) {
      return { error: 'invalid_daily_cost', errorTripIndex: i + 1 }
    }

    const dailyCostPerChild = dailyCostPerAdult * childRatio
    const adultTotal = adults * days * dailyCostPerAdult
    const childTotal = children * days * dailyCostPerChild
    const tripTotal = adultTotal + childTotal
    const effectiveTravelers = adults + children * childRatio

    tempTrips.push({
      tripIndex: i + 1,
      tier: tripCfg.tier,
      adults,
      children,
      headcount,
      effectiveTravelers,
      days,
      dailyCostPerAdult,
      dailyCostPerChild,
      adultTotal,
      childTotal,
      tripTotal,
      dailyAverage: tripTotal / days,
      perPersonAverage: headcount > 0 ? tripTotal / headcount : 0,
    })
  }

  const tripsSubtotal = tempTrips.reduce((sum, t) => sum + t.tripTotal, 0)
  const annualTotal = tripsSubtotal + annualFixedCost
  const totalTravelDays = tempTrips.reduce((sum, t) => sum + t.days, 0)
  const totalPersonTrips = tempTrips.reduce((sum, t) => sum + t.headcount, 0)
  const maxFamilyHeadcount = Math.max(...tempTrips.map(t => t.headcount))
  const averageHeadcountPerTrip = totalPersonTrips / tripCount

  const perPersonAnnualCost =
    maxFamilyHeadcount > 0 ? annualTotal / maxFamilyHeadcount : 0
  const overallTripDailyAverage =
    totalTravelDays > 0 ? tripsSubtotal / totalTravelDays : 0

  const tripBreakdowns: TripBreakdown[] = tempTrips.map(t => ({
    ...t,
    shareOfAnnualPct: annualTotal > 0 ? (t.tripTotal / annualTotal) * 100 : 0,
  }))

  const incomeSharePct =
    annualNetIncome > 0 ? (annualTotal / annualNetIncome) * 100 : null

  let incomeAlertLevel: IncomeAlertLevel = 'no_income'
  if (incomeSharePct !== null) {
    if (incomeSharePct > INCOME_HIGH_THRESHOLD_PCT) {
      incomeAlertLevel = 'high'
    } else if (incomeSharePct > INCOME_CAUTION_THRESHOLD_PCT) {
      incomeAlertLevel = 'caution'
    } else {
      incomeAlertLevel = 'healthy'
    }
  }

  const effectivePersonDaysTotal = tempTrips.reduce(
    (sum, t) => sum + t.effectiveTravelers * t.days,
    0
  )

  const tierComparison: TierComparisonRow[] = DESTINATION_TIER_ORDER.map(
    tier => {
      const refDaily = TIER_REFERENCE_BREAKDOWN[tier].dailyTotal
      const tierTripsSubtotal = effectivePersonDaysTotal * refDaily
      const tierAnnualTotal = tierTripsSubtotal + annualFixedCost
      return {
        tier,
        referenceDailyPerAdult: refDaily,
        tripsSubtotal: tierTripsSubtotal,
        annualTotal: tierAnnualTotal,
        perPersonAnnual:
          maxFamilyHeadcount > 0 ? tierAnnualTotal / maxFamilyHeadcount : 0,
        diffFromCurrent: tierAnnualTotal - annualTotal,
        incomeSharePct:
          annualNetIncome > 0 ? (tierAnnualTotal / annualNetIncome) * 100 : null,
      }
    }
  )

  const avgTripCost = tripsSubtotal / tripCount
  const frequencyCurve: FrequencyCurvePoint[] = Array.from(
    { length: MAX_TRIPS },
    (_, idx) => {
      const count = idx + 1
      let curveTripsSubtotal: number
      if (count <= tripCount) {
        curveTripsSubtotal = tempTrips
          .slice(0, count)
          .reduce((sum, t) => sum + t.tripTotal, 0)
      } else {
        curveTripsSubtotal = tripsSubtotal + (count - tripCount) * avgTripCost
      }
      const curveAnnualTotal = curveTripsSubtotal + annualFixedCost
      return {
        tripCount: count,
        tripsSubtotal: curveTripsSubtotal,
        annualTotal: curveAnnualTotal,
        incomeSharePct:
          annualNetIncome > 0
            ? (curveAnnualTotal / annualNetIncome) * 100
            : null,
        isCurrent: count === tripCount,
      }
    }
  )

  return {
    data: {
      tripCount,
      childCostRatioPct,
      annualFixedCost,
      annualNetIncome,
      tripBreakdowns,
      tripsSubtotal,
      annualTotal,
      totalTravelDays,
      totalPersonTrips,
      maxFamilyHeadcount,
      averageHeadcountPerTrip,
      perPersonAnnualCost,
      overallTripDailyAverage,
      incomeSharePct,
      incomeAlertLevel,
      cautionThresholdAmount:
        annualNetIncome > 0
          ? annualNetIncome * (INCOME_CAUTION_THRESHOLD_PCT / 100)
          : 0,
      highThresholdAmount:
        annualNetIncome > 0
          ? annualNetIncome * (INCOME_HIGH_THRESHOLD_PCT / 100)
          : 0,
      tierComparison,
      frequencyCurve,
    },
  }
}
