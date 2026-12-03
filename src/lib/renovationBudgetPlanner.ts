export type RenovationTier = 'basic' | 'mid' | 'fine' | 'luxury'

export type CityTier = 'tier1' | 'new_tier1' | 'tier2' | 'tier3_below'

export type RenovationMode = 'full' | 'half'

export type RenovationCategoryKey =
  | 'hard'
  | 'soft'
  | 'appliances'
  | 'kitchen_bath'
  | 'labor'
  | 'management'

export type PaymentStageKey =
  | 'start'
  | 'hydro_electric'
  | 'carpentry_masonry'
  | 'painting'
  | 'completion'

export type RenovationErrorCode =
  | 'empty_area'
  | 'invalid_area'
  | 'negative_area'
  | 'area_too_large'
  | 'invalid_target_budget'
  | 'negative_target_budget'
  | 'target_budget_too_large'
  | 'invalid_category_amount'
  | 'negative_category_amount'
  | 'category_amount_too_large'

export const MAX_AREA_SQM = 10_000
export const MAX_BUDGET_AMOUNT = 100_000_000
export const CONTINGENCY_RATE = 0.1

export interface RenovationTierConfig {
  key: RenovationTier
  /** Baseline full-package unit price (CNY/sqm) in a Tier-2 city */
  baseUnitPricePerSqm: number
}

export const RENOVATION_TIERS: RenovationTierConfig[] = [
  { key: 'basic', baseUnitPricePerSqm: 800 },
  { key: 'mid', baseUnitPricePerSqm: 1300 },
  { key: 'fine', baseUnitPricePerSqm: 2000 },
  { key: 'luxury', baseUnitPricePerSqm: 3200 },
]

export interface CityTierConfig {
  key: CityTier
  coefficient: number
}

export const CITY_TIERS: CityTierConfig[] = [
  { key: 'tier1', coefficient: 1.25 },
  { key: 'new_tier1', coefficient: 1.1 },
  { key: 'tier2', coefficient: 1.0 },
  { key: 'tier3_below', coefficient: 0.85 },
]

export interface RenovationCategoryConfig {
  key: RenovationCategoryKey
  /** Share of full-package baseline budget (sums to 1.0) */
  fullShare: number
  /** Multiplier applied in half-package mode relative to full-package category budget */
  halfFactor: number
  /** Whether this category is prone to real-world cost overruns */
  overrunProne: boolean
}

export const RENOVATION_CATEGORIES: RenovationCategoryConfig[] = [
  { key: 'hard', fullShare: 0.32, halfFactor: 0.82, overrunProne: true },
  { key: 'labor', fullShare: 0.22, halfFactor: 0.95, overrunProne: false },
  { key: 'kitchen_bath', fullShare: 0.16, halfFactor: 0.9, overrunProne: true },
  { key: 'appliances', fullShare: 0.13, halfFactor: 1.0, overrunProne: false },
  { key: 'soft', fullShare: 0.12, halfFactor: 1.0, overrunProne: true },
  { key: 'management', fullShare: 0.05, halfFactor: 0.55, overrunProne: false },
]

export interface PaymentStageConfig {
  key: PaymentStageKey
  ratio: number
}

export const PAYMENT_STAGES: PaymentStageConfig[] = [
  { key: 'start', ratio: 0.2 },
  { key: 'hydro_electric', ratio: 0.25 },
  { key: 'carpentry_masonry', ratio: 0.25 },
  { key: 'painting', ratio: 0.2 },
  { key: 'completion', ratio: 0.1 },
]

export type CustomCategoryAmounts = Partial<Record<RenovationCategoryKey, number | null>>

export interface RenovationBudgetInput {
  areaSqm: number
  tier: RenovationTier
  cityTier: CityTier
  mode: RenovationMode
  targetBudget?: number | null
  customCategories?: CustomCategoryAmounts
}

export interface RenovationBudgetRawInput {
  areaSqm: string
  tier: RenovationTier
  cityTier: CityTier
  mode: RenovationMode
  targetBudget: string
  customCategories: Record<RenovationCategoryKey, string>
}

export interface RenovationPreset {
  id: string
  areaSqm: number
  tier: RenovationTier
  cityTier: CityTier
  mode: RenovationMode
  targetBudget: string
  customCategories?: Partial<Record<RenovationCategoryKey, string>>
}

export const RENOVATION_PRESETS: RenovationPreset[] = [
  {
    id: 'mid_100_tier2_full',
    areaSqm: 100,
    tier: 'mid',
    cityTier: 'tier2',
    mode: 'full',
    targetBudget: '130000',
  },
  {
    id: 'basic_60_tier3_half',
    areaSqm: 60,
    tier: 'basic',
    cityTier: 'tier3_below',
    mode: 'half',
    targetBudget: '40000',
  },
  {
    id: 'fine_120_new1_full',
    areaSqm: 120,
    tier: 'fine',
    cityTier: 'new_tier1',
    mode: 'full',
    targetBudget: '250000',
  },
  {
    id: 'luxury_200_tier1_full',
    areaSqm: 200,
    tier: 'luxury',
    cityTier: 'tier1',
    mode: 'full',
    targetBudget: '800000',
  },
]

export interface CategoryBudgetBreakdown {
  key: RenovationCategoryKey
  presetAmount: number
  actualAmount: number
  isCustom: boolean
  diffFromPreset: number
  sharePct: number
  perSqm: number
  overrunProne: boolean
  isOverPreset: boolean
}

export interface ModeComparisonSummary {
  fullPresetTotal: number
  fullPresetUnitPrice: number
  halfPresetTotal: number
  halfPresetUnitPrice: number
  presetSavingsAmount: number
  presetSavingsPct: number
  /** Total including user's custom category overrides when mode is full vs half */
  fullEffectiveTotal: number
  halfEffectiveTotal: number
  effectiveDiff: number
}

export interface PaymentStageItem {
  key: PaymentStageKey
  ratioPct: number
  amount: number
  cumulativePct: number
  cumulativeAmount: number
}

export interface RenovationBudgetResult {
  areaSqm: number
  isZeroArea: boolean
  tier: RenovationTier
  cityTier: CityTier
  cityCoefficient: number
  mode: RenovationMode
  baseUnitPricePerSqm: number
  presetUnitPricePerSqm: number
  effectiveUnitPricePerSqm: number
  presetTotal: number
  totalBudget: number
  targetBudget: number | null
  overrunVsTarget: number | null
  overrunVsTargetPct: number | null
  isOverTarget: boolean
  overrunVsPreset: number
  overrunVsPresetPct: number
  isOverPreset: boolean
  isOverBudget: boolean
  customOverrideCount: number
  categories: CategoryBudgetBreakdown[]
  overPresetCategories: CategoryBudgetBreakdown[]
  highShareCategories: CategoryBudgetBreakdown[]
  modeComparison: ModeComparisonSummary
  paymentSchedule: PaymentStageItem[]
  contingencyRate: number
  contingencyReserve: number
  totalWithContingency: number
}

export interface RenovationBudgetSuccess {
  ok: true
  result: RenovationBudgetResult
}

export interface RenovationBudgetFailure {
  ok: false
  error: RenovationErrorCode
  errorField?: 'areaSqm' | 'targetBudget' | RenovationCategoryKey
}

export type RenovationBudgetResponse = RenovationBudgetSuccess | RenovationBudgetFailure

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

export function getTierConfig(tier: RenovationTier): RenovationTierConfig {
  return RENOVATION_TIERS.find(t => t.key === tier) ?? RENOVATION_TIERS[1]
}

export function getCityConfig(cityTier: CityTier): CityTierConfig {
  return CITY_TIERS.find(c => c.key === cityTier) ?? CITY_TIERS[2]
}

export function getPresetAmountsForMode(
  areaSqm: number,
  tier: RenovationTier,
  cityTier: CityTier,
  mode: RenovationMode
): Record<RenovationCategoryKey, number> {
  const tierCfg = getTierConfig(tier)
  const cityCfg = getCityConfig(cityTier)
  const fullBaseline = areaSqm * tierCfg.baseUnitPricePerSqm * cityCfg.coefficient

  const map = {} as Record<RenovationCategoryKey, number>
  for (const cat of RENOVATION_CATEGORIES) {
    const factor = mode === 'half' ? cat.halfFactor : 1
    map[cat.key] = round2(fullBaseline * cat.fullShare * factor)
  }
  return map
}

export function calculateRenovationBudget(
  input: RenovationBudgetInput
): RenovationBudgetResponse {
  const { areaSqm, tier, cityTier, mode, targetBudget = null, customCategories = {} } = input

  if (!Number.isFinite(areaSqm)) {
    return { ok: false, error: 'invalid_area', errorField: 'areaSqm' }
  }
  if (areaSqm < 0) {
    return { ok: false, error: 'negative_area', errorField: 'areaSqm' }
  }
  if (areaSqm > MAX_AREA_SQM) {
    return { ok: false, error: 'area_too_large', errorField: 'areaSqm' }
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

  for (const cat of RENOVATION_CATEGORIES) {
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
  const isZeroArea = areaSqm === 0

  const fullPresets = getPresetAmountsForMode(areaSqm, tier, cityTier, 'full')
  const halfPresets = getPresetAmountsForMode(areaSqm, tier, cityTier, 'half')
  const activePresets = mode === 'half' ? halfPresets : fullPresets

  const fullPresetTotal = round2(
    RENOVATION_CATEGORIES.reduce((sum, c) => sum + fullPresets[c.key], 0)
  )
  const halfPresetTotal = round2(
    RENOVATION_CATEGORIES.reduce((sum, c) => sum + halfPresets[c.key], 0)
  )
  const presetTotal = mode === 'half' ? halfPresetTotal : fullPresetTotal

  let totalBudget = 0
  let customOverrideCount = 0
  let fullEffectiveTotal = 0
  let halfEffectiveTotal = 0

  const rawItems = RENOVATION_CATEGORIES.map(cat => {
    const overrideVal = customCategories[cat.key]
    const isCustom = overrideVal !== undefined && overrideVal !== null
    if (isCustom) customOverrideCount += 1

    const presetAmount = activePresets[cat.key]
    const actualAmount = isCustom ? round2(overrideVal as number) : presetAmount

    totalBudget = round2(totalBudget + actualAmount)
    fullEffectiveTotal = round2(
      fullEffectiveTotal + (isCustom ? (overrideVal as number) : fullPresets[cat.key])
    )
    halfEffectiveTotal = round2(
      halfEffectiveTotal + (isCustom ? (overrideVal as number) : halfPresets[cat.key])
    )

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

  const categories: CategoryBudgetBreakdown[] = rawItems.map(item => ({
    ...item,
    sharePct: totalBudget > 0 ? round2((item.actualAmount / totalBudget) * 100) : 0,
    perSqm: areaSqm > 0 ? round2(item.actualAmount / areaSqm) : 0,
  }))

  const presetUnitPricePerSqm = areaSqm > 0 ? round2(presetTotal / areaSqm) : 0
  const effectiveUnitPricePerSqm = areaSqm > 0 ? round2(totalBudget / areaSqm) : 0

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

  const overPresetCategories = categories.filter(c => c.isOverPreset)
  const highShareCategories = [...categories]
    .filter(c => c.actualAmount > 0)
    .sort((a, b) => b.actualAmount - a.actualAmount)
    .slice(0, 3)

  const presetSavingsAmount = round2(fullPresetTotal - halfPresetTotal)
  const presetSavingsPct =
    fullPresetTotal > 0 ? round2((presetSavingsAmount / fullPresetTotal) * 100) : 0

  const modeComparison: ModeComparisonSummary = {
    fullPresetTotal,
    fullPresetUnitPrice: areaSqm > 0 ? round2(fullPresetTotal / areaSqm) : 0,
    halfPresetTotal,
    halfPresetUnitPrice: areaSqm > 0 ? round2(halfPresetTotal / areaSqm) : 0,
    presetSavingsAmount,
    presetSavingsPct,
    fullEffectiveTotal,
    halfEffectiveTotal,
    effectiveDiff: round2(fullEffectiveTotal - halfEffectiveTotal),
  }

  let runningCumulative = 0
  let runningPct = 0
  const paymentSchedule: PaymentStageItem[] = PAYMENT_STAGES.map((stage, idx) => {
    const isLast = idx === PAYMENT_STAGES.length - 1
    const stageAmount = isLast
      ? round2(Math.max(0, totalBudget - runningCumulative))
      : round2(totalBudget * stage.ratio)
    runningCumulative = round2(runningCumulative + stageAmount)
    runningPct += Math.round(stage.ratio * 100)
    return {
      key: stage.key,
      ratioPct: Math.round(stage.ratio * 100),
      amount: stageAmount,
      cumulativePct: runningPct,
      cumulativeAmount: runningCumulative,
    }
  })

  const contingencyReserve = round2(totalBudget * CONTINGENCY_RATE)
  const totalWithContingency = round2(totalBudget + contingencyReserve)

  return {
    ok: true,
    result: {
      areaSqm,
      isZeroArea,
      tier,
      cityTier,
      cityCoefficient: cityCfg.coefficient,
      mode,
      baseUnitPricePerSqm: tierCfg.baseUnitPricePerSqm,
      presetUnitPricePerSqm,
      effectiveUnitPricePerSqm,
      presetTotal,
      totalBudget,
      targetBudget,
      overrunVsTarget,
      overrunVsTargetPct,
      isOverTarget,
      overrunVsPreset,
      overrunVsPresetPct,
      isOverPreset,
      isOverBudget,
      customOverrideCount,
      categories,
      overPresetCategories,
      highShareCategories,
      modeComparison,
      paymentSchedule,
      contingencyRate: CONTINGENCY_RATE,
      contingencyReserve,
      totalWithContingency,
    },
  }
}

export function parseAndCalculateRenovationBudget(
  raw: RenovationBudgetRawInput
): RenovationBudgetResponse {
  const areaVal = parseFiniteNumber(raw.areaSqm)
  if (areaVal === null) {
    return { ok: false, error: 'empty_area', errorField: 'areaSqm' }
  }
  if (Number.isNaN(areaVal)) {
    return { ok: false, error: 'invalid_area', errorField: 'areaSqm' }
  }

  const targetVal = parseFiniteNumber(raw.targetBudget)
  if (targetVal !== null && Number.isNaN(targetVal)) {
    return { ok: false, error: 'invalid_target_budget', errorField: 'targetBudget' }
  }

  const customCategories: CustomCategoryAmounts = {}
  for (const cat of RENOVATION_CATEGORIES) {
    const rawStr = raw.customCategories[cat.key] ?? ''
    const parsed = parseFiniteNumber(rawStr)
    if (parsed !== null && Number.isNaN(parsed)) {
      return { ok: false, error: 'invalid_category_amount', errorField: cat.key }
    }
    customCategories[cat.key] = parsed
  }

  return calculateRenovationBudget({
    areaSqm: areaVal,
    tier: raw.tier,
    cityTier: raw.cityTier,
    mode: raw.mode,
    targetBudget: targetVal,
    customCategories,
  })
}
