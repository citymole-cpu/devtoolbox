export interface GasTierRates {
  tier1: number
  tier2: number
  tier3: number
}

export interface GasBillRawInput {
  usageM3: string
  tier1Rate: string
  tier2Rate: string
  tier3Rate: string
  peopleCount: string
  lastMonthM3: string
}

export interface GasTierBreakdown {
  tier: 1 | 2 | 3
  m3: number
  rate: number
  cost: number
  m3Percent: number
  costPercent: number
}

export interface TieredGasBillResult {
  totalM3: number
  totalCost: number
  rawTotalCost: number
  averagePrice: number
  currentTier: 0 | 1 | 2 | 3
  remainingInTier: number | null
  tiers: [GasTierBreakdown, GasTierBreakdown, GasTierBreakdown]
}

export interface PerCapitaGasResult {
  peopleCount: number
  m3PerPerson: number
  costPerPerson: number
}

export interface LastMonthGasComparison {
  lastMonthM3: number
  lastMonthBill: number
  m3Diff: number
  m3ChangePercent: number | null
  billDiff: number
  billChangePercent: number | null
}

export interface GasBillSuccess {
  tiered: TieredGasBillResult
  perCapita: PerCapitaGasResult | null
  lastMonth: LastMonthGasComparison | null
}

export type GasInputField =
  | 'usageM3'
  | 'tier1Rate'
  | 'tier2Rate'
  | 'tier3Rate'
  | 'peopleCount'
  | 'lastMonthM3'

export type GasErrorReason =
  | 'empty'
  | 'not_number'
  | 'negative'
  | 'not_positive'
  | 'not_integer'
  | 'out_of_range'

export interface GasValidationError {
  field: GasInputField
  reason: GasErrorReason
}

export interface GasBillOutput {
  ok: boolean
  isEmpty?: boolean
  data?: GasBillSuccess
  errors: GasValidationError[]
}

export const TIER_1_LIMIT = 20
export const TIER_2_LIMIT = 40
export const MAX_VOLUME = 1_000_000
export const MAX_RATE = 1000
export const MAX_PEOPLE = 1000

export const DEFAULT_GAS_TIER_RATES: GasTierRates = {
  tier1: 2.6,
  tier2: 3.2,
  tier3: 4.5,
}

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export function round4(value: number): number {
  return Math.round((value + Number.EPSILON) * 10000) / 10000
}

const STRICT_NUMBER_RE = /^[+-]?(?:\d+\.?\d*|\.\d+)$/

export function parseNonNegativeGasInput(
  raw: string,
  max: number
):
  | { ok: true; value: number }
  | { ok: false; reason: GasErrorReason } {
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
  | { ok: false; reason: GasErrorReason } {
  const base = parseNonNegativeGasInput(raw, max)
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
 * Calculate 3-tier residential gas bill:
 * - Tier 1: 0–20 m³
 * - Tier 2: 21–40 m³ (20 m³ span)
 * - Tier 3: 41+ m³
 */
export function calculateTieredGasBill(
  usageM3: number,
  rates: GasTierRates
): TieredGasBillResult {
  const safeUsage = Math.max(0, usageM3)
  const tier1M3 = round4(Math.min(safeUsage, TIER_1_LIMIT))
  const tier2M3 = round4(
    Math.min(Math.max(safeUsage - TIER_1_LIMIT, 0), TIER_2_LIMIT - TIER_1_LIMIT)
  )
  const tier3M3 = round4(Math.max(safeUsage - TIER_2_LIMIT, 0))

  const t1CostRaw = tier1M3 * rates.tier1
  const t2CostRaw = tier2M3 * rates.tier2
  const t3CostRaw = tier3M3 * rates.tier3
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
    totalM3: round4(safeUsage),
    totalCost,
    rawTotalCost,
    averagePrice,
    currentTier,
    remainingInTier,
    tiers: [
      {
        tier: 1,
        m3: tier1M3,
        rate: rates.tier1,
        cost: t1Cost,
        m3Percent: makePercent(tier1M3, safeUsage),
        costPercent: makePercent(t1CostRaw, rawTotalCost),
      },
      {
        tier: 2,
        m3: tier2M3,
        rate: rates.tier2,
        cost: t2Cost,
        m3Percent: makePercent(tier2M3, safeUsage),
        costPercent: makePercent(t2CostRaw, rawTotalCost),
      },
      {
        tier: 3,
        m3: tier3M3,
        rate: rates.tier3,
        cost: t3Cost,
        m3Percent: makePercent(tier3M3, safeUsage),
        costPercent: makePercent(t3CostRaw, rawTotalCost),
      },
    ],
  }
}

function readField(
  raw: string,
  parser: (s: string) => { ok: true; value: number } | { ok: false; reason: GasErrorReason },
  field: GasInputField,
  errors: GasValidationError[]
): number | null {
  const res = parser(raw)
  if ('reason' in res) {
    errors.push({ field, reason: res.reason })
    return null
  }
  return res.value
}

export function calculateGasBill(input: GasBillRawInput): GasBillOutput {
  const errors: GasValidationError[] = []

  const t1 = readField(
    input.tier1Rate,
    s => parseNonNegativeGasInput(s, MAX_RATE),
    'tier1Rate',
    errors
  )
  const t2 = readField(
    input.tier2Rate,
    s => parseNonNegativeGasInput(s, MAX_RATE),
    'tier2Rate',
    errors
  )
  const t3 = readField(
    input.tier3Rate,
    s => parseNonNegativeGasInput(s, MAX_RATE),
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
  if (input.lastMonthM3.trim() !== '') {
    lastMonthParsed = readField(
      input.lastMonthM3,
      s => parseNonNegativeGasInput(s, MAX_VOLUME),
      'lastMonthM3',
      errors
    )
  }

  const usageEmpty = input.usageM3.trim() === ''
  const usageVal = readField(
    input.usageM3,
    s => parseNonNegativeGasInput(s, MAX_VOLUME),
    'usageM3',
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
      errors[0].field === 'usageM3' &&
      errors[0].reason === 'empty'
    return { ok: false, isEmpty: onlyEmptyUsage, errors }
  }

  const rates: GasTierRates = { tier1: t1, tier2: t2, tier3: t3 }
  const tiered = calculateTieredGasBill(usageVal, rates)

  let perCapita: PerCapitaGasResult | null = null
  if (peopleParsed !== null) {
    perCapita = {
      peopleCount: peopleParsed,
      m3PerPerson: round4(tiered.totalM3 / peopleParsed),
      costPerPerson: round2(tiered.rawTotalCost / peopleParsed),
    }
  }

  let lastMonth: LastMonthGasComparison | null = null
  if (lastMonthParsed !== null) {
    const lmTiered = calculateTieredGasBill(lastMonthParsed, rates)
    const m3Diff = round4(tiered.totalM3 - lastMonthParsed)
    const m3ChangePercent =
      lastMonthParsed > 0 ? round2((m3Diff / lastMonthParsed) * 100) : null
    const billDiff = round2(tiered.rawTotalCost - lmTiered.rawTotalCost)
    const billChangePercent =
      lmTiered.rawTotalCost > 0
        ? round2((billDiff / lmTiered.rawTotalCost) * 100)
        : null

    lastMonth = {
      lastMonthM3: round4(lastMonthParsed),
      lastMonthBill: lmTiered.totalCost,
      m3Diff,
      m3ChangePercent,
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
