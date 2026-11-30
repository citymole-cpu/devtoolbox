export interface WaterTierRates {
  tier1: number
  tier2: number
  tier3: number
}

export interface WaterBillRawInput {
  usageTons: string
  tier1Rate: string
  tier2Rate: string
  tier3Rate: string
  peopleCount: string
  lastMonthTons: string
}

export interface WaterTierBreakdown {
  tier: 1 | 2 | 3
  tons: number
  rate: number
  cost: number
  tonsPercent: number
  costPercent: number
}

export interface TieredWaterBillResult {
  totalTons: number
  totalCost: number
  rawTotalCost: number
  averagePrice: number
  currentTier: 0 | 1 | 2 | 3
  remainingInTier: number | null
  tiers: [WaterTierBreakdown, WaterTierBreakdown, WaterTierBreakdown]
}

export interface PerCapitaWaterResult {
  peopleCount: number
  tonsPerPerson: number
  costPerPerson: number
}

export interface LastMonthWaterComparison {
  lastMonthTons: number
  lastMonthBill: number
  tonsDiff: number
  tonsChangePercent: number | null
  billDiff: number
  billChangePercent: number | null
}

export interface WaterBillSuccess {
  tiered: TieredWaterBillResult
  perCapita: PerCapitaWaterResult | null
  lastMonth: LastMonthWaterComparison | null
}

export type WaterInputField =
  | 'usageTons'
  | 'tier1Rate'
  | 'tier2Rate'
  | 'tier3Rate'
  | 'peopleCount'
  | 'lastMonthTons'

export type WaterErrorReason =
  | 'empty'
  | 'not_number'
  | 'negative'
  | 'not_positive'
  | 'not_integer'
  | 'out_of_range'

export interface WaterValidationError {
  field: WaterInputField
  reason: WaterErrorReason
}

export interface WaterBillOutput {
  ok: boolean
  isEmpty?: boolean
  data?: WaterBillSuccess
  errors: WaterValidationError[]
}

export const TIER_1_LIMIT = 15
export const TIER_2_LIMIT = 25
export const MAX_TONS = 1_000_000
export const MAX_RATE = 1000
export const MAX_PEOPLE = 1000

export const DEFAULT_WATER_TIER_RATES: WaterTierRates = {
  tier1: 3.5,
  tier2: 5.0,
  tier3: 7.0,
}

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export function round4(value: number): number {
  return Math.round((value + Number.EPSILON) * 10000) / 10000
}

const STRICT_NUMBER_RE = /^[+-]?(?:\d+\.?\d*|\.\d+)$/

export function parseNonNegativeWaterInput(
  raw: string,
  max: number
):
  | { ok: true; value: number }
  | { ok: false; reason: WaterErrorReason } {
  const trimmed = raw.trim()
  if (trimmed === '') {
    return { ok: false, reason: 'empty' }
  }
  if (!STRICT_NUMBER_RE.test(trimmed)) {
    return { ok: false, reason: 'not_number' }
  }
  const num = Number(trimmed)
  if (!Number.isFinite(num)) {
    return { ok: false, reason: 'not_number' }
  }
  if (num < 0) {
    return { ok: false, reason: 'negative' }
  }
  if (num > max) {
    return { ok: false, reason: 'out_of_range' }
  }
  return { ok: true, value: num }
}

export function parsePositivePeopleInput(
  raw: string,
  max: number = MAX_PEOPLE
):
  | { ok: true; value: number }
  | { ok: false; reason: WaterErrorReason } {
  const base = parseNonNegativeWaterInput(raw, max)
  if ('reason' in base) {
    return base
  }
  if (base.value === 0) {
    return { ok: false, reason: 'not_positive' }
  }
  if (!Number.isInteger(base.value)) {
    return { ok: false, reason: 'not_integer' }
  }
  return { ok: true, value: base.value }
}

/**
 * Calculate 3-tier residential water bill:
 * - Tier 1: 0–15 tons
 * - Tier 2: 16–25 tons (10-ton span)
 * - Tier 3: 26+ tons
 */
export function calculateTieredWaterBill(
  usageTons: number,
  rates: WaterTierRates
): TieredWaterBillResult {
  const safeUsage = Math.max(0, usageTons)
  const tier1Tons = round4(Math.min(safeUsage, TIER_1_LIMIT))
  const tier2Tons = round4(
    Math.min(Math.max(safeUsage - TIER_1_LIMIT, 0), TIER_2_LIMIT - TIER_1_LIMIT)
  )
  const tier3Tons = round4(Math.max(safeUsage - TIER_2_LIMIT, 0))

  const t1CostRaw = tier1Tons * rates.tier1
  const t2CostRaw = tier2Tons * rates.tier2
  const t3CostRaw = tier3Tons * rates.tier3
  const rawTotalCost = t1CostRaw + t2CostRaw + t3CostRaw
  const totalCost = round2(rawTotalCost)

  const t1Cost = round2(t1CostRaw)
  const t2Cost = round2(t2CostRaw)
  const t3Cost = round2(t3CostRaw)

  const averagePrice = safeUsage > 0 ? round4(rawTotalCost / safeUsage) : 0

  let currentTier: 0 | 1 | 2 | 3 = 0
  let remainingInTier: number | null = TIER_1_LIMIT

  if (safeUsage > 0 && safeUsage <= TIER_1_LIMIT) {
    currentTier = 1
    remainingInTier = round4(TIER_1_LIMIT - safeUsage)
  } else if (safeUsage > TIER_1_LIMIT && safeUsage <= TIER_2_LIMIT) {
    currentTier = 2
    remainingInTier = round4(TIER_2_LIMIT - safeUsage)
  } else if (safeUsage > TIER_2_LIMIT) {
    currentTier = 3
    remainingInTier = null
  }

  const makePercent = (part: number, total: number) =>
    total > 0 ? round2((part / total) * 100) : 0

  return {
    totalTons: round4(safeUsage),
    totalCost,
    rawTotalCost,
    averagePrice,
    currentTier,
    remainingInTier,
    tiers: [
      {
        tier: 1,
        tons: tier1Tons,
        rate: rates.tier1,
        cost: t1Cost,
        tonsPercent: makePercent(tier1Tons, safeUsage),
        costPercent: makePercent(t1CostRaw, rawTotalCost),
      },
      {
        tier: 2,
        tons: tier2Tons,
        rate: rates.tier2,
        cost: t2Cost,
        tonsPercent: makePercent(tier2Tons, safeUsage),
        costPercent: makePercent(t2CostRaw, rawTotalCost),
      },
      {
        tier: 3,
        tons: tier3Tons,
        rate: rates.tier3,
        cost: t3Cost,
        tonsPercent: makePercent(tier3Tons, safeUsage),
        costPercent: makePercent(t3CostRaw, rawTotalCost),
      },
    ],
  }
}

function readField(
  raw: string,
  parser: (s: string) => { ok: true; value: number } | { ok: false; reason: WaterErrorReason },
  field: WaterInputField,
  errors: WaterValidationError[]
): number | null {
  const res = parser(raw)
  if ('reason' in res) {
    errors.push({ field, reason: res.reason })
    return null
  }
  return res.value
}

export function calculateWaterBill(
  input: WaterBillRawInput
): WaterBillOutput {
  const errors: WaterValidationError[] = []

  const t1 = readField(
    input.tier1Rate,
    s => parseNonNegativeWaterInput(s, MAX_RATE),
    'tier1Rate',
    errors
  )
  const t2 = readField(
    input.tier2Rate,
    s => parseNonNegativeWaterInput(s, MAX_RATE),
    'tier2Rate',
    errors
  )
  const t3 = readField(
    input.tier3Rate,
    s => parseNonNegativeWaterInput(s, MAX_RATE),
    'tier3Rate',
    errors
  )

  let peopleParsed: number | null = null
  if (input.peopleCount.trim() !== '') {
    peopleParsed = readField(
      input.peopleCount,
      s => parsePositivePeopleInput(s, MAX_PEOPLE),
      'peopleCount',
      errors
    )
  }

  let lastMonthParsed: number | null = null
  if (input.lastMonthTons.trim() !== '') {
    lastMonthParsed = readField(
      input.lastMonthTons,
      s => parseNonNegativeWaterInput(s, MAX_TONS),
      'lastMonthTons',
      errors
    )
  }

  const usageEmpty = input.usageTons.trim() === ''
  const usageVal = readField(
    input.usageTons,
    s => parseNonNegativeWaterInput(s, MAX_TONS),
    'usageTons',
    errors
  )

  if (
    errors.length > 0 ||
    t1 === null ||
    t2 === null ||
    t3 === null ||
    usageVal === null
  ) {
    const onlyEmptyUsage =
      usageEmpty &&
      errors.length === 1 &&
      errors[0].field === 'usageTons' &&
      errors[0].reason === 'empty'
    return { ok: false, isEmpty: onlyEmptyUsage, errors }
  }

  const rates: WaterTierRates = { tier1: t1, tier2: t2, tier3: t3 }
  const tiered = calculateTieredWaterBill(usageVal, rates)

  let perCapita: PerCapitaWaterResult | null = null
  if (peopleParsed !== null) {
    perCapita = {
      peopleCount: peopleParsed,
      tonsPerPerson: round4(tiered.totalTons / peopleParsed),
      costPerPerson: round2(tiered.rawTotalCost / peopleParsed),
    }
  }

  let lastMonth: LastMonthWaterComparison | null = null
  if (lastMonthParsed !== null) {
    const lmTiered = calculateTieredWaterBill(lastMonthParsed, rates)
    const tonsDiff = round4(tiered.totalTons - lastMonthParsed)
    const tonsChangePercent =
      lastMonthParsed > 0 ? round2((tonsDiff / lastMonthParsed) * 100) : null
    const billDiff = round2(tiered.rawTotalCost - lmTiered.rawTotalCost)
    const billChangePercent =
      lmTiered.rawTotalCost > 0
        ? round2((billDiff / lmTiered.rawTotalCost) * 100)
        : null

    lastMonth = {
      lastMonthTons: round4(lastMonthParsed),
      lastMonthBill: lmTiered.totalCost,
      tonsDiff,
      tonsChangePercent,
      billDiff,
      billChangePercent,
    }
  }

  return {
    ok: true,
    errors: [],
    data: {
      tiered,
      perCapita,
      lastMonth,
    },
  }
}
