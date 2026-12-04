export type SubscriptionCategory =
  | 'video'
  | 'music'
  | 'cloud'
  | 'software'
  | 'fitness'
  | 'magazine'
  | 'other'

export type BillingMode = 'monthly' | 'yearly'

export type RenewalCycle = 'monthly' | 'quarterly' | 'yearly'

export type IncomeShareRating = 'none' | 'healthy' | 'moderate' | 'high' | 'excessive'

export type SubscriptionErrorCode =
  | 'invalid_monthly_income'
  | 'negative_monthly_income'
  | 'monthly_income_too_large'
  | 'invalid_annual_discount'
  | 'annual_discount_out_of_range'
  | 'empty_name'
  | 'invalid_price'
  | 'negative_price'
  | 'price_too_large'
  | 'invalid_uses_per_week'
  | 'negative_uses_per_week'
  | 'uses_per_week_too_large'

export const SUBSCRIPTION_CATEGORIES: SubscriptionCategory[] = [
  'video',
  'music',
  'cloud',
  'software',
  'fitness',
  'magazine',
  'other',
]

export const WEEKS_PER_YEAR = 52
export const WEEKS_PER_MONTH = WEEKS_PER_YEAR / 12
export const IDLE_MONTHLY_USAGE_THRESHOLD = 1
export const DEFAULT_ANNUAL_DISCOUNT_PCT = 17
export const MAX_SUBSCRIPTION_PRICE = 1_000_000
export const MAX_MONTHLY_INCOME = 100_000_000
export const MAX_USES_PER_WEEK = 100

export interface SubscriptionRawItem {
  id: string
  name: string
  category: SubscriptionCategory
  billingMode: BillingMode
  price: string
  renewalCycle: RenewalCycle
  usesPerWeek: string
}

export interface SubscriptionParsedItem {
  id: string
  name: string
  category: SubscriptionCategory
  billingMode: BillingMode
  price: number
  renewalCycle: RenewalCycle
  usesPerWeek: number
}

export interface SubscriptionRawInput {
  monthlyIncome: string
  annualDiscountPct: string
  items: SubscriptionRawItem[]
}

export interface SubscriptionInput {
  monthlyIncome: number
  annualDiscountPct: number
  items: SubscriptionParsedItem[]
}

export interface SubscriptionTemplate {
  id: string
  names: {
    'zh-CN': string
    'en-US': string
    'ja-JP': string
  }
  category: SubscriptionCategory
  billingMode: BillingMode
  price: number
  renewalCycle: RenewalCycle
  usesPerWeek: number
}

export interface SubscriptionPreset {
  id: string
  monthlyIncome: number
  annualDiscountPct: number
  items: SubscriptionTemplate[]
}

export const QUICK_ADD_TEMPLATES: SubscriptionTemplate[] = [
  {
    id: 'video-vip',
    names: {
      'zh-CN': '视频会员 (爱奇艺/B站等)',
      'en-US': 'Video Streaming (Netflix / YouTube)',
      'ja-JP': '動画配信 (Netflix / Prime)',
    },
    category: 'video',
    billingMode: 'monthly',
    price: 25,
    renewalCycle: 'monthly',
    usesPerWeek: 3,
  },
  {
    id: 'music-vip',
    names: {
      'zh-CN': '音乐会员 (QQ/网易云)',
      'en-US': 'Music Streaming (Spotify / Apple)',
      'ja-JP': '音楽サブスク (Spotify / Apple)',
    },
    category: 'music',
    billingMode: 'monthly',
    price: 15,
    renewalCycle: 'monthly',
    usesPerWeek: 5,
  },
  {
    id: 'icloud-storage',
    names: {
      'zh-CN': '云盘扩容 (iCloud+ / 网盘)',
      'en-US': 'Cloud Storage (iCloud+ / Google One)',
      'ja-JP': 'クラウド容量 (iCloud+ / Google One)',
    },
    category: 'cloud',
    billingMode: 'monthly',
    price: 21,
    renewalCycle: 'monthly',
    usesPerWeek: 7,
  },
  {
    id: 'ai-software',
    names: {
      'zh-CN': 'AI / 效率软件会员',
      'en-US': 'AI / Productivity Software',
      'ja-JP': 'AI・仕事効率化ソフト',
    },
    category: 'software',
    billingMode: 'monthly',
    price: 140,
    renewalCycle: 'monthly',
    usesPerWeek: 4,
  },
  {
    id: 'office-suite',
    names: {
      'zh-CN': '办公套件年卡 (WPS / Office)',
      'en-US': 'Office Suite Annual (Microsoft 365)',
      'ja-JP': 'オフィススイート年額 (Microsoft 365)',
    },
    category: 'software',
    billingMode: 'yearly',
    price: 148,
    renewalCycle: 'yearly',
    usesPerWeek: 2,
  },
  {
    id: 'fitness-app',
    names: {
      'zh-CN': '健身会员 / Keep 订阅',
      'en-US': 'Fitness App / Gym Membership',
      'ja-JP': 'フィットネスアプリ / ジム会員',
    },
    category: 'fitness',
    billingMode: 'monthly',
    price: 19,
    renewalCycle: 'monthly',
    usesPerWeek: 0.2,
  },
  {
    id: 'magazine-news',
    names: {
      'zh-CN': '数字杂志 / 专栏年刊',
      'en-US': 'Digital Magazine / Newsletter',
      'ja-JP': '電子雑誌 / ニュースレター',
    },
    category: 'magazine',
    billingMode: 'yearly',
    price: 298,
    renewalCycle: 'yearly',
    usesPerWeek: 0.15,
  },
  {
    id: 'ecommerce-plus',
    names: {
      'zh-CN': '电商/外卖省钱卡',
      'en-US': 'Shopping / Delivery Pass',
      'ja-JP': '通販・デリバリー会員パス',
    },
    category: 'other',
    billingMode: 'yearly',
    price: 99,
    renewalCycle: 'yearly',
    usesPerWeek: 1.5,
  },
]

export const SUBSCRIPTION_PRESETS: SubscriptionPreset[] = [
  {
    id: 'typical_worker',
    monthlyIncome: 12000,
    annualDiscountPct: 17,
    items: [
      QUICK_ADD_TEMPLATES[0],
      QUICK_ADD_TEMPLATES[1],
      QUICK_ADD_TEMPLATES[2],
      QUICK_ADD_TEMPLATES[3],
      QUICK_ADD_TEMPLATES[5],
      QUICK_ADD_TEMPLATES[6],
    ],
  },
  {
    id: 'minimal_essentials',
    monthlyIncome: 10000,
    annualDiscountPct: 17,
    items: [
      {
        ...QUICK_ADD_TEMPLATES[1],
        billingMode: 'yearly',
        price: 148,
        renewalCycle: 'yearly',
      },
      QUICK_ADD_TEMPLATES[2],
      QUICK_ADD_TEMPLATES[4],
    ],
  },
  {
    id: 'heavy_creator',
    monthlyIncome: 20000,
    annualDiscountPct: 20,
    items: [
      QUICK_ADD_TEMPLATES[0],
      QUICK_ADD_TEMPLATES[1],
      {
        ...QUICK_ADD_TEMPLATES[2],
        price: 68,
      },
      QUICK_ADD_TEMPLATES[3],
      QUICK_ADD_TEMPLATES[4],
      {
        id: 'adobe-cc',
        names: {
          'zh-CN': '设计剪辑套件 (Adobe/Figma)',
          'en-US': 'Creative Suite (Adobe / Figma)',
          'ja-JP': 'クリエイティブツール (Adobe / Figma)',
        },
        category: 'software',
        billingMode: 'monthly',
        price: 168,
        renewalCycle: 'monthly',
        usesPerWeek: 5,
      },
      QUICK_ADD_TEMPLATES[6],
    ],
  },
]

export interface SubscriptionItemResult {
  id: string
  name: string
  category: SubscriptionCategory
  billingMode: BillingMode
  price: number
  renewalCycle: RenewalCycle
  usesPerWeek: number
  usesPerMonth: number
  usesPerYear: number
  monthlyCost: number
  annualCost: number
  perRenewalCost: number
  costPerUse: number | null
  isIdle: boolean
  isZeroCost: boolean
  shareOfAnnualPct: number
  potentialAnnualSwitchSavings: number
  priorityRank: number | null
}

export interface CategoryBreakdownItem {
  category: SubscriptionCategory
  count: number
  monthlyCost: number
  annualCost: number
  sharePct: number
  idleCount: number
}

export interface AnnualVsMonthlySummary {
  monthlyBilledCount: number
  yearlyBilledCount: number
  monthlyBilledAnnualTotal: number
  yearlyBilledAnnualTotal: number
  annualDiscountPct: number
  activeMonthlyBilledAnnualTotal: number
  estimatedAnnualBillingSavings: number
  idleYearlyBilledAnnualCost: number
}

export interface BudgetLinkageSummary {
  monthlyIncome: number
  wantsSuggested503020: number
  entertainmentSuggested503020: number
  shareOfWantsPct: number | null
  shareOfEntertainmentPct: number | null
  monthlySavingsIfIdleCut: number
  annualSavingsIfIdleCut: number
}

export interface SubscriptionCostResult {
  isEmpty: boolean
  itemCount: number
  activeCount: number
  idleCount: number
  monthlyIncome: number
  annualDiscountPct: number
  totalMonthlyCost: number
  totalAnnualCost: number
  idleMonthlyCost: number
  idleAnnualSavings: number
  optimizedMonthlyCost: number
  optimizedAnnualCost: number
  incomeSharePct: number | null
  incomeShareRating: IncomeShareRating
  items: SubscriptionItemResult[]
  idleCancelPriority: SubscriptionItemResult[]
  categoryBreakdown: CategoryBreakdownItem[]
  annualVsMonthly: AnnualVsMonthlySummary
  budgetLinkage: BudgetLinkageSummary
}

export interface SubscriptionCostCalculationOutput {
  ok: true
  result: SubscriptionCostResult
}

export interface SubscriptionCostValidationFailure {
  ok: false
  error: SubscriptionErrorCode
  errorField?: 'monthlyIncome' | 'annualDiscountPct' | 'name' | 'price' | 'usesPerWeek'
  errorItemId?: string
}

export type SubscriptionCostResponse =
  | SubscriptionCostCalculationOutput
  | SubscriptionCostValidationFailure

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

function parseFiniteNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (trimmed === '') return null
  const parsed = Number(trimmed)
  if (!Number.isFinite(parsed)) return NaN
  return parsed
}

export function getIncomeShareRating(
  totalMonthlyCost: number,
  monthlyIncome: number
): IncomeShareRating {
  if (monthlyIncome <= 0) return 'none'
  const pct = (totalMonthlyCost / monthlyIncome) * 100
  if (pct < 3) return 'healthy'
  if (pct < 5) return 'moderate'
  if (pct < 8) return 'high'
  return 'excessive'
}

export function getRenewalsPerYear(cycle: RenewalCycle): number {
  switch (cycle) {
    case 'monthly':
      return 12
    case 'quarterly':
      return 4
    case 'yearly':
      return 1
  }
}

export function validateAndCalculateSubscriptionCost(
  input: SubscriptionInput
): SubscriptionCostResponse {
  if (!Number.isFinite(input.monthlyIncome)) {
    return { ok: false, error: 'invalid_monthly_income', errorField: 'monthlyIncome' }
  }
  if (input.monthlyIncome < 0) {
    return { ok: false, error: 'negative_monthly_income', errorField: 'monthlyIncome' }
  }
  if (input.monthlyIncome > MAX_MONTHLY_INCOME) {
    return { ok: false, error: 'monthly_income_too_large', errorField: 'monthlyIncome' }
  }

  if (!Number.isFinite(input.annualDiscountPct)) {
    return { ok: false, error: 'invalid_annual_discount', errorField: 'annualDiscountPct' }
  }
  if (input.annualDiscountPct < 0 || input.annualDiscountPct > 60) {
    return { ok: false, error: 'annual_discount_out_of_range', errorField: 'annualDiscountPct' }
  }

  for (const item of input.items) {
    if (!item.name.trim()) {
      return {
        ok: false,
        error: 'empty_name',
        errorField: 'name',
        errorItemId: item.id,
      }
    }
    if (!Number.isFinite(item.price)) {
      return {
        ok: false,
        error: 'invalid_price',
        errorField: 'price',
        errorItemId: item.id,
      }
    }
    if (item.price < 0) {
      return {
        ok: false,
        error: 'negative_price',
        errorField: 'price',
        errorItemId: item.id,
      }
    }
    if (item.price > MAX_SUBSCRIPTION_PRICE) {
      return {
        ok: false,
        error: 'price_too_large',
        errorField: 'price',
        errorItemId: item.id,
      }
    }
    if (!Number.isFinite(item.usesPerWeek)) {
      return {
        ok: false,
        error: 'invalid_uses_per_week',
        errorField: 'usesPerWeek',
        errorItemId: item.id,
      }
    }
    if (item.usesPerWeek < 0) {
      return {
        ok: false,
        error: 'negative_uses_per_week',
        errorField: 'usesPerWeek',
        errorItemId: item.id,
      }
    }
    if (item.usesPerWeek > MAX_USES_PER_WEEK) {
      return {
        ok: false,
        error: 'uses_per_week_too_large',
        errorField: 'usesPerWeek',
        errorItemId: item.id,
      }
    }
  }

  const rawItemCalculations = input.items.map(item => {
    const annualCostRaw = item.billingMode === 'monthly' ? item.price * 12 : item.price
    const monthlyCostRaw = item.billingMode === 'monthly' ? item.price : item.price / 12
    const renewalsPerYear = getRenewalsPerYear(item.renewalCycle)
    const perRenewalCostRaw = annualCostRaw / renewalsPerYear
    const usesPerMonthRaw = item.usesPerWeek * WEEKS_PER_MONTH
    const usesPerYearRaw = item.usesPerWeek * WEEKS_PER_YEAR
    const isIdle = usesPerMonthRaw < IDLE_MONTHLY_USAGE_THRESHOLD
    const costPerUse = usesPerYearRaw > 0 ? round2(annualCostRaw / usesPerYearRaw) : null
    const potentialAnnualSwitchSavings =
      item.billingMode === 'monthly' && !isIdle && annualCostRaw > 0
        ? round2(annualCostRaw * (input.annualDiscountPct / 100))
        : 0

    return {
      id: item.id,
      name: item.name.trim(),
      category: item.category,
      billingMode: item.billingMode,
      price: round2(item.price),
      renewalCycle: item.renewalCycle,
      usesPerWeek: round2(item.usesPerWeek),
      usesPerMonth: round2(usesPerMonthRaw),
      usesPerYear: round2(usesPerYearRaw),
      monthlyCostRaw,
      annualCostRaw,
      monthlyCost: round2(monthlyCostRaw),
      annualCost: round2(annualCostRaw),
      perRenewalCost: round2(perRenewalCostRaw),
      costPerUse,
      isIdle,
      isZeroCost: annualCostRaw === 0,
      potentialAnnualSwitchSavings,
    }
  })

  const totalAnnualCostRaw = rawItemCalculations.reduce((sum, item) => sum + item.annualCostRaw, 0)
  const totalMonthlyCostRaw = rawItemCalculations.reduce((sum, item) => sum + item.monthlyCostRaw, 0)
  const idleAnnualSavingsRaw = rawItemCalculations
    .filter(item => item.isIdle)
    .reduce((sum, item) => sum + item.annualCostRaw, 0)
  const idleMonthlyCostRaw = rawItemCalculations
    .filter(item => item.isIdle)
    .reduce((sum, item) => sum + item.monthlyCostRaw, 0)

  const totalAnnualCost = round2(totalAnnualCostRaw)
  const totalMonthlyCost = round2(totalMonthlyCostRaw)
  const idleAnnualSavings = round2(idleAnnualSavingsRaw)
  const idleMonthlyCost = round2(idleMonthlyCostRaw)
  const optimizedAnnualCost = round2(Math.max(0, totalAnnualCostRaw - idleAnnualSavingsRaw))
  const optimizedMonthlyCost = round2(Math.max(0, totalMonthlyCostRaw - idleMonthlyCostRaw))

  const idleSortedIds = rawItemCalculations
    .filter(item => item.isIdle)
    .sort((a, b) => {
      if (b.annualCostRaw !== a.annualCostRaw) return b.annualCostRaw - a.annualCostRaw
      return a.usesPerMonth - b.usesPerMonth
    })
    .map(item => item.id)

  const rankMap = new Map<string, number>()
  idleSortedIds.forEach((id, idx) => {
    rankMap.set(id, idx + 1)
  })

  const items: SubscriptionItemResult[] = rawItemCalculations.map(item => ({
    id: item.id,
    name: item.name,
    category: item.category,
    billingMode: item.billingMode,
    price: item.price,
    renewalCycle: item.renewalCycle,
    usesPerWeek: item.usesPerWeek,
    usesPerMonth: item.usesPerMonth,
    usesPerYear: item.usesPerYear,
    monthlyCost: item.monthlyCost,
    annualCost: item.annualCost,
    perRenewalCost: item.perRenewalCost,
    costPerUse: item.costPerUse,
    isIdle: item.isIdle,
    isZeroCost: item.isZeroCost,
    shareOfAnnualPct:
      totalAnnualCostRaw > 0 ? round2((item.annualCostRaw / totalAnnualCostRaw) * 100) : 0,
    potentialAnnualSwitchSavings: item.potentialAnnualSwitchSavings,
    priorityRank: rankMap.get(item.id) ?? null,
  }))

  const idleCancelPriority = items
    .filter(item => item.isIdle)
    .sort((a, b) => (a.priorityRank ?? 9999) - (b.priorityRank ?? 9999))

  const categoryBreakdown: CategoryBreakdownItem[] = SUBSCRIPTION_CATEGORIES.map(category => {
    const matched = rawItemCalculations.filter(item => item.category === category)
    const annualRaw = matched.reduce((sum, item) => sum + item.annualCostRaw, 0)
    const monthlyRaw = matched.reduce((sum, item) => sum + item.monthlyCostRaw, 0)
    return {
      category,
      count: matched.length,
      monthlyCost: round2(monthlyRaw),
      annualCost: round2(annualRaw),
      sharePct: totalAnnualCostRaw > 0 ? round2((annualRaw / totalAnnualCostRaw) * 100) : 0,
      idleCount: matched.filter(item => item.isIdle).length,
    }
  })
    .filter(entry => entry.count > 0)
    .sort((a, b) => {
      if (b.annualCost !== a.annualCost) return b.annualCost - a.annualCost
      return b.count - a.count
    })

  const monthlyBilledItems = rawItemCalculations.filter(item => item.billingMode === 'monthly')
  const yearlyBilledItems = rawItemCalculations.filter(item => item.billingMode === 'yearly')
  const activeMonthlyBilledAnnualTotalRaw = monthlyBilledItems
    .filter(item => !item.isIdle)
    .reduce((sum, item) => sum + item.annualCostRaw, 0)
  const estimatedAnnualBillingSavings = round2(
    activeMonthlyBilledAnnualTotalRaw * (input.annualDiscountPct / 100)
  )

  const annualVsMonthly: AnnualVsMonthlySummary = {
    monthlyBilledCount: monthlyBilledItems.length,
    yearlyBilledCount: yearlyBilledItems.length,
    monthlyBilledAnnualTotal: round2(
      monthlyBilledItems.reduce((sum, item) => sum + item.annualCostRaw, 0)
    ),
    yearlyBilledAnnualTotal: round2(
      yearlyBilledItems.reduce((sum, item) => sum + item.annualCostRaw, 0)
    ),
    annualDiscountPct: round2(input.annualDiscountPct),
    activeMonthlyBilledAnnualTotal: round2(activeMonthlyBilledAnnualTotalRaw),
    estimatedAnnualBillingSavings,
    idleYearlyBilledAnnualCost: round2(
      yearlyBilledItems
        .filter(item => item.isIdle)
        .reduce((sum, item) => sum + item.annualCostRaw, 0)
    ),
  }

  const monthlyIncome = round2(input.monthlyIncome)
  const incomeSharePct =
    monthlyIncome > 0 ? round2((totalMonthlyCostRaw / monthlyIncome) * 100) : null
  const incomeShareRating = getIncomeShareRating(totalMonthlyCostRaw, monthlyIncome)

  const wantsSuggested503020 = round2(monthlyIncome * 0.3)
  const entertainmentSuggested503020 = round2(monthlyIncome * 0.3 * 0.3)
  const budgetLinkage: BudgetLinkageSummary = {
    monthlyIncome,
    wantsSuggested503020,
    entertainmentSuggested503020,
    shareOfWantsPct:
      wantsSuggested503020 > 0
        ? round2((totalMonthlyCostRaw / wantsSuggested503020) * 100)
        : null,
    shareOfEntertainmentPct:
      entertainmentSuggested503020 > 0
        ? round2((totalMonthlyCostRaw / entertainmentSuggested503020) * 100)
        : null,
    monthlySavingsIfIdleCut: idleMonthlyCost,
    annualSavingsIfIdleCut: idleAnnualSavings,
  }

  return {
    ok: true,
    result: {
      isEmpty: items.length === 0,
      itemCount: items.length,
      activeCount: items.filter(item => !item.isIdle).length,
      idleCount: items.filter(item => item.isIdle).length,
      monthlyIncome,
      annualDiscountPct: round2(input.annualDiscountPct),
      totalMonthlyCost,
      totalAnnualCost,
      idleMonthlyCost,
      idleAnnualSavings,
      optimizedMonthlyCost,
      optimizedAnnualCost,
      incomeSharePct,
      incomeShareRating,
      items,
      idleCancelPriority,
      categoryBreakdown,
      annualVsMonthly,
      budgetLinkage,
    },
  }
}

export function parseAndCalculateSubscriptionCost(
  raw: SubscriptionRawInput
): SubscriptionCostResponse {
  const parsedIncome = parseFiniteNumber(raw.monthlyIncome)
  const monthlyIncome = parsedIncome === null ? 0 : parsedIncome
  if (Number.isNaN(monthlyIncome)) {
    return { ok: false, error: 'invalid_monthly_income', errorField: 'monthlyIncome' }
  }

  const parsedDiscount = parseFiniteNumber(raw.annualDiscountPct)
  const annualDiscountPct = parsedDiscount === null ? DEFAULT_ANNUAL_DISCOUNT_PCT : parsedDiscount
  if (Number.isNaN(annualDiscountPct)) {
    return { ok: false, error: 'invalid_annual_discount', errorField: 'annualDiscountPct' }
  }

  const parsedItems: SubscriptionParsedItem[] = []
  for (const item of raw.items) {
    if (!item.name.trim()) {
      return {
        ok: false,
        error: 'empty_name',
        errorField: 'name',
        errorItemId: item.id,
      }
    }
    const price = parseFiniteNumber(item.price)
    if (price === null || Number.isNaN(price)) {
      return {
        ok: false,
        error: 'invalid_price',
        errorField: 'price',
        errorItemId: item.id,
      }
    }
    const usesPerWeek = parseFiniteNumber(item.usesPerWeek)
    if (usesPerWeek === null || Number.isNaN(usesPerWeek)) {
      return {
        ok: false,
        error: 'invalid_uses_per_week',
        errorField: 'usesPerWeek',
        errorItemId: item.id,
      }
    }

    parsedItems.push({
      id: item.id,
      name: item.name,
      category: item.category,
      billingMode: item.billingMode,
      price,
      renewalCycle: item.renewalCycle,
      usesPerWeek,
    })
  }

  return validateAndCalculateSubscriptionCost({
    monthlyIncome,
    annualDiscountPct,
    items: parsedItems,
  })
}
