export type OccasionTypeId =
  | 'spring_festival'
  | 'wedding'
  | 'full_month'
  | 'graduation'
  | 'birthday'
  | 'other'

export const OCCASION_TYPE_ORDER: OccasionTypeId[] = [
  'spring_festival',
  'wedding',
  'full_month',
  'graduation',
  'birthday',
  'other',
]

export type BudgetTierId = 'frugal' | 'standard' | 'generous'

export const BUDGET_TIER_CONFIGS: { id: BudgetTierId; factor: number }[] = [
  { id: 'frugal', factor: 0.7 },
  { id: 'standard', factor: 1.0 },
  { id: 'generous', factor: 1.4 },
]

export const MIN_OCCASIONS = 0
export const MAX_OCCASIONS = 20
export const MAX_PACKET_COUNT = 1000
export const MAX_PACKET_AMOUNT = 1_000_000
export const MAX_INCOME_INPUT = 100_000_000

export const INCOME_CAUTION_THRESHOLD_PCT = 3
export const INCOME_HIGH_THRESHOLD_PCT = 5

export interface OccasionRawItem {
  id: string
  type: OccasionTypeId
  note: string
  sentCount: string
  sentUnitAmount: string
  receivedCount: string
  receivedUnitAmount: string
}

export interface FamilyRedPacketRawInput {
  occasions: OccasionRawItem[]
  annualNetIncome: string
}

export interface FamilyRedPacketPreset {
  id:
    | 'young_couple_balanced'
    | 'mid_career_peak'
    | 'newlywed_return_year'
    | 'minimal_frugal_family'
  input: FamilyRedPacketRawInput
}

function makeOccasion(
  id: string,
  type: OccasionTypeId,
  note: string,
  sentCount: number,
  sentUnitAmount: number,
  receivedCount: number,
  receivedUnitAmount: number
): OccasionRawItem {
  return {
    id,
    type,
    note,
    sentCount: String(sentCount),
    sentUnitAmount: String(sentUnitAmount),
    receivedCount: String(receivedCount),
    receivedUnitAmount: String(receivedUnitAmount),
  }
}

export const DEFAULT_NEW_OCCASION_TEMPLATES: Record<
  OccasionTypeId,
  { sentCount: number; sentUnitAmount: number; receivedCount: number; receivedUnitAmount: number }
> = {
  spring_festival: { sentCount: 4, sentUnitAmount: 500, receivedCount: 2, receivedUnitAmount: 400 },
  wedding: { sentCount: 1, sentUnitAmount: 800, receivedCount: 0, receivedUnitAmount: 0 },
  full_month: { sentCount: 1, sentUnitAmount: 500, receivedCount: 0, receivedUnitAmount: 0 },
  graduation: { sentCount: 1, sentUnitAmount: 600, receivedCount: 0, receivedUnitAmount: 0 },
  birthday: { sentCount: 2, sentUnitAmount: 500, receivedCount: 0, receivedUnitAmount: 0 },
  other: { sentCount: 1, sentUnitAmount: 400, receivedCount: 0, receivedUnitAmount: 0 },
}

export const FAMILY_RED_PACKET_PRESETS: FamilyRedPacketPreset[] = [
  {
    id: 'young_couple_balanced',
    input: {
      annualNetIncome: '260000',
      occasions: [
        makeOccasion('occ-1', 'spring_festival', '双方长辈与晚辈压岁钱', 8, 600, 4, 500),
        makeOccasion('occ-2', 'wedding', '同事与朋友婚礼（2场）', 2, 800, 0, 0),
        makeOccasion('occ-3', 'full_month', '朋友宝宝满月礼', 1, 500, 0, 0),
        makeOccasion('occ-4', 'birthday', '父母生日红包', 2, 1000, 0, 0),
      ],
    },
  },
  {
    id: 'mid_career_peak',
    input: {
      annualNetIncome: '300000',
      occasions: [
        makeOccasion('occ-1', 'spring_festival', '春节长辈及亲友晚辈', 12, 800, 6, 500),
        makeOccasion('occ-2', 'wedding', '亲友婚礼随礼（4场）', 4, 1200, 0, 0),
        makeOccasion('occ-3', 'full_month', '新生儿满月/百日宴（2场）', 2, 600, 0, 0),
        makeOccasion('occ-4', 'graduation', '亲戚子女升学宴', 2, 1000, 0, 0),
        makeOccasion('occ-5', 'birthday', '双方父母寿宴/生日', 4, 1000, 0, 0),
      ],
    },
  },
  {
    id: 'newlywed_return_year',
    input: {
      annualNetIncome: '240000',
      occasions: [
        makeOccasion('occ-1', 'spring_festival', '春节改口/拜年往来', 6, 500, 6, 800),
        makeOccasion('occ-2', 'wedding', '自家婚礼收礼 vs 少量回礼', 3, 600, 18, 800),
        makeOccasion('occ-3', 'birthday', '长辈生日慰问', 2, 600, 0, 0),
      ],
    },
  },
  {
    id: 'minimal_frugal_family',
    input: {
      annualNetIncome: '180000',
      occasions: [
        makeOccasion('occ-1', 'spring_festival', '直系亲属春节红包', 4, 400, 2, 300),
        makeOccasion('occ-2', 'wedding', '挚友婚礼随礼', 1, 600, 0, 0),
        makeOccasion('occ-3', 'birthday', '父母生日小红包', 2, 500, 0, 0),
      ],
    },
  },
]

export type RedPacketPlannerErrorCode =
  | 'too_many_occasions'
  | 'invalid_income'
  | 'invalid_sent_count'
  | 'invalid_sent_amount'
  | 'invalid_received_count'
  | 'invalid_received_amount'

export type IncomeAlertLevel =
  | 'surplus'
  | 'balanced'
  | 'healthy'
  | 'caution'
  | 'high'
  | 'no_income'

export interface OccasionBreakdown {
  id: string
  index: number
  type: OccasionTypeId
  note: string
  sentCount: number
  sentUnitAmount: number
  receivedCount: number
  receivedUnitAmount: number
  expense: number
  income: number
  netExpense: number
  expenseSharePct: number
}

export interface OccasionTypeSummary {
  type: OccasionTypeId
  occasionCount: number
  sentCount: number
  expense: number
  receivedCount: number
  income: number
  netExpense: number
  expenseSharePct: number
}

export interface BudgetTierComparisonRow {
  id: BudgetTierId
  factor: number
  totalExpense: number
  totalIncome: number
  netExpense: number
  monthlyAverageExpense: number
  netIncomeRatioPct: number | null
  alertLevel: IncomeAlertLevel
  diffFromCurrentNet: number
}

export interface FamilyRedPacketResult {
  annualNetIncome: number
  occasionCount: number
  isZeroOccasions: boolean
  totalSentCount: number
  totalReceivedCount: number
  totalExpense: number
  totalIncome: number
  netExpense: number
  monthlyAverageExpense: number
  monthlyAverageNetExpense: number
  netIncomeRatioPct: number | null
  expenseIncomeRatioPct: number | null
  incomeAlertLevel: IncomeAlertLevel
  cautionThresholdAmount: number
  highThresholdAmount: number
  occasionBreakdowns: OccasionBreakdown[]
  byType: OccasionTypeSummary[]
  tierComparisons: BudgetTierComparisonRow[]
}

export interface FamilyRedPacketParseResult {
  ok: boolean
  result?: FamilyRedPacketResult
  error?: RedPacketPlannerErrorCode
  errorRowIndex?: number
}

function roundMoney(v: number): number {
  return Math.round((v + Number.EPSILON) * 100) / 100
}

function roundPct(v: number): number {
  return Math.round((v + Number.EPSILON) * 100) / 100
}

function parseStrictNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const n = Number(trimmed)
  return Number.isFinite(n) ? n : null
}

function parseStrictIntInRange(raw: string, min: number, max: number): number | null {
  const n = parseStrictNumber(raw)
  if (n === null || !Number.isInteger(n) || n < min || n > max) {
    return null
  }
  return n
}

export function classifyRedPacketIncomeAlert(
  netExpense: number,
  annualNetIncome: number,
  netIncomeRatioPct: number | null
): IncomeAlertLevel {
  if (netExpense < 0) return 'surplus'
  if (netExpense === 0) return 'balanced'
  if (annualNetIncome <= 0 || netIncomeRatioPct === null) return 'no_income'
  if (netIncomeRatioPct > INCOME_HIGH_THRESHOLD_PCT) return 'high'
  if (netIncomeRatioPct > INCOME_CAUTION_THRESHOLD_PCT) return 'caution'
  return 'healthy'
}

export function parseAndCalculateFamilyRedPacketPlan(
  raw: FamilyRedPacketRawInput
): FamilyRedPacketParseResult {
  const annualNetIncome = parseStrictNumber(raw.annualNetIncome)
  if (
    annualNetIncome === null ||
    annualNetIncome < 0 ||
    annualNetIncome > MAX_INCOME_INPUT
  ) {
    return { ok: false, error: 'invalid_income' }
  }

  const occasions = raw.occasions ?? []
  if (occasions.length > MAX_OCCASIONS) {
    return { ok: false, error: 'too_many_occasions' }
  }

  const tempRows: Array<{
    id: string
    index: number
    type: OccasionTypeId
    note: string
    sentCount: number
    sentUnitAmount: number
    receivedCount: number
    receivedUnitAmount: number
    expense: number
    income: number
    netExpense: number
  }> = []

  let totalSentCount = 0
  let totalReceivedCount = 0
  let totalExpense = 0
  let totalIncome = 0

  for (let i = 0; i < occasions.length; i++) {
    const item = occasions[i]
    const sentCount = parseStrictIntInRange(item.sentCount, 0, MAX_PACKET_COUNT)
    if (sentCount === null) {
      return { ok: false, error: 'invalid_sent_count', errorRowIndex: i + 1 }
    }

    const sentUnitAmount = parseStrictNumber(item.sentUnitAmount)
    if (
      sentUnitAmount === null ||
      sentUnitAmount < 0 ||
      sentUnitAmount > MAX_PACKET_AMOUNT
    ) {
      return { ok: false, error: 'invalid_sent_amount', errorRowIndex: i + 1 }
    }

    const receivedCount = parseStrictIntInRange(item.receivedCount, 0, MAX_PACKET_COUNT)
    if (receivedCount === null) {
      return { ok: false, error: 'invalid_received_count', errorRowIndex: i + 1 }
    }

    const receivedUnitAmount = parseStrictNumber(item.receivedUnitAmount)
    if (
      receivedUnitAmount === null ||
      receivedUnitAmount < 0 ||
      receivedUnitAmount > MAX_PACKET_AMOUNT
    ) {
      return { ok: false, error: 'invalid_received_amount', errorRowIndex: i + 1 }
    }

    const expense = roundMoney(sentCount * sentUnitAmount)
    const income = roundMoney(receivedCount * receivedUnitAmount)
    const netExpense = roundMoney(expense - income)

    totalSentCount += sentCount
    totalReceivedCount += receivedCount
    totalExpense = roundMoney(totalExpense + expense)
    totalIncome = roundMoney(totalIncome + income)

    tempRows.push({
      id: item.id,
      index: i + 1,
      type: item.type,
      note: item.note.trim(),
      sentCount,
      sentUnitAmount: roundMoney(sentUnitAmount),
      receivedCount,
      receivedUnitAmount: roundMoney(receivedUnitAmount),
      expense,
      income,
      netExpense,
    })
  }

  const netExpense = roundMoney(totalExpense - totalIncome)
  const monthlyAverageExpense = roundMoney(totalExpense / 12)
  const monthlyAverageNetExpense = roundMoney(netExpense / 12)

  const netIncomeRatioPct =
    annualNetIncome > 0 ? roundPct((netExpense / annualNetIncome) * 100) : null
  const expenseIncomeRatioPct =
    annualNetIncome > 0 ? roundPct((totalExpense / annualNetIncome) * 100) : null

  const incomeAlertLevel = classifyRedPacketIncomeAlert(
    netExpense,
    annualNetIncome,
    netIncomeRatioPct
  )

  const occasionBreakdowns: OccasionBreakdown[] = tempRows.map(row => ({
    ...row,
    expenseSharePct:
      totalExpense > 0 ? roundPct((row.expense / totalExpense) * 100) : 0,
  }))

  const byTypeMap = new Map<OccasionTypeId, OccasionTypeSummary>()
  for (const type of OCCASION_TYPE_ORDER) {
    byTypeMap.set(type, {
      type,
      occasionCount: 0,
      sentCount: 0,
      expense: 0,
      receivedCount: 0,
      income: 0,
      netExpense: 0,
      expenseSharePct: 0,
    })
  }

  for (const row of occasionBreakdowns) {
    const bucket = byTypeMap.get(row.type)!
    bucket.occasionCount += 1
    bucket.sentCount += row.sentCount
    bucket.expense = roundMoney(bucket.expense + row.expense)
    bucket.receivedCount += row.receivedCount
    bucket.income = roundMoney(bucket.income + row.income)
    bucket.netExpense = roundMoney(bucket.expense - bucket.income)
  }

  const byType: OccasionTypeSummary[] = OCCASION_TYPE_ORDER.map(type => {
    const bucket = byTypeMap.get(type)!
    return {
      ...bucket,
      expenseSharePct:
        totalExpense > 0 ? roundPct((bucket.expense / totalExpense) * 100) : 0,
    }
  })

  const tierComparisons: BudgetTierComparisonRow[] = BUDGET_TIER_CONFIGS.map(cfg => {
    const tierExpense = roundMoney(totalExpense * cfg.factor)
    const tierIncome = totalIncome
    const tierNet = roundMoney(tierExpense - tierIncome)
    const tierMonthly = roundMoney(tierExpense / 12)
    const tierRatio =
      annualNetIncome > 0 ? roundPct((tierNet / annualNetIncome) * 100) : null
    const tierAlert = classifyRedPacketIncomeAlert(
      tierNet,
      annualNetIncome,
      tierRatio
    )
    return {
      id: cfg.id,
      factor: cfg.factor,
      totalExpense: tierExpense,
      totalIncome: tierIncome,
      netExpense: tierNet,
      monthlyAverageExpense: tierMonthly,
      netIncomeRatioPct: tierRatio,
      alertLevel: tierAlert,
      diffFromCurrentNet: roundMoney(tierNet - netExpense),
    }
  })

  return {
    ok: true,
    result: {
      annualNetIncome: roundMoney(annualNetIncome),
      occasionCount: occasionBreakdowns.length,
      isZeroOccasions: occasionBreakdowns.length === 0,
      totalSentCount,
      totalReceivedCount,
      totalExpense,
      totalIncome,
      netExpense,
      monthlyAverageExpense,
      monthlyAverageNetExpense,
      netIncomeRatioPct,
      expenseIncomeRatioPct,
      incomeAlertLevel,
      cautionThresholdAmount: roundMoney(
        annualNetIncome * (INCOME_CAUTION_THRESHOLD_PCT / 100)
      ),
      highThresholdAmount: roundMoney(
        annualNetIncome * (INCOME_HIGH_THRESHOLD_PCT / 100)
      ),
      occasionBreakdowns,
      byType,
      tierComparisons,
    },
  }
}
