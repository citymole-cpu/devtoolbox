export type CityTierKey = 'tier1' | 'new_tier1' | 'tier2_3' | 'county'

export type ParentingStyleKey = 'basic' | 'moderate' | 'affluent'

export type AgeStageKey =
  | 'stage_0_3'
  | 'stage_3_6'
  | 'stage_6_12'
  | 'stage_12_15'
  | 'stage_15_18'

export type ExpenseItemKey =
  | 'milkDiaper'
  | 'earlyCare'
  | 'kindergarten'
  | 'primary'
  | 'middleSchool'
  | 'highSchool'

export type ChildRaisingErrorCode =
  | 'empty_child_count'
  | 'invalid_child_count'
  | 'child_count_out_of_range'
  | 'empty_child_age'
  | 'invalid_child_age'
  | 'child_age_out_of_range'
  | 'empty_inflation'
  | 'invalid_inflation'
  | 'inflation_out_of_range'
  | 'empty_marginal_ratio'
  | 'invalid_marginal_ratio'
  | 'marginal_ratio_out_of_range'
  | 'empty_expense'
  | 'invalid_expense'
  | 'negative_expense'
  | 'expense_too_large'

export const MAX_CHILD_COUNT = 6
export const MAX_CHILD_AGE = 17
export const TARGET_AGE = 18
export const MAX_INFLATION_PCT = 20
export const MIN_MARGINAL_RATIO_PCT = 40
export const MAX_MARGINAL_RATIO_PCT = 100
export const DEFAULT_MARGINAL_RATIO_PCT = 75
export const MAX_ANNUAL_EXPENSE = 10_000_000

export const CITY_TIER_ORDER: CityTierKey[] = [
  'tier1',
  'new_tier1',
  'tier2_3',
  'county',
]

export const PARENTING_STYLE_ORDER: ParentingStyleKey[] = [
  'basic',
  'moderate',
  'affluent',
]

export const AGE_STAGE_ORDER: AgeStageKey[] = [
  'stage_0_3',
  'stage_3_6',
  'stage_6_12',
  'stage_12_15',
  'stage_15_18',
]

export const EXPENSE_ITEM_ORDER: ExpenseItemKey[] = [
  'milkDiaper',
  'earlyCare',
  'kindergarten',
  'primary',
  'middleSchool',
  'highSchool',
]

export interface AgeStageMeta {
  key: AgeStageKey
  startAge: number
  endAge: number
  durationYears: number
  expenseItems: ExpenseItemKey[]
}

export const AGE_STAGE_META: Record<AgeStageKey, AgeStageMeta> = {
  stage_0_3: {
    key: 'stage_0_3',
    startAge: 0,
    endAge: 3,
    durationYears: 3,
    expenseItems: ['milkDiaper', 'earlyCare'],
  },
  stage_3_6: {
    key: 'stage_3_6',
    startAge: 3,
    endAge: 6,
    durationYears: 3,
    expenseItems: ['kindergarten'],
  },
  stage_6_12: {
    key: 'stage_6_12',
    startAge: 6,
    endAge: 12,
    durationYears: 6,
    expenseItems: ['primary'],
  },
  stage_12_15: {
    key: 'stage_12_15',
    startAge: 12,
    endAge: 15,
    durationYears: 3,
    expenseItems: ['middleSchool'],
  },
  stage_15_18: {
    key: 'stage_15_18',
    startAge: 15,
    endAge: 18,
    durationYears: 3,
    expenseItems: ['highSchool'],
  },
}

const BASE_ANNUAL_EXPENSES: Record<ExpenseItemKey, number> = {
  milkDiaper: 15_000,
  earlyCare: 15_000,
  kindergarten: 30_000,
  primary: 28_000,
  middleSchool: 34_000,
  highSchool: 40_000,
}

export const CITY_TIER_MULTIPLIER: Record<CityTierKey, number> = {
  tier1: 1.45,
  new_tier1: 1.15,
  tier2_3: 0.85,
  county: 0.55,
}

export const PARENTING_STYLE_MULTIPLIER: Record<ParentingStyleKey, number> = {
  basic: 0.68,
  moderate: 1.0,
  affluent: 1.65,
}

const STAGE_STYLE_EDUCATION_RATIO: Record<
  ParentingStyleKey,
  Record<'kindergarten' | 'primary' | 'middleSchool' | 'highSchool', number>
> = {
  basic: {
    kindergarten: 0.4,
    primary: 0.3,
    middleSchool: 0.35,
    highSchool: 0.4,
  },
  moderate: {
    kindergarten: 0.55,
    primary: 0.45,
    middleSchool: 0.5,
    highSchool: 0.55,
  },
  affluent: {
    kindergarten: 0.72,
    primary: 0.65,
    middleSchool: 0.68,
    highSchool: 0.72,
  },
}

export interface ChildRaisingScenarioPreset {
  id: 'tier1_single_0' | 'tier2_two_kids' | 'new_tier1_age10' | 'tier1_affluent'
  childCount: number
  childAge: number
  cityTier: CityTierKey
  parentingStyle: ParentingStyleKey
  annualInflationPct: number
  additionalChildRatioPct: number
}

export const CHILD_RAISING_SCENARIO_PRESETS: ChildRaisingScenarioPreset[] = [
  {
    id: 'tier1_single_0',
    childCount: 1,
    childAge: 0,
    cityTier: 'tier1',
    parentingStyle: 'moderate',
    annualInflationPct: 3,
    additionalChildRatioPct: 75,
  },
  {
    id: 'tier2_two_kids',
    childCount: 2,
    childAge: 0,
    cityTier: 'tier2_3',
    parentingStyle: 'moderate',
    annualInflationPct: 3,
    additionalChildRatioPct: 75,
  },
  {
    id: 'new_tier1_age10',
    childCount: 1,
    childAge: 10,
    cityTier: 'new_tier1',
    parentingStyle: 'moderate',
    annualInflationPct: 3,
    additionalChildRatioPct: 75,
  },
  {
    id: 'tier1_affluent',
    childCount: 1,
    childAge: 0,
    cityTier: 'tier1',
    parentingStyle: 'affluent',
    annualInflationPct: 3.5,
    additionalChildRatioPct: 75,
  },
]

export type AnnualExpensesMap = Record<ExpenseItemKey, number>
export type AnnualExpensesRawMap = Record<ExpenseItemKey, string>

export interface ChildRaisingInput {
  childCount: number
  childAge: number
  cityTier: CityTierKey
  parentingStyle: ParentingStyleKey
  annualInflationPct: number
  additionalChildRatioPct: number
  annualExpenses: AnnualExpensesMap
}

export interface ChildRaisingRawInput {
  childCount: string
  childAge: string
  cityTier: CityTierKey
  parentingStyle: ParentingStyleKey
  annualInflationPct: string
  additionalChildRatioPct: string
  annualExpenses: AnnualExpensesRawMap
}

export interface StageCostBreakdown {
  key: AgeStageKey
  startAge: number
  endAge: number
  durationYears: number
  remainingYears: number
  elapsedYears: number
  firstChildAnnualCost: number
  householdAnnualCost: number
  presentCost: number
  inflatedCost: number
  sharePct: number
  isElapsed: boolean
  isPartiallyElapsed: boolean
  educationPresentCost: number
  educationInflatedCost: number
}

export interface YearlyCostPoint {
  yearIndex: number
  age: number
  stageKey: AgeStageKey
  presentAnnualCost: number
  inflatedAnnualCost: number
  cumulativePresentCost: number
  cumulativeInflatedCost: number
}

export interface MarginalChildComparisonRow {
  childCount: number
  effectiveMultiplier: number
  presentTotalCost: number
  inflatedTotalCost: number
  inflatedMonthlyAvg: number
  naiveInflatedTotalCost: number
  marginalAddedCost: number
  cumulativeSavings: number
}

export interface CityTierComparisonRow {
  cityTier: CityTierKey
  presentTotalCost: number
  inflatedTotalCost: number
  inflatedMonthlyAvg: number
  diffVsCurrentInflated: number
  isCurrent: boolean
}

export type EducationShareLevel = 'low' | 'moderate' | 'high'

export interface ChildRaisingResult {
  childCount: number
  childAge: number
  remainingYears: number
  remainingMonths: number
  cityTier: CityTierKey
  parentingStyle: ParentingStyleKey
  annualInflationPct: number
  additionalChildRatioPct: number
  effectiveMultiplier: number
  isCustomExpense: boolean
  annualExpenses: AnnualExpensesMap
  presetExpenses: AnnualExpensesMap

  // Cost totals (remaining horizon from childAge to 18)
  presentTotalCost: number
  inflatedTotalCost: number
  inflationExtraCost: number
  inflationIncreasePct: number
  presentMonthlyAvg: number
  inflatedMonthlyAvg: number

  // Full 0-18 reference (for context when childAge > 0)
  fullHorizonPresentCost: number
  fullHorizonInflatedCost: number
  elapsedPresentReferenceCost: number

  // Education breakdown
  educationPresentTotal: number
  educationInflatedTotal: number
  educationSharePct: number
  educationShareLevel: EducationShareLevel

  // Peak stage info (among active stages with remainingYears > 0)
  peakTotalStageKey: AgeStageKey
  peakTotalStageCost: number
  peakTotalStageSharePct: number
  peakAnnualStageKey: AgeStageKey
  peakAnnualStageCost: number

  // Marginal 2nd-child savings for current count
  singleChildInflatedCost: number
  naiveMultiChildInflatedCost: number
  marginalSavingsTotal: number

  stages: StageCostBreakdown[]
  yearlySchedule: YearlyCostPoint[]
  marginalComparison: MarginalChildComparisonRow[]
  cityTierComparison: CityTierComparisonRow[]
}

export interface ChildRaisingSuccess {
  ok: true
  result: ChildRaisingResult
}

export interface ChildRaisingFailure {
  ok: false
  error: ChildRaisingErrorCode
  errorField?: ExpenseItemKey
}

export type ChildRaisingResponse = ChildRaisingSuccess | ChildRaisingFailure

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export function getPresetAnnualExpenses(
  cityTier: CityTierKey,
  parentingStyle: ParentingStyleKey
): AnnualExpensesMap {
  const cityMul = CITY_TIER_MULTIPLIER[cityTier]
  const styleMul = PARENTING_STYLE_MULTIPLIER[parentingStyle]
  const factor = cityMul * styleMul

  const roundTo500 = (val: number) => Math.max(1_000, Math.round((val * factor) / 500) * 500)

  return {
    milkDiaper: roundTo500(BASE_ANNUAL_EXPENSES.milkDiaper),
    earlyCare: roundTo500(BASE_ANNUAL_EXPENSES.earlyCare),
    kindergarten: roundTo500(BASE_ANNUAL_EXPENSES.kindergarten),
    primary: roundTo500(BASE_ANNUAL_EXPENSES.primary),
    middleSchool: roundTo500(BASE_ANNUAL_EXPENSES.middleSchool),
    highSchool: roundTo500(BASE_ANNUAL_EXPENSES.highSchool),
  }
}

export function toRawExpenses(expenses: AnnualExpensesMap): AnnualExpensesRawMap {
  return {
    milkDiaper: String(expenses.milkDiaper),
    earlyCare: String(expenses.earlyCare),
    kindergarten: String(expenses.kindergarten),
    primary: String(expenses.primary),
    middleSchool: String(expenses.middleSchool),
    highSchool: String(expenses.highSchool),
  }
}

function getEffectiveMultiplier(childCount: number, additionalChildRatioPct: number): number {
  if (childCount <= 1) return 1
  return 1 + (childCount - 1) * (additionalChildRatioPct / 100)
}

function getStageFirstChildAnnualCost(
  stageKey: AgeStageKey,
  expenses: AnnualExpensesMap
): number {
  switch (stageKey) {
    case 'stage_0_3':
      return expenses.milkDiaper + expenses.earlyCare
    case 'stage_3_6':
      return expenses.kindergarten
    case 'stage_6_12':
      return expenses.primary
    case 'stage_12_15':
      return expenses.middleSchool
    case 'stage_15_18':
      return expenses.highSchool
  }
}

function getStageEducationAnnualCost(
  stageKey: AgeStageKey,
  expenses: AnnualExpensesMap,
  cityTier: CityTierKey,
  parentingStyle: ParentingStyleKey
): number {
  if (stageKey === 'stage_0_3') {
    // Milk & diapers are basic care; early care / daycare is education-oriented
    return expenses.earlyCare
  }

  const itemKey: 'kindergarten' | 'primary' | 'middleSchool' | 'highSchool' =
    stageKey === 'stage_3_6'
      ? 'kindergarten'
      : stageKey === 'stage_6_12'
        ? 'primary'
        : stageKey === 'stage_12_15'
          ? 'middleSchool'
          : 'highSchool'

  const actual = expenses[itemKey]
  const moderatePreset = getPresetAnnualExpenses(cityTier, 'moderate')[itemKey]
  const styleRatio = STAGE_STYLE_EDUCATION_RATIO[parentingStyle][itemKey]

  // Up to moderate baseline, apply style ratio; any custom excess above moderate baseline
  // is largely discretionary enrichment / private tutoring / private tuition.
  if (actual <= moderatePreset) {
    return actual * styleRatio
  }
  const baseLivingPart = moderatePreset * (1 - STAGE_STYLE_EDUCATION_RATIO.moderate[itemKey])
  return Math.max(0, actual - baseLivingPart)
}

function computeHorizonCosts(
  childAge: number,
  annualInflationPct: number,
  multiplier: number,
  expenses: AnnualExpensesMap,
  cityTier: CityTierKey,
  parentingStyle: ParentingStyleKey
): {
  stages: StageCostBreakdown[]
  yearlySchedule: YearlyCostPoint[]
  presentTotalCost: number
  inflatedTotalCost: number
  educationPresentTotal: number
  educationInflatedTotal: number
  elapsedPresentReferenceCost: number
} {
  const g = annualInflationPct / 100
  let cumulativePresent = 0
  let cumulativeInflated = 0
  let totalEducationPresent = 0
  let totalEducationInflated = 0
  let elapsedReferenceTotal = 0

  const yearlySchedule: YearlyCostPoint[] = []

  const rawStages = AGE_STAGE_ORDER.map(stageKey => {
    const meta = AGE_STAGE_META[stageKey]
    const firstChildAnnualCost = getStageFirstChildAnnualCost(stageKey, expenses)
    const householdAnnualCost = firstChildAnnualCost * multiplier
    const eduAnnualFirstChild = getStageEducationAnnualCost(
      stageKey,
      expenses,
      cityTier,
      parentingStyle
    )
    const eduHouseholdAnnual = eduAnnualFirstChild * multiplier

    let remainingYears = 0
    let elapsedYears = 0
    let presentCost = 0
    let inflatedCost = 0
    let eduPresentCost = 0
    let eduInflatedCost = 0

    for (let age = meta.startAge; age < meta.endAge; age++) {
      if (age < childAge) {
        elapsedYears += 1
        elapsedReferenceTotal += householdAnnualCost
      } else {
        const yearsFromNow = age - childAge
        const factor = Math.pow(1 + g, yearsFromNow)
        const yearInflated = householdAnnualCost * factor
        remainingYears += 1
        presentCost += householdAnnualCost
        inflatedCost += yearInflated
        eduPresentCost += eduHouseholdAnnual
        eduInflatedCost += eduHouseholdAnnual * factor

        cumulativePresent += householdAnnualCost
        cumulativeInflated += yearInflated

        yearlySchedule.push({
          yearIndex: yearsFromNow + 1,
          age,
          stageKey,
          presentAnnualCost: round2(householdAnnualCost),
          inflatedAnnualCost: round2(yearInflated),
          cumulativePresentCost: round2(cumulativePresent),
          cumulativeInflatedCost: round2(cumulativeInflated),
        })
      }
    }

    totalEducationPresent += eduPresentCost
    totalEducationInflated += eduInflatedCost

    return {
      key: stageKey,
      startAge: meta.startAge,
      endAge: meta.endAge,
      durationYears: meta.durationYears,
      remainingYears,
      elapsedYears,
      firstChildAnnualCost: round2(firstChildAnnualCost),
      householdAnnualCost: round2(householdAnnualCost),
      presentCost: round2(presentCost),
      inflatedCost: round2(inflatedCost),
      isElapsed: remainingYears === 0,
      isPartiallyElapsed: remainingYears > 0 && elapsedYears > 0,
      educationPresentCost: round2(eduPresentCost),
      educationInflatedCost: round2(eduInflatedCost),
    }
  })

  const presentTotalCost = round2(rawStages.reduce((s, r) => s + r.presentCost, 0))
  const inflatedTotalCost = round2(rawStages.reduce((s, r) => s + r.inflatedCost, 0))

  const stages: StageCostBreakdown[] = rawStages.map(r => ({
    ...r,
    sharePct:
      inflatedTotalCost > 0
        ? round2((r.inflatedCost / inflatedTotalCost) * 100)
        : 0,
  }))

  return {
    stages,
    yearlySchedule,
    presentTotalCost,
    inflatedTotalCost,
    educationPresentTotal: round2(totalEducationPresent),
    educationInflatedTotal: round2(totalEducationInflated),
    elapsedPresentReferenceCost: round2(elapsedReferenceTotal),
  }
}

export function validateAndCalculateChildRaisingCost(
  input: ChildRaisingInput
): ChildRaisingResponse {
  if (!Number.isFinite(input.childCount) || !Number.isInteger(input.childCount)) {
    return { ok: false, error: 'invalid_child_count' }
  }
  if (input.childCount < 1 || input.childCount > MAX_CHILD_COUNT) {
    return { ok: false, error: 'child_count_out_of_range' }
  }

  if (!Number.isFinite(input.childAge) || !Number.isInteger(input.childAge)) {
    return { ok: false, error: 'invalid_child_age' }
  }
  if (input.childAge < 0 || input.childAge > MAX_CHILD_AGE) {
    return { ok: false, error: 'child_age_out_of_range' }
  }

  if (!Number.isFinite(input.annualInflationPct)) {
    return { ok: false, error: 'invalid_inflation' }
  }
  if (input.annualInflationPct < 0 || input.annualInflationPct > MAX_INFLATION_PCT) {
    return { ok: false, error: 'inflation_out_of_range' }
  }

  if (!Number.isFinite(input.additionalChildRatioPct)) {
    return { ok: false, error: 'invalid_marginal_ratio' }
  }
  if (
    input.additionalChildRatioPct < MIN_MARGINAL_RATIO_PCT ||
    input.additionalChildRatioPct > MAX_MARGINAL_RATIO_PCT
  ) {
    return { ok: false, error: 'marginal_ratio_out_of_range' }
  }

  for (const key of EXPENSE_ITEM_ORDER) {
    const val = input.annualExpenses[key]
    if (!Number.isFinite(val)) {
      return { ok: false, error: 'invalid_expense', errorField: key }
    }
    if (val < 0) {
      return { ok: false, error: 'negative_expense', errorField: key }
    }
    if (val > MAX_ANNUAL_EXPENSE) {
      return { ok: false, error: 'expense_too_large', errorField: key }
    }
  }

  const normalizedExpenses: AnnualExpensesMap = {
    milkDiaper: round2(input.annualExpenses.milkDiaper),
    earlyCare: round2(input.annualExpenses.earlyCare),
    kindergarten: round2(input.annualExpenses.kindergarten),
    primary: round2(input.annualExpenses.primary),
    middleSchool: round2(input.annualExpenses.middleSchool),
    highSchool: round2(input.annualExpenses.highSchool),
  }

  const presetExpenses = getPresetAnnualExpenses(input.cityTier, input.parentingStyle)
  const isCustomExpense = EXPENSE_ITEM_ORDER.some(
    key => Math.abs(normalizedExpenses[key] - presetExpenses[key]) > 0.01
  )

  const remainingYears = TARGET_AGE - input.childAge
  const remainingMonths = remainingYears * 12
  const effectiveMultiplier = getEffectiveMultiplier(
    input.childCount,
    input.additionalChildRatioPct
  )

  const horizon = computeHorizonCosts(
    input.childAge,
    input.annualInflationPct,
    effectiveMultiplier,
    normalizedExpenses,
    input.cityTier,
    input.parentingStyle
  )

  const fullHorizon =
    input.childAge === 0
      ? {
          presentTotalCost: horizon.presentTotalCost,
          inflatedTotalCost: horizon.inflatedTotalCost,
        }
      : computeHorizonCosts(
          0,
          input.annualInflationPct,
          effectiveMultiplier,
          normalizedExpenses,
          input.cityTier,
          input.parentingStyle
        )

  const inflationExtraCost = round2(horizon.inflatedTotalCost - horizon.presentTotalCost)
  const inflationIncreasePct =
    horizon.presentTotalCost > 0
      ? round2((inflationExtraCost / horizon.presentTotalCost) * 100)
      : 0

  const presentMonthlyAvg =
    remainingMonths > 0 ? round2(horizon.presentTotalCost / remainingMonths) : 0
  const inflatedMonthlyAvg =
    remainingMonths > 0 ? round2(horizon.inflatedTotalCost / remainingMonths) : 0

  const educationSharePct =
    horizon.inflatedTotalCost > 0
      ? round2((horizon.educationInflatedTotal / horizon.inflatedTotalCost) * 100)
      : 0

  const educationShareLevel: EducationShareLevel =
    educationSharePct >= 55 ? 'high' : educationSharePct >= 40 ? 'moderate' : 'low'

  const activeStages = horizon.stages.filter(s => s.remainingYears > 0)
  const peakTotalStage = activeStages.reduce((best, cur) =>
    cur.inflatedCost > best.inflatedCost ? cur : best
  )
  const peakAnnualStage = activeStages.reduce((best, cur) => {
    const curAvg = cur.inflatedCost / cur.remainingYears
    const bestAvg = best.inflatedCost / best.remainingYears
    return curAvg > bestAvg ? cur : best
  })

  // Marginal comparison for 1, 2, 3 children (and current childCount if > 3)
  const singleHorizon =
    input.childCount === 1
      ? horizon
      : computeHorizonCosts(
          input.childAge,
          input.annualInflationPct,
          1,
          normalizedExpenses,
          input.cityTier,
          input.parentingStyle
        )

  const singleChildPresentCost = singleHorizon.presentTotalCost
  const singleChildInflatedCost = singleHorizon.inflatedTotalCost
  const naiveMultiChildInflatedCost = round2(singleChildInflatedCost * input.childCount)
  const marginalSavingsTotal = round2(
    Math.max(0, naiveMultiChildInflatedCost - horizon.inflatedTotalCost)
  )

  const comparisonCounts = [1, 2, 3]
  if (input.childCount > 3) {
    comparisonCounts.push(input.childCount)
  }

  let prevCountInflated = 0
  const marginalComparison: MarginalChildComparisonRow[] = comparisonCounts.map(count => {
    const mul = getEffectiveMultiplier(count, input.additionalChildRatioPct)
    const presentTotal = round2(singleChildPresentCost * mul)
    const inflatedTotal = round2(singleChildInflatedCost * mul)
    const naiveInflated = round2(singleChildInflatedCost * count)
    const marginalAdded =
      count === 1 ? inflatedTotal : round2(inflatedTotal - prevCountInflated)
    prevCountInflated = inflatedTotal
    return {
      childCount: count,
      effectiveMultiplier: round2(mul),
      presentTotalCost: presentTotal,
      inflatedTotalCost: inflatedTotal,
      inflatedMonthlyAvg:
        remainingMonths > 0 ? round2(inflatedTotal / remainingMonths) : 0,
      naiveInflatedTotalCost: naiveInflated,
      marginalAddedCost: marginalAdded,
      cumulativeSavings: round2(Math.max(0, naiveInflated - inflatedTotal)),
    }
  })

  // City tier comparison (always compares reference tier presets under current style, count, age, inflation)
  const cityTierComparison: CityTierComparisonRow[] = CITY_TIER_ORDER.map(tier => {
    const tierExpenses = getPresetAnnualExpenses(tier, input.parentingStyle)
    const res = computeHorizonCosts(
      input.childAge,
      input.annualInflationPct,
      effectiveMultiplier,
      tierExpenses,
      tier,
      input.parentingStyle
    )
    return {
      cityTier: tier,
      presentTotalCost: res.presentTotalCost,
      inflatedTotalCost: res.inflatedTotalCost,
      inflatedMonthlyAvg:
        remainingMonths > 0 ? round2(res.inflatedTotalCost / remainingMonths) : 0,
      diffVsCurrentInflated: round2(res.inflatedTotalCost - horizon.inflatedTotalCost),
      isCurrent: tier === input.cityTier,
    }
  })

  return {
    ok: true,
    result: {
      childCount: input.childCount,
      childAge: input.childAge,
      remainingYears,
      remainingMonths,
      cityTier: input.cityTier,
      parentingStyle: input.parentingStyle,
      annualInflationPct: round2(input.annualInflationPct),
      additionalChildRatioPct: round2(input.additionalChildRatioPct),
      effectiveMultiplier: round2(effectiveMultiplier),
      isCustomExpense,
      annualExpenses: normalizedExpenses,
      presetExpenses,

      presentTotalCost: horizon.presentTotalCost,
      inflatedTotalCost: horizon.inflatedTotalCost,
      inflationExtraCost,
      inflationIncreasePct,
      presentMonthlyAvg,
      inflatedMonthlyAvg,

      fullHorizonPresentCost: fullHorizon.presentTotalCost,
      fullHorizonInflatedCost: fullHorizon.inflatedTotalCost,
      elapsedPresentReferenceCost: horizon.elapsedPresentReferenceCost,

      educationPresentTotal: horizon.educationPresentTotal,
      educationInflatedTotal: horizon.educationInflatedTotal,
      educationSharePct,
      educationShareLevel,

      peakTotalStageKey: peakTotalStage.key,
      peakTotalStageCost: peakTotalStage.inflatedCost,
      peakTotalStageSharePct: peakTotalStage.sharePct,
      peakAnnualStageKey: peakAnnualStage.key,
      peakAnnualStageCost: round2(
        peakAnnualStage.inflatedCost / Math.max(1, peakAnnualStage.remainingYears)
      ),

      singleChildInflatedCost,
      naiveMultiChildInflatedCost,
      marginalSavingsTotal,

      stages: horizon.stages,
      yearlySchedule: horizon.yearlySchedule,
      marginalComparison,
      cityTierComparison,
    },
  }
}

function parseFiniteNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (trimmed === '') return null
  const parsed = Number(trimmed)
  if (!Number.isFinite(parsed)) return NaN
  return parsed
}

export function parseAndCalculateChildRaisingCost(
  raw: ChildRaisingRawInput
): ChildRaisingResponse {
  const childCount = parseFiniteNumber(raw.childCount)
  if (childCount === null) return { ok: false, error: 'empty_child_count' }
  if (Number.isNaN(childCount) || !Number.isInteger(childCount)) {
    return { ok: false, error: 'invalid_child_count' }
  }

  const childAge = parseFiniteNumber(raw.childAge)
  if (childAge === null) return { ok: false, error: 'empty_child_age' }
  if (Number.isNaN(childAge) || !Number.isInteger(childAge)) {
    return { ok: false, error: 'invalid_child_age' }
  }

  const annualInflationPct = parseFiniteNumber(raw.annualInflationPct)
  if (annualInflationPct === null) return { ok: false, error: 'empty_inflation' }
  if (Number.isNaN(annualInflationPct)) return { ok: false, error: 'invalid_inflation' }

  const additionalChildRatioPct = parseFiniteNumber(raw.additionalChildRatioPct)
  if (additionalChildRatioPct === null) return { ok: false, error: 'empty_marginal_ratio' }
  if (Number.isNaN(additionalChildRatioPct)) {
    return { ok: false, error: 'invalid_marginal_ratio' }
  }

  const parsedExpenses = {} as AnnualExpensesMap
  for (const key of EXPENSE_ITEM_ORDER) {
    const val = parseFiniteNumber(raw.annualExpenses[key])
    if (val === null) {
      return { ok: false, error: 'empty_expense', errorField: key }
    }
    if (Number.isNaN(val)) {
      return { ok: false, error: 'invalid_expense', errorField: key }
    }
    parsedExpenses[key] = val
  }

  return validateAndCalculateChildRaisingCost({
    childCount,
    childAge,
    cityTier: raw.cityTier,
    parentingStyle: raw.parentingStyle,
    annualInflationPct,
    additionalChildRatioPct,
    annualExpenses: parsedExpenses,
  })
}
