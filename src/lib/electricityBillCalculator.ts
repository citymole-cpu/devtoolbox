export type ElectricityBillingMode = 'tiered' | 'tou'

export interface TierRates {
  tier1: number
  tier2: number
  tier3: number
}

export interface TouRates {
  peak: number
  valley: number
}

export interface ElectricityBillRawInput {
  mode: ElectricityBillingMode
  usageKwh: string
  tier1Rate: string
  tier2Rate: string
  tier3Rate: string
  peakKwh: string
  valleyKwh: string
  peakRate: string
  valleyRate: string
  lastMonthKwh: string
}

export interface TierBreakdown {
  tier: 1 | 2 | 3
  kwh: number
  rate: number
  cost: number
  kwhPercent: number
  costPercent: number
}

export interface TieredBillResult {
  totalKwh: number
  totalCost: number
  rawTotalCost: number
  averagePrice: number
  currentTier: 0 | 1 | 2 | 3
  remainingInTier: number | null
  tiers: [TierBreakdown, TierBreakdown, TierBreakdown]
}

export interface TouComparisonResult {
  peakKwh: number
  valleyKwh: number
  peakRate: number
  valleyRate: number
  peakCost: number
  valleyCost: number
  touTotalKwh: number
  touTotalCost: number
  touAveragePrice: number
  tieredEquivalent: TieredBillResult
  cheaperPlan: 'tou' | 'tiered' | 'equal'
  savingsAmount: number
  savingsPercentVsTiered: number
  diffVsTiered: number
}

export interface LastMonthComparisonResult {
  lastMonthKwh: number
  lastMonthBill: number
  kwhDiff: number
  kwhChangePercent: number | null
  billDiff: number
  billChangePercent: number | null
}

export interface ElectricityBillSuccess {
  mode: ElectricityBillingMode
  totalKwh: number
  totalCost: number
  averagePrice: number
  tiered: TieredBillResult
  tou: TouComparisonResult | null
  lastMonth: LastMonthComparisonResult | null
}

export type ElectricityInputField =
  | 'usageKwh'
  | 'tier1Rate'
  | 'tier2Rate'
  | 'tier3Rate'
  | 'peakKwh'
  | 'valleyKwh'
  | 'peakRate'
  | 'valleyRate'
  | 'lastMonthKwh'

export type ElectricityErrorReason =
  | 'empty'
  | 'not_number'
  | 'negative'
  | 'out_of_range'

export interface ElectricityValidationError {
  field: ElectricityInputField
  reason: ElectricityErrorReason
}

export interface ElectricityBillOutput {
  ok: boolean
  isEmpty?: boolean
  data?: ElectricityBillSuccess
  errors: ElectricityValidationError[]
}

export const TIER_1_LIMIT = 230
export const TIER_2_LIMIT = 400
export const MAX_KWH = 1_000_000
export const MAX_RATE = 100

export const DEFAULT_TIER_RATES: TierRates = {
  tier1: 0.55,
  tier2: 0.6,
  tier3: 0.85,
}

export const DEFAULT_TOU_RATES: TouRates = {
  peak: 0.58,
  valley: 0.3,
}

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export function round4(value: number): number {
  return Math.round((value + Number.EPSILON) * 10000) / 10000
}

const STRICT_NUMBER_RE = /^[+-]?(?:\d+\.?\d*|\.\d+)$/

export function parseNonNegativeInput(
  raw: string,
  max: number
):
  | { ok: true; value: number }
  | { ok: false; reason: ElectricityErrorReason } {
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

/**
 * Calculate 3-tier residential electricity bill:
 * - Tier 1: 0–230 kWh
 * - Tier 2: 231–400 kWh (170 kWh span)
 * - Tier 3: 401+ kWh
 */
export function calculateTieredBill(
  usageKwh: number,
  rates: TierRates
): TieredBillResult {
  const safeUsage = Math.max(0, usageKwh)
  const tier1Kwh = round4(Math.min(safeUsage, TIER_1_LIMIT))
  const tier2Kwh = round4(
    Math.min(Math.max(safeUsage - TIER_1_LIMIT, 0), TIER_2_LIMIT - TIER_1_LIMIT)
  )
  const tier3Kwh = round4(Math.max(safeUsage - TIER_2_LIMIT, 0))

  const t1CostRaw = tier1Kwh * rates.tier1
  const t2CostRaw = tier2Kwh * rates.tier2
  const t3CostRaw = tier3Kwh * rates.tier3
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
    totalKwh: round4(safeUsage),
    totalCost,
    rawTotalCost,
    averagePrice,
    currentTier,
    remainingInTier,
    tiers: [
      {
        tier: 1,
        kwh: tier1Kwh,
        rate: rates.tier1,
        cost: t1Cost,
        kwhPercent: makePercent(tier1Kwh, safeUsage),
        costPercent: makePercent(t1CostRaw, rawTotalCost),
      },
      {
        tier: 2,
        kwh: tier2Kwh,
        rate: rates.tier2,
        cost: t2Cost,
        kwhPercent: makePercent(tier2Kwh, safeUsage),
        costPercent: makePercent(t2CostRaw, rawTotalCost),
      },
      {
        tier: 3,
        kwh: tier3Kwh,
        rate: rates.tier3,
        cost: t3Cost,
        kwhPercent: makePercent(tier3Kwh, safeUsage),
        costPercent: makePercent(t3CostRaw, rawTotalCost),
      },
    ],
  }
}

function readNonNegativeField(
  raw: string,
  max: number,
  field: ElectricityInputField,
  errors: ElectricityValidationError[]
): number | null {
  const res = parseNonNegativeInput(raw, max)
  if ('reason' in res) {
    errors.push({ field, reason: res.reason })
    return null
  }
  return res.value
}

export function calculateElectricityBill(
  input: ElectricityBillRawInput
): ElectricityBillOutput {
  const errors: ElectricityValidationError[] = []

  const t1 = readNonNegativeField(input.tier1Rate, MAX_RATE, 'tier1Rate', errors)
  const t2 = readNonNegativeField(input.tier2Rate, MAX_RATE, 'tier2Rate', errors)
  const t3 = readNonNegativeField(input.tier3Rate, MAX_RATE, 'tier3Rate', errors)

  let lastMonthParsed: number | null = null
  if (input.lastMonthKwh.trim() !== '') {
    lastMonthParsed = readNonNegativeField(
      input.lastMonthKwh,
      MAX_KWH,
      'lastMonthKwh',
      errors
    )
  }

  if (input.mode === 'tiered') {
    const usageEmpty = input.usageKwh.trim() === ''
    const usageVal = readNonNegativeField(input.usageKwh, MAX_KWH, 'usageKwh', errors)

    if (errors.length > 0 || t1 === null || t2 === null || t3 === null || usageVal === null) {
      const onlyEmptyUsage =
        usageEmpty &&
        errors.length === 1 &&
        errors[0].field === 'usageKwh' &&
        errors[0].reason === 'empty'
      return { ok: false, isEmpty: onlyEmptyUsage, errors }
    }

    const tierRates: TierRates = { tier1: t1, tier2: t2, tier3: t3 }
    const tiered = calculateTieredBill(usageVal, tierRates)

    let lastMonth: LastMonthComparisonResult | null = null
    if (lastMonthParsed !== null) {
      const lmTiered = calculateTieredBill(lastMonthParsed, tierRates)
      const kwhDiff = round4(tiered.totalKwh - lastMonthParsed)
      const kwhChangePercent =
        lastMonthParsed > 0 ? round2((kwhDiff / lastMonthParsed) * 100) : null
      const billDiff = round2(tiered.rawTotalCost - lmTiered.rawTotalCost)
      const billChangePercent =
        lmTiered.rawTotalCost > 0
          ? round2((billDiff / lmTiered.rawTotalCost) * 100)
          : null

      lastMonth = {
        lastMonthKwh: round4(lastMonthParsed),
        lastMonthBill: lmTiered.totalCost,
        kwhDiff,
        kwhChangePercent,
        billDiff,
        billChangePercent,
      }
    }

    return {
      ok: true,
      errors: [],
      data: {
        mode: 'tiered',
        totalKwh: tiered.totalKwh,
        totalCost: tiered.totalCost,
        averagePrice: tiered.averagePrice,
        tiered,
        tou: null,
        lastMonth,
      },
    }
  }

  // TOU mode
  const peakEmpty = input.peakKwh.trim() === ''
  const valleyEmpty = input.valleyKwh.trim() === ''
  const pKwh = readNonNegativeField(input.peakKwh, MAX_KWH, 'peakKwh', errors)
  const vKwh = readNonNegativeField(input.valleyKwh, MAX_KWH, 'valleyKwh', errors)
  const pRate = readNonNegativeField(input.peakRate, MAX_RATE, 'peakRate', errors)
  const vRate = readNonNegativeField(input.valleyRate, MAX_RATE, 'valleyRate', errors)

  if (
    errors.length > 0 ||
    t1 === null ||
    t2 === null ||
    t3 === null ||
    pKwh === null ||
    vKwh === null ||
    pRate === null ||
    vRate === null
  ) {
    const onlyEmptyTouKwh =
      peakEmpty &&
      valleyEmpty &&
      errors.every(
        e =>
          (e.field === 'peakKwh' || e.field === 'valleyKwh') &&
          e.reason === 'empty'
      )
    return { ok: false, isEmpty: onlyEmptyTouKwh, errors }
  }

  const tierRates: TierRates = { tier1: t1, tier2: t2, tier3: t3 }

  const touTotalKwh = round4(pKwh + vKwh)
  const peakCostRaw = pKwh * pRate
  const valleyCostRaw = vKwh * vRate
  const touTotalCostRaw = peakCostRaw + valleyCostRaw
  const touTotalCost = round2(touTotalCostRaw)
  const touAveragePrice =
    touTotalKwh > 0 ? round4(touTotalCostRaw / touTotalKwh) : 0

  const tieredEquivalent = calculateTieredBill(touTotalKwh, tierRates)
  const diffRaw = touTotalCostRaw - tieredEquivalent.rawTotalCost
  const diffVsTiered = round2(diffRaw)
  const savingsAmount = round2(Math.abs(diffRaw))

  let cheaperPlan: 'tou' | 'tiered' | 'equal' = 'equal'
  if (diffRaw <= -0.005) {
    cheaperPlan = 'tou'
  } else if (diffRaw >= 0.005) {
    cheaperPlan = 'tiered'
  }

  const savingsPercentVsTiered =
    tieredEquivalent.rawTotalCost > 0
      ? round2((Math.abs(diffRaw) / tieredEquivalent.rawTotalCost) * 100)
      : 0

  let lastMonth: LastMonthComparisonResult | null = null
  if (lastMonthParsed !== null) {
    const lmTiered = calculateTieredBill(lastMonthParsed, tierRates)
    const kwhDiff = round4(touTotalKwh - lastMonthParsed)
    const kwhChangePercent =
      lastMonthParsed > 0 ? round2((kwhDiff / lastMonthParsed) * 100) : null
    const billDiff = round2(touTotalCostRaw - lmTiered.rawTotalCost)
    const billChangePercent =
      lmTiered.rawTotalCost > 0
        ? round2((billDiff / lmTiered.rawTotalCost) * 100)
        : null

    lastMonth = {
      lastMonthKwh: round4(lastMonthParsed),
      lastMonthBill: lmTiered.totalCost,
      kwhDiff,
      kwhChangePercent,
      billDiff,
      billChangePercent,
    }
  }

  return {
    ok: true,
    errors: [],
    data: {
      mode: 'tou',
      totalKwh: touTotalKwh,
      totalCost: touTotalCost,
      averagePrice: touAveragePrice,
      tiered: tieredEquivalent,
      tou: {
        peakKwh: round4(pKwh),
        valleyKwh: round4(vKwh),
        peakRate: pRate,
        valleyRate: vRate,
        peakCost: round2(peakCostRaw),
        valleyCost: round2(valleyCostRaw),
        touTotalKwh,
        touTotalCost,
        touAveragePrice,
        tieredEquivalent,
        cheaperPlan,
        savingsAmount,
        savingsPercentVsTiered,
        diffVsTiered,
      },
      lastMonth,
    },
  }
}
