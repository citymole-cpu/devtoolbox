export type GuestInputMode = 'tables' | 'guests'

export type WeddingTier = 'simple' | 'mid' | 'upscale' | 'luxury'

export type CityTier = 'tier1' | 'new_tier1' | 'tier2' | 'tier3_below'

export type WeddingStyle = 'indoor' | 'lawn' | 'hotel' | 'destination'

export type WeddingCategoryKey =
  | 'banquet'
  | 'decor'
  | 'photo'
  | 'attire'
  | 'car'
  | 'favors'
  | 'honeymoon'

export type WeddingErrorCode =
  | 'empty_guest_count'
  | 'invalid_guest_count'
  | 'negative_guest_count'
  | 'guest_count_too_large'
  | 'invalid_gift_per_guest'
  | 'negative_gift_per_guest'
  | 'gift_per_guest_too_large'
  | 'invalid_target_budget'
  | 'negative_target_budget'
  | 'target_budget_too_large'
  | 'invalid_category_amount'
  | 'negative_category_amount'
  | 'category_amount_too_large'

export const GUESTS_PER_TABLE = 10
export const MAX_TABLES = 500
export const MAX_GUESTS = 5000
export const MAX_GIFT_PER_GUEST = 100_000
export const MAX_BUDGET_AMOUNT = 100_000_000
export const CONTINGENCY_RATE = 0.1

export interface WeddingTierConfig {
  key: WeddingTier
  /** Baseline banquet price per table (CNY) in a Tier-2 indoor hall */
  banquetPerTable: number
  /** Baseline non-banquet category amounts (CNY) in a Tier-2 indoor hall */
  baseDecor: number
  basePhoto: number
  baseAttire: number
  baseCar: number
  favorPerGuest: number
  baseHoneymoon: number
}

export const WEDDING_TIERS: WeddingTierConfig[] = [
  {
    key: 'simple',
    banquetPerTable: 2200,
    baseDecor: 8000,
    basePhoto: 6000,
    baseAttire: 4000,
    baseCar: 2000,
    favorPerGuest: 35,
    baseHoneymoon: 10000,
  },
  {
    key: 'mid',
    banquetPerTable: 3800,
    baseDecor: 18000,
    basePhoto: 12000,
    baseAttire: 9000,
    baseCar: 4500,
    favorPerGuest: 65,
    baseHoneymoon: 22000,
  },
  {
    key: 'upscale',
    banquetPerTable: 6000,
    baseDecor: 36000,
    basePhoto: 22000,
    baseAttire: 18000,
    baseCar: 9000,
    favorPerGuest: 110,
    baseHoneymoon: 40000,
  },
  {
    key: 'luxury',
    banquetPerTable: 9800,
    baseDecor: 75000,
    basePhoto: 42000,
    baseAttire: 36000,
    baseCar: 20000,
    favorPerGuest: 180,
    baseHoneymoon: 80000,
  },
]

export interface CityTierConfig {
  key: CityTier
  coefficient: number
}

export const CITY_TIERS: CityTierConfig[] = [
  { key: 'tier1', coefficient: 1.35 },
  { key: 'new_tier1', coefficient: 1.15 },
  { key: 'tier2', coefficient: 1.0 },
  { key: 'tier3_below', coefficient: 0.8 },
]

export interface WeddingStyleConfig {
  key: WeddingStyle
  categoryFactors: Record<WeddingCategoryKey, number>
}

export const WEDDING_STYLES: WeddingStyleConfig[] = [
  {
    key: 'indoor',
    categoryFactors: {
      banquet: 1.0,
      decor: 1.0,
      photo: 1.0,
      attire: 1.0,
      car: 1.0,
      favors: 1.0,
      honeymoon: 1.0,
    },
  },
  {
    key: 'lawn',
    categoryFactors: {
      banquet: 1.05,
      decor: 1.25,
      photo: 1.1,
      attire: 1.0,
      car: 0.9,
      favors: 1.0,
      honeymoon: 1.0,
    },
  },
  {
    key: 'hotel',
    categoryFactors: {
      banquet: 1.2,
      decor: 1.15,
      photo: 1.05,
      attire: 1.05,
      car: 1.1,
      favors: 1.05,
      honeymoon: 1.0,
    },
  },
  {
    key: 'destination',
    categoryFactors: {
      banquet: 1.1,
      decor: 1.1,
      photo: 1.25,
      attire: 1.05,
      car: 0.6,
      favors: 1.1,
      honeymoon: 1.35,
    },
  },
]

export interface WeddingCategoryMeta {
  key: WeddingCategoryKey
  overrunProne: boolean
}

export const WEDDING_CATEGORIES: WeddingCategoryMeta[] = [
  { key: 'banquet', overrunProne: true },
  { key: 'decor', overrunProne: true },
  { key: 'photo', overrunProne: false },
  { key: 'attire', overrunProne: true },
  { key: 'car', overrunProne: false },
  { key: 'favors', overrunProne: false },
  { key: 'honeymoon', overrunProne: true },
]

export type CustomCategoryAmounts = Partial<Record<WeddingCategoryKey, number | null>>

export interface WeddingBudgetInput {
  guestMode: GuestInputMode
  guestCountValue: number
  tier: WeddingTier
  cityTier: CityTier
  style: WeddingStyle
  giftPerGuest?: number | null
  targetBudget?: number | null
  customCategories?: CustomCategoryAmounts
}

export interface WeddingBudgetRawInput {
  guestMode: GuestInputMode
  guestCountValue: string
  tier: WeddingTier
  cityTier: CityTier
  style: WeddingStyle
  giftPerGuest: string
  targetBudget: string
  customCategories: Record<WeddingCategoryKey, string>
}

export interface WeddingPreset {
  id: string
  guestMode: GuestInputMode
  guestCountValue: string
  tier: WeddingTier
  cityTier: CityTier
  style: WeddingStyle
  giftPerGuest: string
  targetBudget: string
}

export const WEDDING_PRESETS: WeddingPreset[] = [
  {
    id: 'mid_20_tier2_indoor',
    guestMode: 'tables',
    guestCountValue: '20',
    tier: 'mid',
    cityTier: 'tier2',
    style: 'indoor',
    giftPerGuest: '500',
    targetBudget: '160000',
  },
  {
    id: 'simple_10_tier3_indoor',
    guestMode: 'tables',
    guestCountValue: '10',
    tier: 'simple',
    cityTier: 'tier3_below',
    style: 'indoor',
    giftPerGuest: '300',
    targetBudget: '50000',
  },
  {
    id: 'upscale_25_new1_lawn',
    guestMode: 'tables',
    guestCountValue: '25',
    tier: 'upscale',
    cityTier: 'new_tier1',
    style: 'lawn',
    giftPerGuest: '600',
    targetBudget: '320000',
  },
  {
    id: 'luxury_50_tier1_hotel',
    guestMode: 'tables',
    guestCountValue: '50',
    tier: 'luxury',
    cityTier: 'tier1',
    style: 'hotel',
    giftPerGuest: '1000',
    targetBudget: '1200000',
  },
]

export interface WeddingCategoryBreakdown {
  key: WeddingCategoryKey
  presetAmount: number
  actualAmount: number
  isCustom: boolean
  diffFromPreset: number
  sharePct: number
  perGuest: number
  overrunProne: boolean
  isOverPreset: boolean
}

export interface WeddingTierComparisonItem {
  tier: WeddingTier
  tableUnitPrice: number
  presetTotal: number
  effectiveTotal: number
  costPerGuest: number
  netSpend: number
  isActive: boolean
}

export interface WeddingBudgetResult {
  guestMode: GuestInputMode
  effectiveTables: number
  effectiveGuests: number
  isZeroGuests: boolean
  tier: WeddingTier
  cityTier: CityTier
  cityCoefficient: number
  style: WeddingStyle
  baseTablePrice: number
  effectiveTableUnitPrice: number
  presetTotal: number
  totalBudget: number
  costPerGuest: number
  costPerTable: number
  targetBudget: number | null
  overrunVsTarget: number | null
  overrunVsTargetPct: number | null
  isOverTarget: boolean
  overrunVsPreset: number
  overrunVsPresetPct: number
  isOverPreset: boolean
  isOverBudget: boolean
  giftPerGuest: number
  estimatedGiftIncome: number
  netSpend: number
  giftCoveragePct: number
  canGiftsCoverBudget: boolean
  customOverrideCount: number
  categories: WeddingCategoryBreakdown[]
  overPresetCategories: WeddingCategoryBreakdown[]
  highShareCategories: WeddingCategoryBreakdown[]
  tierComparison: WeddingTierComparisonItem[]
  contingencyRate: number
  contingencyReserve: number
  totalWithContingency: number
  netSpendWithContingency: number
}

export interface WeddingBudgetSuccess {
  ok: true
  result: WeddingBudgetResult
}

export interface WeddingBudgetFailure {
  ok: false
  error: WeddingErrorCode
  errorField?: 'guestCountValue' | 'giftPerGuest' | 'targetBudget' | WeddingCategoryKey
}

export type WeddingBudgetResponse = WeddingBudgetSuccess | WeddingBudgetFailure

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

export function getTierConfig(tier: WeddingTier): WeddingTierConfig {
  return WEDDING_TIERS.find(t => t.key === tier) ?? WEDDING_TIERS[1]
}

export function getCityConfig(cityTier: CityTier): CityTierConfig {
  return CITY_TIERS.find(c => c.key === cityTier) ?? CITY_TIERS[2]
}

export function getStyleConfig(style: WeddingStyle): WeddingStyleConfig {
  return WEDDING_STYLES.find(s => s.key === style) ?? WEDDING_STYLES[0]
}

export function resolveGuestMetrics(
  guestMode: GuestInputMode,
  guestCountValue: number
): { effectiveTables: number; effectiveGuests: number } {
  if (guestCountValue <= 0) {
    return { effectiveTables: 0, effectiveGuests: 0 }
  }
  if (guestMode === 'tables') {
    const tables = round2(guestCountValue)
    return {
      effectiveTables: tables,
      effectiveGuests: Math.round(tables * GUESTS_PER_TABLE),
    }
  }
  const guests = Math.round(guestCountValue)
  return {
    effectiveTables: guests === 0 ? 0 : Math.ceil(guests / GUESTS_PER_TABLE),
    effectiveGuests: guests,
  }
}

export function getEffectiveTableUnitPrice(
  tier: WeddingTier,
  cityTier: CityTier,
  style: WeddingStyle
): number {
  const tierCfg = getTierConfig(tier)
  const cityCfg = getCityConfig(cityTier)
  const styleCfg = getStyleConfig(style)
  return round2(tierCfg.banquetPerTable * cityCfg.coefficient * styleCfg.categoryFactors.banquet)
}

export function getPresetCategoryAmounts(
  effectiveTables: number,
  effectiveGuests: number,
  tier: WeddingTier,
  cityTier: CityTier,
  style: WeddingStyle
): Record<WeddingCategoryKey, number> {
  const tierCfg = getTierConfig(tier)
  const cityCfg = getCityConfig(cityTier)
  const styleCfg = getStyleConfig(style)
  const coeff = cityCfg.coefficient
  const factors = styleCfg.categoryFactors

  // Decor scales modestly with banquet hall size when guests > 0 (1.0 at 20 tables)
  const decorScale =
    effectiveTables > 0
      ? Math.max(0.75, Math.min(1.6, 0.8 + effectiveTables * 0.01))
      : 1.0

  return {
    banquet:
      effectiveTables > 0
        ? round2(effectiveTables * tierCfg.banquetPerTable * coeff * factors.banquet)
        : 0,
    decor: round2(tierCfg.baseDecor * decorScale * coeff * factors.decor),
    photo: round2(tierCfg.basePhoto * coeff * factors.photo),
    attire: round2(tierCfg.baseAttire * coeff * factors.attire),
    car: round2(tierCfg.baseCar * coeff * factors.car),
    favors:
      effectiveGuests > 0
        ? round2(effectiveGuests * tierCfg.favorPerGuest * coeff * factors.favors)
        : 0,
    honeymoon: round2(tierCfg.baseHoneymoon * coeff * factors.honeymoon),
  }
}

export function calculateWeddingBudget(input: WeddingBudgetInput): WeddingBudgetResponse {
  const {
    guestMode,
    guestCountValue,
    tier,
    cityTier,
    style,
    giftPerGuest = 0,
    targetBudget = null,
    customCategories = {},
  } = input

  if (!Number.isFinite(guestCountValue)) {
    return { ok: false, error: 'invalid_guest_count', errorField: 'guestCountValue' }
  }
  if (guestCountValue < 0) {
    return { ok: false, error: 'negative_guest_count', errorField: 'guestCountValue' }
  }
  const maxAllowed = guestMode === 'tables' ? MAX_TABLES : MAX_GUESTS
  if (guestCountValue > maxAllowed) {
    return { ok: false, error: 'guest_count_too_large', errorField: 'guestCountValue' }
  }

  const normalizedGiftPerGuest = giftPerGuest ?? 0
  if (!Number.isFinite(normalizedGiftPerGuest)) {
    return { ok: false, error: 'invalid_gift_per_guest', errorField: 'giftPerGuest' }
  }
  if (normalizedGiftPerGuest < 0) {
    return { ok: false, error: 'negative_gift_per_guest', errorField: 'giftPerGuest' }
  }
  if (normalizedGiftPerGuest > MAX_GIFT_PER_GUEST) {
    return { ok: false, error: 'gift_per_guest_too_large', errorField: 'giftPerGuest' }
  }

  if (targetBudget !== null) {
    if (!Number.isFinite(targetBudget)) {
      return { ok: false, error: 'invalid_target_budget', errorField: 'targetBudget' }
    }
    if (targetBudget < 0) {
      return { ok: false, error: 'negative_target_budget', errorField: 'targetBudget' }
    }
    if (targetBudget > MAX_BUDGET_AMOUNT) {
      return { ok: false, error: 'target_budget_too_large', errorField: 'targetBudget' }
    }
  }

  for (const cat of WEDDING_CATEGORIES) {
    const overrideVal = customCategories[cat.key]
    if (overrideVal !== undefined && overrideVal !== null) {
      if (!Number.isFinite(overrideVal)) {
        return { ok: false, error: 'invalid_category_amount', errorField: cat.key }
      }
      if (overrideVal < 0) {
        return { ok: false, error: 'negative_category_amount', errorField: cat.key }
      }
      if (overrideVal > MAX_BUDGET_AMOUNT) {
        return { ok: false, error: 'category_amount_too_large', errorField: cat.key }
      }
    }
  }

  const tierCfg = getTierConfig(tier)
  const cityCfg = getCityConfig(cityTier)
  const { effectiveTables, effectiveGuests } = resolveGuestMetrics(guestMode, guestCountValue)
  const isZeroGuests = effectiveGuests === 0

  const activePresets = getPresetCategoryAmounts(
    effectiveTables,
    effectiveGuests,
    tier,
    cityTier,
    style
  )

  const presetTotal = round2(
    WEDDING_CATEGORIES.reduce((sum, c) => sum + activePresets[c.key], 0)
  )

  let totalBudget = 0
  let customOverrideCount = 0

  const rawItems = WEDDING_CATEGORIES.map(cat => {
    const overrideVal = customCategories[cat.key]
    const isCustom = overrideVal !== undefined && overrideVal !== null
    if (isCustom) customOverrideCount += 1

    const presetAmount = activePresets[cat.key]
    const actualAmount = isCustom ? round2(overrideVal as number) : presetAmount
    totalBudget = round2(totalBudget + actualAmount)

    const diffFromPreset = round2(actualAmount - presetAmount)
    const isOverPresetItem = isCustom && diffFromPreset > 0.005

    return {
      key: cat.key,
      presetAmount,
      actualAmount,
      isCustom,
      diffFromPreset,
      overrunProne: cat.overrunProne,
      isOverPreset: isOverPresetItem,
    }
  })

  const categories: WeddingCategoryBreakdown[] = rawItems.map(item => ({
    ...item,
    sharePct: totalBudget > 0 ? round2((item.actualAmount / totalBudget) * 100) : 0,
    perGuest: effectiveGuests > 0 ? round2(item.actualAmount / effectiveGuests) : 0,
  }))

  const costPerGuest = effectiveGuests > 0 ? round2(totalBudget / effectiveGuests) : 0
  const costPerTable = effectiveTables > 0 ? round2(totalBudget / effectiveTables) : 0

  const overrunVsPreset = round2(totalBudget - presetTotal)
  const overrunVsPresetPct =
    presetTotal > 0 ? round2((overrunVsPreset / presetTotal) * 100) : 0
  const isOverPreset = overrunVsPreset > 0.005

  const overrunVsTarget = targetBudget !== null ? round2(totalBudget - targetBudget) : null
  const overrunVsTargetPct =
    targetBudget !== null && targetBudget > 0 && overrunVsTarget !== null
      ? round2((overrunVsTarget / targetBudget) * 100)
      : null
  const isOverTarget = overrunVsTarget !== null && overrunVsTarget > 0.005

  const isOverBudget = isOverTarget || (targetBudget === null && isOverPreset)

  const estimatedGiftIncome = round2(effectiveGuests * normalizedGiftPerGuest)
  const netSpend = round2(totalBudget - estimatedGiftIncome)
  const giftCoveragePct =
    totalBudget > 0 ? round2((estimatedGiftIncome / totalBudget) * 100) : 0
  const canGiftsCoverBudget = totalBudget > 0 && estimatedGiftIncome >= totalBudget

  const overPresetCategories = categories.filter(c => c.isOverPreset)
  const highShareCategories = [...categories]
    .filter(c => c.actualAmount > 0)
    .sort((a, b) => b.actualAmount - a.actualAmount)
    .slice(0, 3)

  const tierComparison: WeddingTierComparisonItem[] = WEDDING_TIERS.map(t => {
    const tPresets = getPresetCategoryAmounts(
      effectiveTables,
      effectiveGuests,
      t.key,
      cityTier,
      style
    )
    const tPresetTotal = round2(
      WEDDING_CATEGORIES.reduce((sum, c) => sum + tPresets[c.key], 0)
    )
    const tEffectiveTotal = round2(
      WEDDING_CATEGORIES.reduce((sum, c) => {
        const ov = customCategories[c.key]
        return sum + (ov !== undefined && ov !== null ? ov : tPresets[c.key])
      }, 0)
    )
    return {
      tier: t.key,
      tableUnitPrice: getEffectiveTableUnitPrice(t.key, cityTier, style),
      presetTotal: tPresetTotal,
      effectiveTotal: tEffectiveTotal,
      costPerGuest: effectiveGuests > 0 ? round2(tEffectiveTotal / effectiveGuests) : 0,
      netSpend: round2(tEffectiveTotal - estimatedGiftIncome),
      isActive: t.key === tier,
    }
  })

  const contingencyReserve = round2(totalBudget * CONTINGENCY_RATE)
  const totalWithContingency = round2(totalBudget + contingencyReserve)
  const netSpendWithContingency = round2(totalWithContingency - estimatedGiftIncome)

  return {
    ok: true,
    result: {
      guestMode,
      effectiveTables,
      effectiveGuests,
      isZeroGuests,
      tier,
      cityTier,
      cityCoefficient: cityCfg.coefficient,
      style,
      baseTablePrice: tierCfg.banquetPerTable,
      effectiveTableUnitPrice: getEffectiveTableUnitPrice(tier, cityTier, style),
      presetTotal,
      totalBudget,
      costPerGuest,
      costPerTable,
      targetBudget,
      overrunVsTarget,
      overrunVsTargetPct,
      isOverTarget,
      overrunVsPreset,
      overrunVsPresetPct,
      isOverPreset,
      isOverBudget,
      giftPerGuest: round2(normalizedGiftPerGuest),
      estimatedGiftIncome,
      netSpend,
      giftCoveragePct,
      canGiftsCoverBudget,
      customOverrideCount,
      categories,
      overPresetCategories,
      highShareCategories,
      tierComparison,
      contingencyRate: CONTINGENCY_RATE,
      contingencyReserve,
      totalWithContingency,
      netSpendWithContingency,
    },
  }
}

export function parseAndCalculateWeddingBudget(
  raw: WeddingBudgetRawInput
): WeddingBudgetResponse {
  const guestVal = parseFiniteNumber(raw.guestCountValue)
  if (guestVal === null) {
    return { ok: false, error: 'empty_guest_count', errorField: 'guestCountValue' }
  }
  if (Number.isNaN(guestVal)) {
    return { ok: false, error: 'invalid_guest_count', errorField: 'guestCountValue' }
  }

  const giftVal = parseFiniteNumber(raw.giftPerGuest)
  if (giftVal !== null && Number.isNaN(giftVal)) {
    return { ok: false, error: 'invalid_gift_per_guest', errorField: 'giftPerGuest' }
  }

  const targetVal = parseFiniteNumber(raw.targetBudget)
  if (targetVal !== null && Number.isNaN(targetVal)) {
    return { ok: false, error: 'invalid_target_budget', errorField: 'targetBudget' }
  }

  const customCategories: CustomCategoryAmounts = {}
  for (const cat of WEDDING_CATEGORIES) {
    const rawStr = raw.customCategories[cat.key] ?? ''
    const parsed = parseFiniteNumber(rawStr)
    if (parsed !== null && Number.isNaN(parsed)) {
      return { ok: false, error: 'invalid_category_amount', errorField: cat.key }
    }
    customCategories[cat.key] = parsed
  }

  return calculateWeddingBudget({
    guestMode: raw.guestMode,
    guestCountValue: guestVal,
    tier: raw.tier,
    cityTier: raw.cityTier,
    style: raw.style,
    giftPerGuest: giftVal,
    targetBudget: targetVal,
    customCategories,
  })
}
