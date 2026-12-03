export type EducationStageKey =
  | 'kindergarten'
  | 'primary'
  | 'secondary'
  | 'university'
  | 'abroad'

export type EducationTierKey = 'public' | 'private' | 'overseas'

export type AbroadTrackMode = 'undergrad_18' | 'grad_22'

export type EducationFundErrorCode =
  | 'empty_child_age'
  | 'invalid_child_age'
  | 'child_age_out_of_range'
  | 'no_stage_selected'
  | 'all_stages_passed'
  | 'empty_stage_cost'
  | 'invalid_stage_cost'
  | 'negative_stage_cost'
  | 'stage_cost_too_large'
  | 'empty_inflation'
  | 'invalid_inflation'
  | 'inflation_out_of_range'
  | 'empty_return_rate'
  | 'invalid_return_rate'
  | 'return_rate_out_of_range'
  | 'invalid_existing_savings'
  | 'negative_existing_savings'
  | 'existing_savings_too_large'
  | 'invalid_monthly_contribution'
  | 'negative_monthly_contribution'
  | 'monthly_contribution_too_large'

export interface EducationStageMeta {
  key: EducationStageKey
  startAge: number
  durationYears: number
}

export const EDUCATION_STAGE_META: Record<EducationStageKey, EducationStageMeta> = {
  kindergarten: { key: 'kindergarten', startAge: 3, durationYears: 3 },
  primary: { key: 'primary', startAge: 6, durationYears: 6 },
  secondary: { key: 'secondary', startAge: 12, durationYears: 6 },
  university: { key: 'university', startAge: 18, durationYears: 4 },
  abroad: { key: 'abroad', startAge: 18, durationYears: 4 },
}

export const EDUCATION_STAGE_ORDER: EducationStageKey[] = [
  'kindergarten',
  'primary',
  'secondary',
  'university',
  'abroad',
]

export const TIER_ANNUAL_COSTS: Record<
  EducationTierKey,
  Record<EducationStageKey, number>
> = {
  public: {
    kindergarten: 8_000,
    primary: 3_000,
    secondary: 6_000,
    university: 20_000,
    abroad: 350_000,
  },
  private: {
    kindergarten: 45_000,
    primary: 65_000,
    secondary: 90_000,
    university: 70_000,
    abroad: 400_000,
  },
  overseas: {
    kindergarten: 90_000,
    primary: 150_000,
    secondary: 220_000,
    university: 350_000,
    abroad: 420_000,
  },
}

export interface EducationScenarioPreset {
  id: string
  childAge: number
  selectedStages: EducationStageKey[]
  tier: EducationTierKey
  abroadMode: AbroadTrackMode
  tuitionInflationPct: number
  existingSavings: number
  annualReturnPct: number
  monthlyContribution: number
}

export const EDUCATION_SCENARIO_PRESETS: EducationScenarioPreset[] = [
  {
    id: 'age3_public_uni',
    childAge: 3,
    selectedStages: ['university'],
    tier: 'public',
    abroadMode: 'undergrad_18',
    tuitionInflationPct: 3.5,
    existingSavings: 20_000,
    annualReturnPct: 4.5,
    monthlyContribution: 600,
  },
  {
    id: 'age0_abroad',
    childAge: 0,
    selectedStages: ['abroad'],
    tier: 'overseas',
    abroadMode: 'undergrad_18',
    tuitionInflationPct: 5,
    existingSavings: 100_000,
    annualReturnPct: 5.5,
    monthlyContribution: 5_000,
  },
  {
    id: 'age0_full_public',
    childAge: 0,
    selectedStages: ['kindergarten', 'primary', 'secondary', 'university'],
    tier: 'public',
    abroadMode: 'grad_22',
    tuitionInflationPct: 3.5,
    existingSavings: 30_000,
    annualReturnPct: 4.5,
    monthlyContribution: 1_200,
  },
  {
    id: 'age15_urgent_uni',
    childAge: 15,
    selectedStages: ['university'],
    tier: 'public',
    abroadMode: 'undergrad_18',
    tuitionInflationPct: 3.5,
    existingSavings: 30_000,
    annualReturnPct: 3.5,
    monthlyContribution: 1_500,
  },
]

export const MAX_CHILD_AGE = 25
export const MAX_STAGE_COST = 100_000_000
export const MAX_INFLATION_PCT = 30
export const MAX_RETURN_PCT = 50
export const MAX_SAVINGS_AMOUNT = 1_000_000_000
export const MAX_MONTHLY_CONTRIBUTION = 100_000_000
const MAX_REACH_SEARCH_YEARS = 50

export interface EducationFundInput {
  childAge: number
  selectedStages: EducationStageKey[]
  abroadMode: AbroadTrackMode
  stageAnnualCosts: Record<EducationStageKey, number>
  tuitionInflationPct: number
  existingSavings: number
  annualReturnPct: number
  monthlyContribution: number
}

export interface EducationFundRawInput {
  childAge: string
  selectedStages: EducationStageKey[]
  abroadMode: AbroadTrackMode
  stageAnnualCosts: Record<EducationStageKey, string>
  tuitionInflationPct: string
  existingSavings: string
  annualReturnPct: string
  monthlyContribution: string
}

export interface StageDemandBreakdown {
  key: EducationStageKey
  startAge: number
  endAge: number
  durationYears: number
  effectiveStartAge: number
  remainingYears: number
  yearsUntilEntry: number
  currentAnnualCost: number
  entryYearAnnualCost: number
  presentTotalCost: number
  inflatedTotalCost: number
  sharePct: number
  isPartiallyElapsed: boolean
  isFullyElapsed: boolean
}

export interface YearlyProjectionPoint {
  year: number
  age: number
  annualContribution: number
  annualInvestmentReturn: number
  cumulativePrincipal: number
  cumulativeSavings: number
  recommendedCumulativeSavings: number
  targetDemand: number
  fundingGap: number
  progressPct: number
}

export type PlanningConclusionLevel =
  | 'already_covered'
  | 'on_track'
  | 'minor_gap'
  | 'major_gap'
  | 'short_horizon_gap'

export interface CompoundComparison {
  delayYears: number
  delayedStartAge: number
  delayedMonthlyRequired: number | null
  extraMonthlyRequired: number | null
  currentTotalPrincipal: number
  delayedTotalPrincipal: number | null
  extraPrincipalCost: number | null
}

export interface EducationFundResult {
  childAge: number
  targetAge: number
  yearsToTarget: number
  monthsToTarget: number
  tuitionInflationPct: number
  annualReturnPct: number
  existingSavings: number
  monthlyContribution: number
  stages: StageDemandBreakdown[]
  totalPresentCost: number
  totalEducationDemand: number
  inflationImpact: number
  currentStaticGap: number
  projectedExistingAtTarget: number
  projectedSavingsAtTarget: number
  fundingGapAtTarget: number
  surplusAtTarget: number
  recommendedMonthlyContribution: number | null
  monthlyDifference: number | null
  alreadyCoveredImmediately: boolean
  alreadyCoveredByExistingGrowth: boolean
  isShortHorizon: boolean
  isTargetMetOnTime: boolean
  targetReachedAge: number | null
  targetReachedMonths: number | null
  yearsAfterTargetToReach: number | null
  conclusionLevel: PlanningConclusionLevel
  yearlySeries: YearlyProjectionPoint[]
  compoundComparison: CompoundComparison | null
}

export interface EducationFundSuccess {
  ok: true
  result: EducationFundResult
}

export interface EducationFundFailure {
  ok: false
  error: EducationFundErrorCode
  errorStage?: EducationStageKey
}

export type EducationFundResponse = EducationFundSuccess | EducationFundFailure

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

function parseFiniteNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (trimmed === '') return null
  const parsed = Number(trimmed)
  if (!Number.isFinite(parsed)) return NaN
  return parsed
}

export function getStageTiming(
  key: EducationStageKey,
  abroadMode: AbroadTrackMode
): { startAge: number; durationYears: number } {
  if (key === 'abroad') {
    return abroadMode === 'grad_22'
      ? { startAge: 22, durationYears: 2 }
      : { startAge: 18, durationYears: 4 }
  }
  const meta = EDUCATION_STAGE_META[key]
  return { startAge: meta.startAge, durationYears: meta.durationYears }
}

function futureValue(
  principal: number,
  monthlyDeposit: number,
  annualRatePct: number,
  months: number
): number {
  if (months <= 0) return principal
  const r = annualRatePct / 100
  if (r === 0) {
    return principal + monthlyDeposit * months
  }
  const rm = r / 12
  const factor = Math.pow(1 + rm, months)
  return principal * factor + monthlyDeposit * ((factor - 1) / rm)
}

function solveMonthlyDeposit(
  target: number,
  principal: number,
  annualRatePct: number,
  months: number
): number {
  if (months <= 0) return 0
  const fvPrincipal = futureValue(principal, 0, annualRatePct, months)
  const gap = target - fvPrincipal
  if (gap <= 0) return 0
  const r = annualRatePct / 100
  if (r === 0) {
    return gap / months
  }
  const rm = r / 12
  const annuityFactor = (Math.pow(1 + rm, months) - 1) / rm
  return gap / annuityFactor
}

export function validateAndCalculateEducationFund(
  input: EducationFundInput
): EducationFundResponse {
  if (!Number.isFinite(input.childAge) || !Number.isInteger(input.childAge)) {
    return { ok: false, error: 'invalid_child_age' }
  }
  if (input.childAge < 0 || input.childAge > MAX_CHILD_AGE) {
    return { ok: false, error: 'child_age_out_of_range' }
  }

  const selectedSet = new Set(input.selectedStages)
  const orderedSelected = EDUCATION_STAGE_ORDER.filter(k => selectedSet.has(k))
  if (orderedSelected.length === 0) {
    return { ok: false, error: 'no_stage_selected' }
  }

  for (const key of orderedSelected) {
    const cost = input.stageAnnualCosts[key]
    if (!Number.isFinite(cost)) {
      return { ok: false, error: 'invalid_stage_cost', errorStage: key }
    }
    if (cost < 0) {
      return { ok: false, error: 'negative_stage_cost', errorStage: key }
    }
    if (cost > MAX_STAGE_COST) {
      return { ok: false, error: 'stage_cost_too_large', errorStage: key }
    }
  }

  if (!Number.isFinite(input.tuitionInflationPct)) {
    return { ok: false, error: 'invalid_inflation' }
  }
  if (input.tuitionInflationPct < 0 || input.tuitionInflationPct > MAX_INFLATION_PCT) {
    return { ok: false, error: 'inflation_out_of_range' }
  }

  if (!Number.isFinite(input.annualReturnPct)) {
    return { ok: false, error: 'invalid_return_rate' }
  }
  if (input.annualReturnPct < 0 || input.annualReturnPct > MAX_RETURN_PCT) {
    return { ok: false, error: 'return_rate_out_of_range' }
  }

  if (!Number.isFinite(input.existingSavings)) {
    return { ok: false, error: 'invalid_existing_savings' }
  }
  if (input.existingSavings < 0) {
    return { ok: false, error: 'negative_existing_savings' }
  }
  if (input.existingSavings > MAX_SAVINGS_AMOUNT) {
    return { ok: false, error: 'existing_savings_too_large' }
  }

  if (!Number.isFinite(input.monthlyContribution)) {
    return { ok: false, error: 'invalid_monthly_contribution' }
  }
  if (input.monthlyContribution < 0) {
    return { ok: false, error: 'negative_monthly_contribution' }
  }
  if (input.monthlyContribution > MAX_MONTHLY_CONTRIBUTION) {
    return { ok: false, error: 'monthly_contribution_too_large' }
  }

  const g = input.tuitionInflationPct / 100
  const rawStages = orderedSelected.map(key => {
    const timing = getStageTiming(key, input.abroadMode)
    const startAge = timing.startAge
    const endAge = startAge + timing.durationYears - 1
    const annualCost = input.stageAnnualCosts[key]

    let remainingYears = 0
    let inflatedTotal = 0
    let firstUpcomingAge: number | null = null
    let entryYearAnnualCost = 0

    for (let k = 0; k < timing.durationYears; k++) {
      const academicAge = startAge + k
      if (academicAge >= input.childAge) {
        const yearsAway = academicAge - input.childAge
        const yearCost = annualCost * Math.pow(1 + g, yearsAway)
        if (firstUpcomingAge === null) {
          firstUpcomingAge = academicAge
          entryYearAnnualCost = yearCost
        }
        remainingYears += 1
        inflatedTotal += yearCost
      }
    }

    const effectiveStartAge = firstUpcomingAge ?? startAge
    const yearsUntilEntry = Math.max(0, effectiveStartAge - input.childAge)
    const presentTotalCost = annualCost * remainingYears

    return {
      key,
      startAge,
      endAge,
      durationYears: timing.durationYears,
      effectiveStartAge,
      remainingYears,
      yearsUntilEntry,
      currentAnnualCost: round2(annualCost),
      entryYearAnnualCost: round2(entryYearAnnualCost),
      presentTotalCost: round2(presentTotalCost),
      inflatedTotalCost: round2(inflatedTotal),
      isPartiallyElapsed: remainingYears > 0 && remainingYears < timing.durationYears,
      isFullyElapsed: remainingYears === 0,
    }
  })

  const upcomingStages = rawStages.filter(s => !s.isFullyElapsed)
  if (upcomingStages.length === 0) {
    return { ok: false, error: 'all_stages_passed' }
  }

  const totalPresentCost = round2(
    rawStages.reduce((sum, s) => sum + s.presentTotalCost, 0)
  )
  const totalEducationDemand = round2(
    rawStages.reduce((sum, s) => sum + s.inflatedTotalCost, 0)
  )
  const inflationImpact = round2(totalEducationDemand - totalPresentCost)

  const stages: StageDemandBreakdown[] = rawStages.map(s => ({
    ...s,
    sharePct:
      totalEducationDemand > 0
        ? round2((s.inflatedTotalCost / totalEducationDemand) * 100)
        : 0,
  }))

  // Target age: latest upcoming stage start age (at least childAge + 1 if remaining > 1 year, else childAge)
  const maxUpcomingStartAge = Math.max(...upcomingStages.map(s => s.effectiveStartAge))
  const maxUpcomingEndAge = Math.max(...upcomingStages.map(s => s.endAge))
  const targetAge =
    maxUpcomingStartAge > input.childAge
      ? maxUpcomingStartAge
      : maxUpcomingEndAge > input.childAge
        ? maxUpcomingEndAge
        : input.childAge

  const yearsToTarget = Math.max(0, targetAge - input.childAge)
  const monthsToTarget = yearsToTarget * 12

  const existingSavings = round2(input.existingSavings)
  const monthlyContribution = round2(input.monthlyContribution)

  const projectedExistingAtTarget = round2(
    futureValue(existingSavings, 0, input.annualReturnPct, monthsToTarget)
  )
  const projectedSavingsAtTarget = round2(
    futureValue(existingSavings, monthlyContribution, input.annualReturnPct, monthsToTarget)
  )

  const currentStaticGap = round2(Math.max(0, totalEducationDemand - existingSavings))
  const rawGapAtTarget = round2(totalEducationDemand - projectedSavingsAtTarget)
  const fundingGapAtTarget = round2(Math.max(0, rawGapAtTarget))
  const surplusAtTarget = round2(Math.max(0, -rawGapAtTarget))

  const alreadyCoveredImmediately = existingSavings >= totalEducationDemand
  const alreadyCoveredByExistingGrowth =
    projectedExistingAtTarget >= totalEducationDemand

  const recommendedMonthlyContribution =
    monthsToTarget === 0
      ? alreadyCoveredImmediately
        ? 0
        : null
      : round2(
          solveMonthlyDeposit(
            totalEducationDemand,
            existingSavings,
            input.annualReturnPct,
            monthsToTarget
          )
        )

  const monthlyDifference =
    recommendedMonthlyContribution === null
      ? null
      : round2(recommendedMonthlyContribution - monthlyContribution)

  // Determine exact month & age when current plan reaches totalEducationDemand
  let targetReachedMonths: number | null = null
  if (alreadyCoveredImmediately) {
    targetReachedMonths = 0
  } else {
    const maxMonths = MAX_REACH_SEARCH_YEARS * 12
    const rm = input.annualReturnPct / 100 / 12
    let bal = existingSavings
    for (let m = 1; m <= maxMonths; m++) {
      bal = bal * (1 + rm) + monthlyContribution
      if (bal + 0.005 >= totalEducationDemand) {
        targetReachedMonths = m
        break
      }
    }
  }

  const targetReachedAge =
    targetReachedMonths === null
      ? null
      : round2(input.childAge + targetReachedMonths / 12)

  const isTargetMetOnTime = fundingGapAtTarget <= 0.01
  const yearsAfterTargetToReach =
    targetReachedAge !== null && targetReachedAge > targetAge
      ? round2(targetReachedAge - targetAge)
      : null

  const earliestYearsUntilEntry = Math.min(...upcomingStages.map(s => s.yearsUntilEntry))
  const isShortHorizon = yearsToTarget <= 5 || earliestYearsUntilEntry <= 5

  let conclusionLevel: PlanningConclusionLevel
  if (alreadyCoveredImmediately || alreadyCoveredByExistingGrowth) {
    conclusionLevel = 'already_covered'
  } else if (isTargetMetOnTime) {
    conclusionLevel = 'on_track'
  } else if (isShortHorizon) {
    conclusionLevel = 'short_horizon_gap'
  } else if (
    totalEducationDemand > 0 &&
    fundingGapAtTarget / totalEducationDemand <= 0.2
  ) {
    conclusionLevel = 'minor_gap'
  } else {
    conclusionLevel = 'major_gap'
  }

  // Yearly projection series from Year 0 (childAge) up to targetAge (or at least 1 year)
  const chartYears = Math.max(1, yearsToTarget)
  const recMonthly = recommendedMonthlyContribution ?? 0
  const rm = input.annualReturnPct / 100 / 12

  const yearlySeries: YearlyProjectionPoint[] = [
    {
      year: 0,
      age: input.childAge,
      annualContribution: 0,
      annualInvestmentReturn: 0,
      cumulativePrincipal: existingSavings,
      cumulativeSavings: existingSavings,
      recommendedCumulativeSavings: existingSavings,
      targetDemand: totalEducationDemand,
      fundingGap: round2(Math.max(0, totalEducationDemand - existingSavings)),
      progressPct:
        totalEducationDemand > 0
          ? round2(Math.min(100, (existingSavings / totalEducationDemand) * 100))
          : 100,
    },
  ]

  let currBal = existingSavings
  let recBal = existingSavings
  let cumPrincipal = existingSavings

  for (let y = 1; y <= chartYears; y++) {
    const startBal = currBal
    let yearContrib = 0
    for (let m = 0; m < 12; m++) {
      currBal = currBal * (1 + rm) + monthlyContribution
      recBal = recBal * (1 + rm) + recMonthly
      yearContrib += monthlyContribution
    }
    cumPrincipal += yearContrib
    const yearReturn = currBal - startBal - yearContrib
    const roundedBal = round2(currBal)
    const gap = round2(Math.max(0, totalEducationDemand - roundedBal))

    yearlySeries.push({
      year: y,
      age: input.childAge + y,
      annualContribution: round2(yearContrib),
      annualInvestmentReturn: round2(yearReturn),
      cumulativePrincipal: round2(cumPrincipal),
      cumulativeSavings: roundedBal,
      recommendedCumulativeSavings: round2(recBal),
      targetDemand: totalEducationDemand,
      fundingGap: gap,
      progressPct:
        totalEducationDemand > 0
          ? round2(Math.min(100, (roundedBal / totalEducationDemand) * 100))
          : 100,
    })
  }

  // Compounding comparison: starting now vs delaying 3 years (if yearsToTarget >= 5 and recommendedMonthlyContribution > 0)
  let compoundComparison: CompoundComparison | null = null
  if (
    yearsToTarget >= 5 &&
    recommendedMonthlyContribution !== null &&
    recommendedMonthlyContribution > 0
  ) {
    const delayYears = yearsToTarget >= 8 ? 3 : 2
    const delayedMonths = (yearsToTarget - delayYears) * 12
    const delayedMonthly = round2(
      solveMonthlyDeposit(
        totalEducationDemand,
        existingSavings,
        input.annualReturnPct,
        delayedMonths
      )
    )
    const currentTotalPrincipal = round2(
      existingSavings + recommendedMonthlyContribution * monthsToTarget
    )
    const delayedTotalPrincipal = round2(
      existingSavings + delayedMonthly * delayedMonths
    )
    compoundComparison = {
      delayYears,
      delayedStartAge: input.childAge + delayYears,
      delayedMonthlyRequired: delayedMonthly,
      extraMonthlyRequired: round2(delayedMonthly - recommendedMonthlyContribution),
      currentTotalPrincipal,
      delayedTotalPrincipal,
      extraPrincipalCost: round2(delayedTotalPrincipal - currentTotalPrincipal),
    }
  }

  return {
    ok: true,
    result: {
      childAge: input.childAge,
      targetAge,
      yearsToTarget,
      monthsToTarget,
      tuitionInflationPct: round2(input.tuitionInflationPct),
      annualReturnPct: round2(input.annualReturnPct),
      existingSavings,
      monthlyContribution,
      stages,
      totalPresentCost,
      totalEducationDemand,
      inflationImpact,
      currentStaticGap,
      projectedExistingAtTarget,
      projectedSavingsAtTarget,
      fundingGapAtTarget,
      surplusAtTarget,
      recommendedMonthlyContribution,
      monthlyDifference,
      alreadyCoveredImmediately,
      alreadyCoveredByExistingGrowth,
      isShortHorizon,
      isTargetMetOnTime,
      targetReachedAge,
      targetReachedMonths,
      yearsAfterTargetToReach,
      conclusionLevel,
      yearlySeries,
      compoundComparison,
    },
  }
}

export function parseAndCalculateEducationFund(
  raw: EducationFundRawInput
): EducationFundResponse {
  const ageParsed = parseFiniteNumber(raw.childAge)
  if (ageParsed === null) {
    return { ok: false, error: 'empty_child_age' }
  }
  if (Number.isNaN(ageParsed)) {
    return { ok: false, error: 'invalid_child_age' }
  }

  const stageAnnualCosts = {} as Record<EducationStageKey, number>
  const selectedSet = new Set(raw.selectedStages)
  for (const key of EDUCATION_STAGE_ORDER) {
    const parsed = parseFiniteNumber(raw.stageAnnualCosts[key] ?? '')
    if (selectedSet.has(key)) {
      if (parsed === null) {
        return { ok: false, error: 'empty_stage_cost', errorStage: key }
      }
      if (Number.isNaN(parsed)) {
        return { ok: false, error: 'invalid_stage_cost', errorStage: key }
      }
      stageAnnualCosts[key] = parsed
    } else {
      stageAnnualCosts[key] = parsed === null || Number.isNaN(parsed) ? 0 : parsed
    }
  }

  const inflationParsed = parseFiniteNumber(raw.tuitionInflationPct)
  if (inflationParsed === null) {
    return { ok: false, error: 'empty_inflation' }
  }
  if (Number.isNaN(inflationParsed)) {
    return { ok: false, error: 'invalid_inflation' }
  }

  const returnParsed = parseFiniteNumber(raw.annualReturnPct)
  if (returnParsed === null) {
    return { ok: false, error: 'empty_return_rate' }
  }
  if (Number.isNaN(returnParsed)) {
    return { ok: false, error: 'invalid_return_rate' }
  }

  const existingParsed = parseFiniteNumber(raw.existingSavings)
  const existingSavings = existingParsed === null ? 0 : existingParsed
  if (Number.isNaN(existingSavings)) {
    return { ok: false, error: 'invalid_existing_savings' }
  }

  const monthlyParsed = parseFiniteNumber(raw.monthlyContribution)
  const monthlyContribution = monthlyParsed === null ? 0 : monthlyParsed
  if (Number.isNaN(monthlyContribution)) {
    return { ok: false, error: 'invalid_monthly_contribution' }
  }

  return validateAndCalculateEducationFund({
    childAge: ageParsed,
    selectedStages: raw.selectedStages,
    abroadMode: raw.abroadMode,
    stageAnnualCosts,
    tuitionInflationPct: inflationParsed,
    existingSavings,
    annualReturnPct: returnParsed,
    monthlyContribution,
  })
}
