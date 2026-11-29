import type { Language } from './i18n'

export type TravelTierId = 'budget' | 'comfort' | 'luxury'

export type TravelBudgetCategoryKey =
  | 'transport'
  | 'accommodation'
  | 'meals'
  | 'tickets'
  | 'shopping'

export type TravelBudgetErrorCode =
  | 'invalid_days'
  | 'non_positive_days'
  | 'days_out_of_range'
  | 'invalid_travelers'
  | 'non_positive_travelers'
  | 'travelers_out_of_range'
  | 'invalid_transport'
  | 'negative_transport'
  | 'invalid_accommodation'
  | 'negative_accommodation'
  | 'invalid_meals'
  | 'negative_meals'
  | 'invalid_tickets'
  | 'negative_tickets'
  | 'invalid_shopping'
  | 'negative_shopping'
  | 'invalid_budget_limit'
  | 'negative_budget_limit'
  | 'non_positive_budget_limit'
  | 'amount_out_of_range'

export interface TravelBudgetInput {
  /** Number of travel days (integer, 1..365) */
  days: number
  /** Number of travelers (integer, 1..500) */
  travelers: number
  /** Round-trip transportation total budget */
  transport: number
  /** Accommodation cost per night (multiplied by days) */
  accommodationPerNight: number
  /** Meals cost per person per day (multiplied by days * travelers) */
  mealsPerPersonPerDay: number
  /** Tickets & activities total budget */
  tickets: number
  /** Shopping & other expenses total budget */
  shopping: number
  /** Optional total budget ceiling; when total exceeds it, over-budget alert is triggered */
  budgetLimit?: number | null
}

export interface TravelBudgetRawInput {
  days: string
  travelers: string
  transport: string
  accommodationPerNight: string
  mealsPerPersonPerDay: string
  tickets: string
  shopping: string
  budgetLimit: string
}

export interface TravelTierPreset {
  id: TravelTierId
  transport: number
  accommodationPerNight: number
  mealsPerPersonPerDay: number
  tickets: number
  shopping: number
  label: Record<Language, string>
  desc: Record<Language, string>
}

export interface TravelBudgetBreakdownItem {
  key: TravelBudgetCategoryKey
  amount: number
  percent: number
}

export interface TravelBudgetSummary {
  days: number
  travelers: number
  transportTotal: number
  accommodationPerNight: number
  accommodationTotal: number
  mealsPerPersonPerDay: number
  mealsTotal: number
  ticketsTotal: number
  shoppingTotal: number
  totalBudget: number
  perPersonBudget: number
  perDayBudget: number
  perPersonPerDayBudget: number
  budgetLimit: number | null
  isOverBudget: boolean
  overBudgetAmount: number
  remainingBudget: number
  budgetUsagePercent: number | null
  breakdown: TravelBudgetBreakdownItem[]
}

export type TravelBudgetResult =
  | { ok: true; data: TravelBudgetSummary }
  | { ok: false; errors: TravelBudgetErrorCode[] }

export const MIN_TRAVEL_DAYS = 1
export const MAX_TRAVEL_DAYS = 365
export const MIN_TRAVELERS = 1
export const MAX_TRAVELERS = 500
export const MAX_BUDGET_AMOUNT = 100_000_000

export const DEFAULT_TRAVEL_DAYS = 5
export const DEFAULT_TRAVELERS = 2

export const TRAVEL_TIER_PRESETS: readonly TravelTierPreset[] = [
  {
    id: 'budget',
    transport: 800,
    accommodationPerNight: 220,
    mealsPerPersonPerDay: 80,
    tickets: 300,
    shopping: 300,
    label: {
      'zh-CN': '经济套餐',
      'en-US': 'Budget',
      'ja-JP': 'エコノミー',
    },
    desc: {
      'zh-CN': '高铁/特价票 · 青旅/快捷酒店 · 平价美食',
      'en-US': 'Economy transit · Hostels / budget stays · Casual dining',
      'ja-JP': 'LCC/電車 · ビジネスホテル · リーズナブルな食事',
    },
  },
  {
    id: 'comfort',
    transport: 2400,
    accommodationPerNight: 500,
    mealsPerPersonPerDay: 180,
    tickets: 800,
    shopping: 1000,
    label: {
      'zh-CN': '舒适套餐',
      'en-US': 'Comfort',
      'ja-JP': 'スタンダード',
    },
    desc: {
      'zh-CN': '标准航班/动车 · 品质酒店 · 特色正餐与景点',
      'en-US': 'Standard flights · Quality hotels · Local dining & attractions',
      'ja-JP': '通常航空券/新幹線 · 快適ホテル · ご当地グルメ＆観光',
    },
  },
  {
    id: 'luxury',
    transport: 6000,
    accommodationPerNight: 1500,
    mealsPerPersonPerDay: 450,
    tickets: 2000,
    shopping: 3500,
    label: {
      'zh-CN': '豪华套餐',
      'en-US': 'Luxury',
      'ja-JP': 'ラグジュアリー',
    },
    desc: {
      'zh-CN': '商务舱/直飞 · 五星度假酒店 · 精致餐饮与深度体验',
      'en-US': 'Business class · 5-star resorts · Fine dining & VIP tours',
      'ja-JP': 'ビジネスクラス · 高級リゾート · ファインダイニング＆特別体験',
    },
  },
]

function validateNonNegativeAmount(
  value: number,
  invalidCode: TravelBudgetErrorCode,
  negativeCode: TravelBudgetErrorCode,
  errors: TravelBudgetErrorCode[]
): void {
  if (!Number.isFinite(value)) {
    errors.push(invalidCode)
  } else if (value < 0) {
    errors.push(negativeCode)
  } else if (value > MAX_BUDGET_AMOUNT) {
    if (!errors.includes('amount_out_of_range')) {
      errors.push('amount_out_of_range')
    }
  }
}

/**
 * Validate travel budget numeric inputs.
 */
export function validateTravelBudgetInput(
  input: TravelBudgetInput
): TravelBudgetErrorCode[] {
  const errors: TravelBudgetErrorCode[] = []

  if (!Number.isFinite(input.days) || !Number.isInteger(input.days)) {
    errors.push('invalid_days')
  } else if (input.days <= 0) {
    errors.push('non_positive_days')
  } else if (input.days > MAX_TRAVEL_DAYS) {
    errors.push('days_out_of_range')
  }

  if (!Number.isFinite(input.travelers) || !Number.isInteger(input.travelers)) {
    errors.push('invalid_travelers')
  } else if (input.travelers <= 0) {
    errors.push('non_positive_travelers')
  } else if (input.travelers > MAX_TRAVELERS) {
    errors.push('travelers_out_of_range')
  }

  validateNonNegativeAmount(
    input.transport,
    'invalid_transport',
    'negative_transport',
    errors
  )
  validateNonNegativeAmount(
    input.accommodationPerNight,
    'invalid_accommodation',
    'negative_accommodation',
    errors
  )
  validateNonNegativeAmount(
    input.mealsPerPersonPerDay,
    'invalid_meals',
    'negative_meals',
    errors
  )
  validateNonNegativeAmount(
    input.tickets,
    'invalid_tickets',
    'negative_tickets',
    errors
  )
  validateNonNegativeAmount(
    input.shopping,
    'invalid_shopping',
    'negative_shopping',
    errors
  )

  if (input.budgetLimit !== undefined && input.budgetLimit !== null) {
    if (!Number.isFinite(input.budgetLimit)) {
      errors.push('invalid_budget_limit')
    } else if (input.budgetLimit < 0) {
      errors.push('negative_budget_limit')
    } else if (input.budgetLimit === 0) {
      errors.push('non_positive_budget_limit')
    } else if (input.budgetLimit > MAX_BUDGET_AMOUNT * 10) {
      if (!errors.includes('amount_out_of_range')) {
        errors.push('amount_out_of_range')
      }
    }
  }

  return errors
}

/**
 * Calculate travel budget breakdown, per-person / per-day averages, and budget limit status.
 */
export function calculateTravelBudget(
  input: TravelBudgetInput
): TravelBudgetResult {
  const errors = validateTravelBudgetInput(input)
  if (errors.length > 0) {
    return { ok: false, errors }
  }

  const days = input.days
  const travelers = input.travelers
  const transportTotal = input.transport
  const accommodationTotal = input.accommodationPerNight * days
  const mealsTotal = input.mealsPerPersonPerDay * days * travelers
  const ticketsTotal = input.tickets
  const shoppingTotal = input.shopping

  const totalBudget =
    transportTotal +
    accommodationTotal +
    mealsTotal +
    ticketsTotal +
    shoppingTotal

  const perPersonBudget = totalBudget / travelers
  const perDayBudget = totalBudget / days
  const perPersonPerDayBudget = totalBudget / (travelers * days)

  const items: Array<{ key: TravelBudgetCategoryKey; amount: number }> = [
    { key: 'transport', amount: transportTotal },
    { key: 'accommodation', amount: accommodationTotal },
    { key: 'meals', amount: mealsTotal },
    { key: 'tickets', amount: ticketsTotal },
    { key: 'shopping', amount: shoppingTotal },
  ]

  const breakdown: TravelBudgetBreakdownItem[] = items.map(item => ({
    key: item.key,
    amount: item.amount,
    percent: totalBudget > 0 ? (item.amount / totalBudget) * 100 : 0,
  }))

  const budgetLimit =
    input.budgetLimit !== undefined && input.budgetLimit !== null
      ? input.budgetLimit
      : null
  const isOverBudget = budgetLimit !== null && totalBudget > budgetLimit
  const overBudgetAmount = isOverBudget ? totalBudget - budgetLimit : 0
  const remainingBudget =
    budgetLimit !== null && !isOverBudget ? budgetLimit - totalBudget : 0
  const budgetUsagePercent =
    budgetLimit !== null && budgetLimit > 0
      ? (totalBudget / budgetLimit) * 100
      : null

  return {
    ok: true,
    data: {
      days,
      travelers,
      transportTotal,
      accommodationPerNight: input.accommodationPerNight,
      accommodationTotal,
      mealsPerPersonPerDay: input.mealsPerPersonPerDay,
      mealsTotal,
      ticketsTotal,
      shoppingTotal,
      totalBudget,
      perPersonBudget,
      perDayBudget,
      perPersonPerDayBudget,
      budgetLimit,
      isOverBudget,
      overBudgetAmount,
      remainingBudget,
      budgetUsagePercent,
      breakdown,
    },
  }
}

function parseOptionalExpense(raw: string): number {
  const trimmed = raw.trim()
  if (trimmed === '') return 0
  const num = Number(trimmed)
  return Number.isFinite(num) ? num : Number.NaN
}

function parseRequiredInt(raw: string): number {
  const trimmed = raw.trim()
  if (trimmed === '') return Number.NaN
  const num = Number(trimmed)
  return Number.isFinite(num) ? num : Number.NaN
}

/**
 * Parse raw string inputs from form controls and compute travel budget.
 * Empty expense strings default to 0, while empty days/travelers fail validation.
 */
export function parseAndCalculateTravelBudget(
  raw: TravelBudgetRawInput
): TravelBudgetResult {
  const budgetLimitTrimmed = raw.budgetLimit.trim()
  let budgetLimit: number | null = null
  if (budgetLimitTrimmed !== '') {
    const parsedLimit = Number(budgetLimitTrimmed)
    budgetLimit = Number.isFinite(parsedLimit) ? parsedLimit : Number.NaN
  }

  return calculateTravelBudget({
    days: parseRequiredInt(raw.days),
    travelers: parseRequiredInt(raw.travelers),
    transport: parseOptionalExpense(raw.transport),
    accommodationPerNight: parseOptionalExpense(raw.accommodationPerNight),
    mealsPerPersonPerDay: parseOptionalExpense(raw.mealsPerPersonPerDay),
    tickets: parseOptionalExpense(raw.tickets),
    shopping: parseOptionalExpense(raw.shopping),
    budgetLimit,
  })
}
