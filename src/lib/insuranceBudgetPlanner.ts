export type EarnerMode = 'dual' | 'single'

export type AdultAgeGroup = '18_30' | '31_45' | '46_60' | '60_plus'

export type ChildAgeGroup = '0_5' | '6_12' | '13_17'

export type CoverageType =
  | 'critical_illness'
  | 'medical'
  | 'accident'
  | 'life'
  | 'annuity'

export type BudgetTierKey = 'basic' | 'balanced' | 'comprehensive'

export type BudgetStatusLevel =
  | 'zero_income'
  | 'over_ceiling'
  | 'over_recommended'
  | 'balanced'
  | 'under_budget'

export type InsuranceBudgetErrorCode =
  | 'empty_annual_income'
  | 'invalid_annual_income'
  | 'negative_annual_income'
  | 'annual_income_out_of_range'
  | 'empty_adult_count'
  | 'invalid_adult_count'
  | 'adult_count_out_of_range'
  | 'empty_child_count'
  | 'invalid_child_count'
  | 'child_count_out_of_range'
  | 'invalid_existing_premium'
  | 'negative_existing_premium'
  | 'existing_premium_out_of_range'
  | 'invalid_mortgage_balance'
  | 'negative_mortgage_balance'
  | 'mortgage_balance_out_of_range'
  | 'no_coverage_selected'

export const COVERAGE_TYPES: CoverageType[] = [
  'medical',
  'accident',
  'critical_illness',
  'life',
  'annuity',
]

export const ADULT_AGE_GROUPS: AdultAgeGroup[] = [
  '18_30',
  '31_45',
  '46_60',
  '60_plus',
]

export const CHILD_AGE_GROUPS: ChildAgeGroup[] = ['0_5', '6_12', '13_17']

export const MAX_ANNUAL_INCOME = 1_000_000_000
export const MAX_ADULT_COUNT = 10
export const MAX_CHILD_COUNT = 10
export const MAX_EXISTING_PREMIUM = 100_000_000
export const MAX_MORTGAGE_BALANCE = 1_000_000_000

export interface InsurancePreset {
  id: string
  annualIncome: number
  earnerMode: EarnerMode
  adultCount: number
  adultAgeGroup: AdultAgeGroup
  childCount: number
  childAgeGroup: ChildAgeGroup
  existingPremium: number
  mortgageBalance: number
  selectedCoverages: CoverageType[]
}

export const INSURANCE_PRESETS: InsurancePreset[] = [
  {
    id: 'dual_30w_one_child',
    annualIncome: 300_000,
    earnerMode: 'dual',
    adultCount: 2,
    adultAgeGroup: '31_45',
    childCount: 1,
    childAgeGroup: '0_5',
    existingPremium: 12_000,
    mortgageBalance: 1_000_000,
    selectedCoverages: ['medical', 'accident', 'critical_illness', 'life'],
  },
  {
    id: 'single_earner_pillar',
    annualIncome: 300_000,
    earnerMode: 'single',
    adultCount: 2,
    adultAgeGroup: '31_45',
    childCount: 1,
    childAgeGroup: '6_12',
    existingPremium: 8_000,
    mortgageBalance: 800_000,
    selectedCoverages: ['medical', 'accident', 'critical_illness', 'life'],
  },
  {
    id: 'young_couple_starter',
    annualIncome: 200_000,
    earnerMode: 'dual',
    adultCount: 2,
    adultAgeGroup: '18_30',
    childCount: 0,
    childAgeGroup: '0_5',
    existingPremium: 3_000,
    mortgageBalance: 500_000,
    selectedCoverages: ['medical', 'accident', 'critical_illness', 'life'],
  },
  {
    id: 'midlife_comprehensive',
    annualIncome: 600_000,
    earnerMode: 'dual',
    adultCount: 2,
    adultAgeGroup: '46_60',
    childCount: 2,
    childAgeGroup: '13_17',
    existingPremium: 65_000,
    mortgageBalance: 1_200_000,
    selectedCoverages: ['medical', 'accident', 'critical_illness', 'life', 'annuity'],
  },
]

export interface InsuranceBudgetRawInput {
  annualIncome: string
  earnerMode: EarnerMode
  adultCount: string
  adultAgeGroup: AdultAgeGroup
  childCount: string
  childAgeGroup: ChildAgeGroup
  existingPremium: string
  mortgageBalance: string
  selectedCoverages: CoverageType[]
}

export interface InsuranceBudgetInput {
  annualIncome: number
  earnerMode: EarnerMode
  effectiveEarnerMode: EarnerMode
  adultCount: number
  adultAgeGroup: AdultAgeGroup
  childCount: number
  childAgeGroup: ChildAgeGroup
  existingPremium: number
  mortgageBalance: number
  selectedCoverages: CoverageType[]
}

export interface RateBreakdown {
  basePct: number
  earnerPct: number
  childPct: number
  agePct: number
  debtPct: number
  annuityPct: number
  rawSumPct: number
  clampedPct: number
}

export interface CoverageAllocationItem {
  type: CoverageType
  weightPct: number
  annualPremium: number
  monthlyPremium: number
  recommendedSumAssured: number
  priorityOrder: number
}

export interface BudgetTierComparison {
  tier: BudgetTierKey
  ratePct: number
  annualBudget: number
  monthlyBudget: number
  gapToExisting: number
  isOverExisting: boolean
  estimatedCoverageTotal: number
  coverageMultiple: number | null
  isRecommendedTier: boolean
}

export interface InsuranceBudgetFlags {
  hasZeroIncome: boolean
  isSingleEarner: boolean
  hasChildren: boolean
  hasMortgage: boolean
  missingCoreMedicalOrAccident: boolean
  missingTermLifeWithMortgage: boolean
  hasAnnuityWithoutCore: boolean
  seniorAgeCaution: boolean
}

export interface InsuranceBudgetResult {
  input: InsuranceBudgetInput
  budgetMin: number
  budgetMax: number
  doubleTenBaseline: number
  doubleTenCoverageTarget: number
  recommendedRatePct: number
  recommendedAnnualBudget: number
  recommendedMonthlyBudget: number
  rateBreakdown: RateBreakdown
  existingPremium: number
  existingRatioPct: number | null
  gapToRecommended: number
  budgetGap: number
  overspendAmount: number
  isOverRecommended: boolean
  isOverCeiling: boolean
  budgetStatus: BudgetStatusLevel
  allocations: CoverageAllocationItem[]
  tierComparisons: BudgetTierComparison[]
  flags: InsuranceBudgetFlags
}

export type InsuranceBudgetOutcome =
  | { data: InsuranceBudgetResult }
  | { errors: InsuranceBudgetErrorCode[] }

function parseFiniteNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const num = Number(trimmed)
  return Number.isFinite(num) ? num : null
}

function parseOptionalNonNegative(
  raw: string,
  max: number,
  invalidCode: InsuranceBudgetErrorCode,
  negativeCode: InsuranceBudgetErrorCode,
  rangeCode: InsuranceBudgetErrorCode
): { value?: number; error?: InsuranceBudgetErrorCode } {
  const trimmed = raw.trim()
  if (!trimmed) return { value: 0 }
  const num = Number(trimmed)
  if (!Number.isFinite(num)) return { error: invalidCode }
  if (num < 0) return { error: negativeCode }
  if (num > max) return { error: rangeCode }
  return { value: num }
}

/** Validate raw string inputs into normalized household insurance parameters. */
export function validateInsuranceBudgetInput(
  raw: InsuranceBudgetRawInput
): { input?: InsuranceBudgetInput; errors: InsuranceBudgetErrorCode[] } {
  const errors: InsuranceBudgetErrorCode[] = []

  // Annual household income
  let annualIncome = 0
  if (!raw.annualIncome.trim()) {
    errors.push('empty_annual_income')
  } else {
    const parsed = parseFiniteNumber(raw.annualIncome)
    if (parsed === null) {
      errors.push('invalid_annual_income')
    } else if (parsed < 0) {
      errors.push('negative_annual_income')
    } else if (parsed > MAX_ANNUAL_INCOME) {
      errors.push('annual_income_out_of_range')
    } else {
      annualIncome = parsed
    }
  }

  // Adult count (integer 1..10)
  let adultCount = 2
  if (!raw.adultCount.trim()) {
    errors.push('empty_adult_count')
  } else {
    const parsed = parseFiniteNumber(raw.adultCount)
    if (parsed === null || !Number.isInteger(parsed)) {
      errors.push('invalid_adult_count')
    } else if (parsed < 1 || parsed > MAX_ADULT_COUNT) {
      errors.push('adult_count_out_of_range')
    } else {
      adultCount = parsed
    }
  }

  // Child count (integer 0..10)
  let childCount = 0
  if (!raw.childCount.trim()) {
    errors.push('empty_child_count')
  } else {
    const parsed = parseFiniteNumber(raw.childCount)
    if (parsed === null || !Number.isInteger(parsed)) {
      errors.push('invalid_child_count')
    } else if (parsed < 0 || parsed > MAX_CHILD_COUNT) {
      errors.push('child_count_out_of_range')
    } else {
      childCount = parsed
    }
  }

  const existingRes = parseOptionalNonNegative(
    raw.existingPremium,
    MAX_EXISTING_PREMIUM,
    'invalid_existing_premium',
    'negative_existing_premium',
    'existing_premium_out_of_range'
  )
  if (existingRes.error) errors.push(existingRes.error)

  const mortgageRes = parseOptionalNonNegative(
    raw.mortgageBalance,
    MAX_MORTGAGE_BALANCE,
    'invalid_mortgage_balance',
    'negative_mortgage_balance',
    'mortgage_balance_out_of_range'
  )
  if (mortgageRes.error) errors.push(mortgageRes.error)

  // Deduplicate selected coverages in canonical order
  const selectedSet = new Set(raw.selectedCoverages)
  const selectedCoverages = COVERAGE_TYPES.filter(t => selectedSet.has(t))
  if (selectedCoverages.length === 0) {
    errors.push('no_coverage_selected')
  }

  if (errors.length > 0) {
    return { errors }
  }

  const effectiveEarnerMode: EarnerMode =
    adultCount === 1 ? 'single' : raw.earnerMode

  return {
    errors: [],
    input: {
      annualIncome,
      earnerMode: raw.earnerMode,
      effectiveEarnerMode,
      adultCount,
      adultAgeGroup: raw.adultAgeGroup,
      childCount,
      childAgeGroup: raw.childAgeGroup,
      existingPremium: existingRes.value ?? 0,
      mortgageBalance: mortgageRes.value ?? 0,
      selectedCoverages,
    },
  }
}

function computeRecommendedRate(input: InsuranceBudgetInput): RateBreakdown {
  if (input.annualIncome === 0) {
    return {
      basePct: 0,
      earnerPct: 0,
      childPct: 0,
      agePct: 0,
      debtPct: 0,
      annuityPct: 0,
      rawSumPct: 0,
      clampedPct: 0,
    }
  }

  const basePct = 10
  const earnerPct = input.effectiveEarnerMode === 'single' ? 2 : 0
  const childPct =
    input.childCount === 0 ? 0 : input.childCount === 1 ? 1 : 1.5

  let agePct = 0
  if (input.adultAgeGroup === '31_45') agePct = 1
  else if (input.adultAgeGroup === '46_60') agePct = 2.5
  else if (input.adultAgeGroup === '60_plus') agePct = 3

  let debtPct = 0
  if (input.mortgageBalance > 0) {
    const debtRatio = input.mortgageBalance / input.annualIncome
    if (debtRatio >= 3) debtPct = 2
    else if (debtRatio >= 1) debtPct = 1
    else debtPct = 0.5
  }

  const annuityPct = input.selectedCoverages.includes('annuity') ? 2 : 0

  const rawSumPct =
    basePct + earnerPct + childPct + agePct + debtPct + annuityPct
  const clampedPct = Math.min(20, Math.max(10, rawSumPct))

  return {
    basePct,
    earnerPct,
    childPct,
    agePct,
    debtPct,
    annuityPct,
    rawSumPct,
    clampedPct,
  }
}

function getCoveragePriorityOrder(type: CoverageType): number {
  switch (type) {
    case 'medical':
      return 1
    case 'accident':
      return 2
    case 'critical_illness':
      return 3
    case 'life':
      return 4
    case 'annuity':
      return 5
  }
}

function getCoverageWeight(type: CoverageType, input: InsuranceBudgetInput): number {
  const isSenior = input.adultAgeGroup === '60_plus'
  const isSingle = input.effectiveEarnerMode === 'single'
  const hasMortgage = input.mortgageBalance > 0
  const hasChildren = input.childCount > 0

  switch (type) {
    case 'medical':
      return (
        20 +
        (hasChildren ? 5 : 0) +
        (input.adultAgeGroup === '46_60' ? 10 : 0) +
        (isSenior ? 25 : 0)
      )
    case 'accident':
      return 10 + (hasChildren ? 3 : 0) + (isSenior ? 10 : 0)
    case 'critical_illness':
      return (isSenior ? 10 : 40) + (hasChildren ? 5 : 0)
    case 'life': {
      const base = isSenior ? 5 : 20
      return base + (isSingle ? 10 : 0) + (hasMortgage ? 8 : 0)
    }
    case 'annuity':
      return 15
  }
}

function computeRecommendedSumAssured(
  type: CoverageType,
  input: InsuranceBudgetInput,
  allocatedAnnualPremium: number
): number {
  const { annualIncome, adultCount, childCount, mortgageBalance, effectiveEarnerMode, adultAgeGroup } =
    input

  if (annualIncome === 0 && mortgageBalance === 0) {
    return 0
  }

  switch (type) {
    case 'medical':
      // Million-yuan medical reference: 2M per family member
      return annualIncome === 0 ? 0 : (adultCount + childCount) * 2_000_000
    case 'accident': {
      if (annualIncome === 0) return 0
      const perAdult = Math.max(500_000, Math.round(annualIncome * 2))
      const perChild = 200_000
      return adultCount * perAdult + childCount * perChild
    }
    case 'critical_illness': {
      if (annualIncome === 0) return 0
      if (adultAgeGroup === '60_plus') {
        return Math.round(annualIncome * 1.5)
      }
      const incomeMultiplier = effectiveEarnerMode === 'single' ? 4 : 3.5
      return Math.max(300_000, Math.round(annualIncome * incomeMultiplier))
    }
    case 'life': {
      if (adultAgeGroup === '60_plus') {
        return mortgageBalance
      }
      const multiplier = effectiveEarnerMode === 'single' ? 8 : 5
      return Math.round(annualIncome * multiplier + mortgageBalance)
    }
    case 'annuity':
      // 10-year accumulated principal / reserve reference
      return Math.round(allocatedAnnualPremium * 10)
  }
}

function buildAllocations(
  input: InsuranceBudgetInput,
  totalBudget: number
): CoverageAllocationItem[] {
  const weighted = input.selectedCoverages.map(type => ({
    type,
    rawWeight: getCoverageWeight(type, input),
    priorityOrder: getCoveragePriorityOrder(type),
  }))

  const totalWeight = weighted.reduce((sum, item) => sum + item.rawWeight, 0)
  if (totalWeight <= 0) return []

  const items: CoverageAllocationItem[] = weighted.map(item => {
    const share = item.rawWeight / totalWeight
    const annualPremium = Math.round(totalBudget * share * 100) / 100
    const weightPct = Math.round(share * 1000) / 10
    const recommendedSumAssured = computeRecommendedSumAssured(
      item.type,
      input,
      annualPremium
    )
    return {
      type: item.type,
      weightPct,
      annualPremium,
      monthlyPremium: Math.round((annualPremium / 12) * 100) / 100,
      recommendedSumAssured,
      priorityOrder: item.priorityOrder,
    }
  })

  // Keep rounded annual premiums summing exactly to totalBudget
  if (items.length > 0 && totalBudget > 0) {
    const sumRounded = items.reduce((s, it) => s + it.annualPremium, 0)
    const diff = Math.round((totalBudget - sumRounded) * 100) / 100
    if (Math.abs(diff) > 0) {
      let maxIdx = 0
      for (let i = 1; i < items.length; i++) {
        if (items[i].annualPremium > items[maxIdx].annualPremium) maxIdx = i
      }
      items[maxIdx].annualPremium =
        Math.round((items[maxIdx].annualPremium + diff) * 100) / 100
      items[maxIdx].monthlyPremium =
        Math.round((items[maxIdx].annualPremium / 12) * 100) / 100
    }
  }

  return items.sort((a, b) => a.priorityOrder - b.priorityOrder)
}

function buildTierComparisons(
  input: InsuranceBudgetInput,
  recommendedRatePct: number
): BudgetTierComparison[] {
  const { annualIncome, mortgageBalance, existingPremium, effectiveEarnerMode } =
    input

  const tiers: Array<{
    tier: BudgetTierKey
    ratePct: number
    lifeMult: number
    ciMult: number
    medicalPerMember: number
    accidentMult: number
  }> = [
    {
      tier: 'basic',
      ratePct: annualIncome === 0 ? 0 : 10,
      lifeMult: effectiveEarnerMode === 'single' ? 5 : 3,
      ciMult: 2,
      medicalPerMember: 1_000_000,
      accidentMult: 1.5,
    },
    {
      tier: 'balanced',
      ratePct: recommendedRatePct,
      lifeMult: effectiveEarnerMode === 'single' ? 8 : 5,
      ciMult: effectiveEarnerMode === 'single' ? 4 : 3.5,
      medicalPerMember: 2_000_000,
      accidentMult: 2,
    },
    {
      tier: 'comprehensive',
      ratePct: annualIncome === 0 ? 0 : 20,
      lifeMult: effectiveEarnerMode === 'single' ? 10 : 8,
      ciMult: 5,
      medicalPerMember: 4_000_000,
      accidentMult: 3,
    },
  ]

  const memberCount = input.adultCount + input.childCount

  return tiers.map(cfg => {
    const annualBudget = Math.round(annualIncome * (cfg.ratePct / 100) * 100) / 100
    const monthlyBudget = Math.round((annualBudget / 12) * 100) / 100
    const gapToExisting = Math.round((annualBudget - existingPremium) * 100) / 100
    const isOverExisting = existingPremium > annualBudget

    // Core risk coverage total (Life + CI + Accident + Medical reference)
    const estimatedCoverageTotal =
      annualIncome === 0
        ? mortgageBalance
        : Math.round(
            annualIncome * cfg.lifeMult +
              mortgageBalance +
              annualIncome * cfg.ciMult +
              annualIncome * cfg.accidentMult +
              memberCount * cfg.medicalPerMember
          )

    const coverageMultiple =
      annualIncome > 0
        ? Math.round(
            ((annualIncome * (cfg.lifeMult + cfg.ciMult + cfg.accidentMult) +
              mortgageBalance) /
              annualIncome) *
              10
          ) / 10
        : null

    return {
      tier: cfg.tier,
      ratePct: cfg.ratePct,
      annualBudget,
      monthlyBudget,
      gapToExisting,
      isOverExisting,
      estimatedCoverageTotal,
      coverageMultiple,
      isRecommendedTier: cfg.tier === 'balanced',
    }
  })
}

/** Calculate recommended household insurance budget, coverage allocations, and tier comparisons. */
export function calculateInsuranceBudget(
  input: InsuranceBudgetInput
): InsuranceBudgetResult {
  const { annualIncome, existingPremium, mortgageBalance, selectedCoverages } =
    input

  const budgetMin = Math.round(annualIncome * 0.1 * 100) / 100
  const budgetMax = Math.round(annualIncome * 0.2 * 100) / 100
  const doubleTenBaseline = budgetMin
  const doubleTenCoverageTarget = Math.round(annualIncome * 10 + mortgageBalance)

  const rateBreakdown = computeRecommendedRate(input)
  const recommendedRatePct = rateBreakdown.clampedPct
  const recommendedAnnualBudget =
    Math.round(annualIncome * (recommendedRatePct / 100) * 100) / 100
  const recommendedMonthlyBudget =
    Math.round((recommendedAnnualBudget / 12) * 100) / 100

  const existingRatioPct =
    annualIncome > 0
      ? Math.round((existingPremium / annualIncome) * 1000) / 10
      : null

  const gapToRecommended =
    Math.round((recommendedAnnualBudget - existingPremium) * 100) / 100
  const budgetGap = Math.max(0, gapToRecommended)
  const overspendAmount = Math.max(
    0,
    Math.round((existingPremium - recommendedAnnualBudget) * 100) / 100
  )

  const isOverRecommended =
    annualIncome === 0
      ? existingPremium > 0
      : existingPremium > recommendedAnnualBudget
  const isOverCeiling =
    annualIncome === 0 ? existingPremium > 0 : existingPremium > budgetMax

  let budgetStatus: BudgetStatusLevel
  if (annualIncome === 0) {
    budgetStatus = 'zero_income'
  } else if (isOverCeiling) {
    budgetStatus = 'over_ceiling'
  } else if (isOverRecommended) {
    budgetStatus = 'over_recommended'
  } else if (existingPremium >= budgetMin) {
    budgetStatus = 'balanced'
  } else {
    budgetStatus = 'under_budget'
  }

  const allocations = buildAllocations(input, recommendedAnnualBudget)
  const tierComparisons = buildTierComparisons(input, recommendedRatePct)

  const hasMedical = selectedCoverages.includes('medical')
  const hasAccident = selectedCoverages.includes('accident')
  const hasLife = selectedCoverages.includes('life')
  const hasCi = selectedCoverages.includes('critical_illness')
  const hasAnnuity = selectedCoverages.includes('annuity')

  const flags: InsuranceBudgetFlags = {
    hasZeroIncome: annualIncome === 0,
    isSingleEarner: input.effectiveEarnerMode === 'single',
    hasChildren: input.childCount > 0,
    hasMortgage: mortgageBalance > 0,
    missingCoreMedicalOrAccident: !hasMedical || !hasAccident,
    missingTermLifeWithMortgage: mortgageBalance > 0 && !hasLife,
    hasAnnuityWithoutCore: hasAnnuity && (!hasMedical || !hasCi),
    seniorAgeCaution: input.adultAgeGroup === '60_plus',
  }

  return {
    input,
    budgetMin,
    budgetMax,
    doubleTenBaseline,
    doubleTenCoverageTarget,
    recommendedRatePct,
    recommendedAnnualBudget,
    recommendedMonthlyBudget,
    rateBreakdown,
    existingPremium,
    existingRatioPct,
    gapToRecommended,
    budgetGap,
    overspendAmount,
    isOverRecommended,
    isOverCeiling,
    budgetStatus,
    allocations,
    tierComparisons,
    flags,
  }
}

/** Parse raw strings, validate inputs, and compute the household insurance budget plan. */
export function parseAndCalculateInsuranceBudget(
  raw: InsuranceBudgetRawInput
): InsuranceBudgetOutcome {
  const { input, errors } = validateInsuranceBudgetInput(raw)
  if (!input || errors.length > 0) {
    return { errors }
  }
  return { data: calculateInsuranceBudget(input) }
}
