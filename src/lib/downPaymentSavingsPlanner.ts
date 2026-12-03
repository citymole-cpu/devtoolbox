export type DownPaymentTargetMode = 'ratio' | 'amount'

export type DownPaymentConclusionLevel =
  | 'already_covered'
  | 'on_track'
  | 'behind_horizon'
  | 'too_long'
  | 'unreachable'

export type DownPaymentPlannerErrorCode =
  | 'empty_house_price'
  | 'invalid_house_price'
  | 'non_positive_house_price'
  | 'house_price_out_of_range'
  | 'empty_down_payment_ratio'
  | 'invalid_down_payment_ratio'
  | 'down_payment_ratio_out_of_range'
  | 'empty_custom_down_payment'
  | 'invalid_custom_down_payment'
  | 'negative_custom_down_payment'
  | 'custom_down_payment_out_of_range'
  | 'invalid_closing_fee_rate'
  | 'closing_fee_rate_out_of_range'
  | 'invalid_existing_savings'
  | 'negative_existing_savings'
  | 'existing_savings_out_of_range'
  | 'invalid_monthly_savings'
  | 'negative_monthly_savings'
  | 'monthly_savings_out_of_range'
  | 'invalid_annual_return'
  | 'annual_return_out_of_range'
  | 'invalid_target_years'
  | 'target_years_out_of_range'

export interface DownPaymentPreset {
  id: string
  targetMode: DownPaymentTargetMode
  housePrice: number
  downPaymentRatioPct: number
  customDownPaymentAmount: number
  closingFeeRatePct: number
  existingSavings: number
  monthlySavings: number
  annualReturnPct: number
  targetYears: string
}

export const DOWN_PAYMENT_PRESETS: DownPaymentPreset[] = [
  {
    id: 'starter_300w_30pct',
    targetMode: 'ratio',
    housePrice: 3_000_000,
    downPaymentRatioPct: 30,
    customDownPaymentAmount: 900_000,
    closingFeeRatePct: 1.5,
    existingSavings: 200_000,
    monthlySavings: 8_000,
    annualReturnPct: 2.5,
    targetYears: '',
  },
  {
    id: 'first_home_150w_20pct',
    targetMode: 'ratio',
    housePrice: 1_500_000,
    downPaymentRatioPct: 20,
    customDownPaymentAmount: 300_000,
    closingFeeRatePct: 1.0,
    existingSavings: 100_000,
    monthlySavings: 6_000,
    annualReturnPct: 2.5,
    targetYears: '3',
  },
  {
    id: 'two_year_sprint_500w',
    targetMode: 'ratio',
    housePrice: 5_000_000,
    downPaymentRatioPct: 30,
    customDownPaymentAmount: 1_500_000,
    closingFeeRatePct: 1.5,
    existingSavings: 800_000,
    monthlySavings: 18_000,
    annualReturnPct: 3.0,
    targetYears: '2',
  },
  {
    id: 'upgrade_400w_40pct',
    targetMode: 'ratio',
    housePrice: 4_000_000,
    downPaymentRatioPct: 40,
    customDownPaymentAmount: 1_600_000,
    closingFeeRatePct: 2.0,
    existingSavings: 600_000,
    monthlySavings: 15_000,
    annualReturnPct: 3.0,
    targetYears: '5',
  },
]

export const MAX_HOUSE_PRICE = 1_000_000_000
export const MAX_SAVINGS_AMOUNT = 1_000_000_000
export const MAX_MONTHLY_SAVINGS = 100_000_000
export const MAX_ANNUAL_RETURN_PCT = 50
export const MAX_CLOSING_FEE_RATE_PCT = 20
export const MAX_TARGET_YEARS = 50
export const MAX_SIMULATION_MONTHS = 1200 // 100 years cap
export const LONG_HORIZON_MONTHS_THRESHOLD = 60 // 5 years

export interface DownPaymentPlannerRawInput {
  targetMode: DownPaymentTargetMode
  housePrice: string
  downPaymentRatioPct: string
  customDownPaymentAmount: string
  closingFeeRatePct: string
  existingSavings: string
  monthlySavings: string
  annualReturnPct: string
  targetYears: string
}

export interface DownPaymentPlannerInput {
  targetMode: DownPaymentTargetMode
  housePrice: number
  downPaymentRatioPct: number
  customDownPaymentAmount: number
  closingFeeRatePct: number
  existingSavings: number
  monthlySavings: number
  annualReturnPct: number
  targetYears: number | null
}

export interface RatioComparisonRow {
  ratioPct: number
  baseDownPayment: number
  estimatedClosingFees: number
  totalTarget: number
  fundingGap: number
  monthsToReach: number | null
  yearsPart: number | null
  monthsPart: number | null
  requiredMonthlyForHorizon: number | null
  isCurrentRatio: boolean
}

export interface YearlySavingsPoint {
  year: number
  annualDeposit: number
  annualReturn: number
  cumulativePrincipal: number
  cumulativeSavings: number
  recommendedCumulativeSavings: number | null
  targetLine: number
  remainingGap: number
  progressPct: number
}

export interface DownPaymentPlannerResult {
  targetMode: DownPaymentTargetMode
  housePrice: number
  downPaymentRatioPct: number
  effectiveRatioPct: number | null
  closingFeeRatePct: number
  baseDownPayment: number
  estimatedClosingFees: number
  totalTargetAmount: number
  existingSavings: number
  fundingGap: number
  surplusAmount: number
  alreadyCovered: boolean
  monthlySavings: number
  annualReturnPct: number
  monthsToReach: number | null
  reachYearsPart: number | null
  reachMonthsPart: number | null
  targetYears: number | null
  targetHorizonMonths: number | null
  requiredMonthlyForTarget: number | null
  monthlyDiffToTarget: number | null
  projectedBalanceAtHorizon: number | null
  horizonGap: number | null
  horizonSurplus: number | null
  alreadyCoveredByGrowthInHorizon: boolean
  isLongHorizon: boolean
  housePriceGrowthRiskExtra: number | null
  recommendedRenovationReserve: number
  conclusionLevel: DownPaymentConclusionLevel
  ratioComparisons: RatioComparisonRow[]
  yearlySeries: YearlySavingsPoint[]
}

export type DownPaymentPlannerOutcome =
  | { ok: true; data: DownPaymentPlannerResult }
  | { ok: false; errors: DownPaymentPlannerErrorCode[] }

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

function parseOptionalNumber(raw: string, fallback: number): number {
  const trimmed = raw.trim()
  if (!trimmed) return fallback
  return Number(trimmed)
}

/**
 * Simulate month-by-month accumulation with end-of-month deposits and monthly compounding.
 * Returns null if targetAmount is not reached within MAX_SIMULATION_MONTHS.
 */
export function simulateMonthsToReach(
  existingSavings: number,
  monthlySavings: number,
  annualReturnPct: number,
  targetAmount: number
): number | null {
  if (existingSavings >= targetAmount - 1e-6) {
    return 0
  }
  const monthlyRate = annualReturnPct / 100 / 12
  if (monthlySavings <= 0 && (monthlyRate <= 0 || existingSavings <= 0)) {
    return null
  }

  let balance = existingSavings
  for (let m = 1; m <= MAX_SIMULATION_MONTHS; m++) {
    balance = balance * (1 + monthlyRate) + monthlySavings
    if (balance >= targetAmount - 1e-6) {
      return m
    }
  }
  return null
}

/**
 * Compute future balance after a fixed number of months under monthly compounding.
 */
export function projectBalanceAfterMonths(
  existingSavings: number,
  monthlySavings: number,
  annualReturnPct: number,
  months: number
): number {
  if (months <= 0) return round2(existingSavings)
  const monthlyRate = annualReturnPct / 100 / 12
  if (monthlyRate === 0) {
    return round2(existingSavings + monthlySavings * months)
  }
  const factor = Math.pow(1 + monthlyRate, months)
  const balance =
    existingSavings * factor + monthlySavings * ((factor - 1) / monthlyRate)
  return round2(balance)
}

/**
 * Reverse-solve required monthly savings to reach targetAmount in targetMonths.
 */
export function calculateRequiredMonthlySavings(
  existingSavings: number,
  annualReturnPct: number,
  targetAmount: number,
  targetMonths: number
): { requiredMonthly: number; alreadyCoveredByGrowth: boolean } {
  if (existingSavings >= targetAmount - 1e-6) {
    return { requiredMonthly: 0, alreadyCoveredByGrowth: true }
  }
  if (targetMonths <= 0) {
    return {
      requiredMonthly: round2(Math.max(0, targetAmount - existingSavings)),
      alreadyCoveredByGrowth: false,
    }
  }
  const monthlyRate = annualReturnPct / 100 / 12
  if (monthlyRate === 0) {
    const gap = Math.max(0, targetAmount - existingSavings)
    return {
      requiredMonthly: round2(gap / targetMonths),
      alreadyCoveredByGrowth: false,
    }
  }
  const factor = Math.pow(1 + monthlyRate, targetMonths)
  const fvExisting = existingSavings * factor
  if (fvExisting >= targetAmount - 1e-6) {
    return { requiredMonthly: 0, alreadyCoveredByGrowth: true }
  }
  const gap = targetAmount - fvExisting
  const required = (gap * monthlyRate) / (factor - 1)
  return {
    requiredMonthly: round2(Math.max(0, required)),
    alreadyCoveredByGrowth: false,
  }
}

export function parseAndValidateDownPaymentInput(
  raw: DownPaymentPlannerRawInput
):
  | { ok: true; input: DownPaymentPlannerInput }
  | { ok: false; errors: DownPaymentPlannerErrorCode[] } {
  const errors: DownPaymentPlannerErrorCode[] = []

  const hpTrim = raw.housePrice.trim()
  let housePrice = 0
  if (raw.targetMode === 'ratio') {
    if (!hpTrim) {
      errors.push('empty_house_price')
    } else {
      housePrice = Number(hpTrim)
      if (!Number.isFinite(housePrice)) {
        errors.push('invalid_house_price')
      } else if (housePrice <= 0) {
        errors.push('non_positive_house_price')
      } else if (housePrice > MAX_HOUSE_PRICE) {
        errors.push('house_price_out_of_range')
      }
    }
  } else if (hpTrim) {
    housePrice = Number(hpTrim)
    if (!Number.isFinite(housePrice)) {
      errors.push('invalid_house_price')
    } else if (housePrice < 0) {
      errors.push('non_positive_house_price')
    } else if (housePrice > MAX_HOUSE_PRICE) {
      errors.push('house_price_out_of_range')
    }
  }

  let downPaymentRatioPct = 0
  if (raw.targetMode === 'ratio') {
    const ratioTrim = raw.downPaymentRatioPct.trim()
    if (!ratioTrim) {
      errors.push('empty_down_payment_ratio')
    } else {
      downPaymentRatioPct = Number(ratioTrim)
      if (!Number.isFinite(downPaymentRatioPct)) {
        errors.push('invalid_down_payment_ratio')
      } else if (downPaymentRatioPct < 0 || downPaymentRatioPct > 100) {
        errors.push('down_payment_ratio_out_of_range')
      }
    }
  }

  let customDownPaymentAmount = 0
  if (raw.targetMode === 'amount') {
    const amtTrim = raw.customDownPaymentAmount.trim()
    if (!amtTrim) {
      errors.push('empty_custom_down_payment')
    } else {
      customDownPaymentAmount = Number(amtTrim)
      if (!Number.isFinite(customDownPaymentAmount)) {
        errors.push('invalid_custom_down_payment')
      } else if (customDownPaymentAmount < 0) {
        errors.push('negative_custom_down_payment')
      } else if (customDownPaymentAmount > MAX_SAVINGS_AMOUNT) {
        errors.push('custom_down_payment_out_of_range')
      }
    }
  }

  const closingFeeRatePct = parseOptionalNumber(raw.closingFeeRatePct, 0)
  if (!Number.isFinite(closingFeeRatePct)) {
    errors.push('invalid_closing_fee_rate')
  } else if (
    closingFeeRatePct < 0 ||
    closingFeeRatePct > MAX_CLOSING_FEE_RATE_PCT
  ) {
    errors.push('closing_fee_rate_out_of_range')
  }

  const existingSavings = parseOptionalNumber(raw.existingSavings, 0)
  if (!Number.isFinite(existingSavings)) {
    errors.push('invalid_existing_savings')
  } else if (existingSavings < 0) {
    errors.push('negative_existing_savings')
  } else if (existingSavings > MAX_SAVINGS_AMOUNT) {
    errors.push('existing_savings_out_of_range')
  }

  const monthlySavings = parseOptionalNumber(raw.monthlySavings, 0)
  if (!Number.isFinite(monthlySavings)) {
    errors.push('invalid_monthly_savings')
  } else if (monthlySavings < 0) {
    errors.push('negative_monthly_savings')
  } else if (monthlySavings > MAX_MONTHLY_SAVINGS) {
    errors.push('monthly_savings_out_of_range')
  }

  const annualReturnPct = parseOptionalNumber(raw.annualReturnPct, 0)
  if (!Number.isFinite(annualReturnPct)) {
    errors.push('invalid_annual_return')
  } else if (annualReturnPct < 0 || annualReturnPct > MAX_ANNUAL_RETURN_PCT) {
    errors.push('annual_return_out_of_range')
  }

  let targetYears: number | null = null
  const targetYearsTrim = raw.targetYears.trim()
  if (targetYearsTrim) {
    const parsedTarget = Number(targetYearsTrim)
    if (!Number.isFinite(parsedTarget)) {
      errors.push('invalid_target_years')
    } else if (parsedTarget <= 0 || parsedTarget > MAX_TARGET_YEARS) {
      errors.push('target_years_out_of_range')
    } else {
      targetYears = parsedTarget
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors }
  }

  return {
    ok: true,
    input: {
      targetMode: raw.targetMode,
      housePrice,
      downPaymentRatioPct,
      customDownPaymentAmount,
      closingFeeRatePct,
      existingSavings,
      monthlySavings,
      annualReturnPct,
      targetYears,
    },
  }
}

export function calculateDownPaymentPlan(
  input: DownPaymentPlannerInput
): DownPaymentPlannerResult {
  const baseDownPayment =
    input.targetMode === 'ratio'
      ? round2(input.housePrice * (input.downPaymentRatioPct / 100))
      : round2(input.customDownPaymentAmount)

  const estimatedClosingFees =
    input.housePrice > 0
      ? round2(input.housePrice * (input.closingFeeRatePct / 100))
      : 0

  const totalTargetAmount = round2(baseDownPayment + estimatedClosingFees)
  const effectiveRatioPct =
    input.housePrice > 0
      ? round2((baseDownPayment / input.housePrice) * 100)
      : null

  const alreadyCovered = input.existingSavings >= totalTargetAmount - 1e-6
  const fundingGap = round2(Math.max(0, totalTargetAmount - input.existingSavings))
  const surplusAmount = round2(
    Math.max(0, input.existingSavings - totalTargetAmount)
  )

  const monthsToReach = simulateMonthsToReach(
    input.existingSavings,
    input.monthlySavings,
    input.annualReturnPct,
    totalTargetAmount
  )
  const reachYearsPart =
    monthsToReach === null ? null : Math.floor(monthsToReach / 12)
  const reachMonthsPart = monthsToReach === null ? null : monthsToReach % 12

  const targetHorizonMonths =
    input.targetYears !== null ? Math.max(1, Math.round(input.targetYears * 12)) : null

  let requiredMonthlyForTarget: number | null = null
  let monthlyDiffToTarget: number | null = null
  let projectedBalanceAtHorizon: number | null = null
  let horizonGap: number | null = null
  let horizonSurplus: number | null = null
  let alreadyCoveredByGrowthInHorizon = false

  if (targetHorizonMonths !== null) {
    const reverse = calculateRequiredMonthlySavings(
      input.existingSavings,
      input.annualReturnPct,
      totalTargetAmount,
      targetHorizonMonths
    )
    requiredMonthlyForTarget = reverse.requiredMonthly
    alreadyCoveredByGrowthInHorizon = reverse.alreadyCoveredByGrowth
    monthlyDiffToTarget = round2(requiredMonthlyForTarget - input.monthlySavings)
    projectedBalanceAtHorizon = projectBalanceAfterMonths(
      input.existingSavings,
      input.monthlySavings,
      input.annualReturnPct,
      targetHorizonMonths
    )
    horizonGap = round2(Math.max(0, totalTargetAmount - projectedBalanceAtHorizon))
    horizonSurplus = round2(
      Math.max(0, projectedBalanceAtHorizon - totalTargetAmount)
    )
  }

  const isLongHorizon =
    monthsToReach !== null && monthsToReach > LONG_HORIZON_MONTHS_THRESHOLD

  let conclusionLevel: DownPaymentConclusionLevel
  if (alreadyCovered) {
    conclusionLevel = 'already_covered'
  } else if (monthsToReach === null) {
    conclusionLevel = 'unreachable'
  } else if (isLongHorizon) {
    conclusionLevel = 'too_long'
  } else if (
    targetHorizonMonths !== null &&
    monthsToReach > targetHorizonMonths
  ) {
    conclusionLevel = 'behind_horizon'
  } else {
    conclusionLevel = 'on_track'
  }

  // Illustrative 3%/yr house price growth risk over reaching period (capped at 15 yrs)
  let housePriceGrowthRiskExtra: number | null = null
  if (
    !alreadyCovered &&
    input.housePrice > 0 &&
    monthsToReach !== null &&
    monthsToReach > 12
  ) {
    const yearsForRisk = Math.min(15, monthsToReach / 12)
    const ratioFraction =
      input.targetMode === 'ratio'
        ? input.downPaymentRatioPct / 100
        : baseDownPayment / input.housePrice
    const futureHousePrice = input.housePrice * Math.pow(1.03, yearsForRisk)
    const futureTarget =
      futureHousePrice * (ratioFraction + input.closingFeeRatePct / 100)
    housePriceGrowthRiskExtra = round2(Math.max(0, futureTarget - totalTargetAmount))
  }

  // Rough renovation & furnishing reserve (approx 8% of house price or 80,000 min when house price > 0)
  const recommendedRenovationReserve =
    input.housePrice > 0 ? round2(input.housePrice * 0.08) : 0

  // Comparison across 20% / 30% / 40% down payment ratios
  const ratioComparisons: RatioComparisonRow[] =
    input.housePrice > 0
      ? [20, 30, 40].map(ratio => {
          const base = round2(input.housePrice * (ratio / 100))
          const total = round2(base + estimatedClosingFees)
          const gap = round2(Math.max(0, total - input.existingSavings))
          const m = simulateMonthsToReach(
            input.existingSavings,
            input.monthlySavings,
            input.annualReturnPct,
            total
          )
          const req =
            targetHorizonMonths !== null
              ? calculateRequiredMonthlySavings(
                  input.existingSavings,
                  input.annualReturnPct,
                  total,
                  targetHorizonMonths
                ).requiredMonthly
              : null
          return {
            ratioPct: ratio,
            baseDownPayment: base,
            estimatedClosingFees,
            totalTarget: total,
            fundingGap: gap,
            monthsToReach: m,
            yearsPart: m === null ? null : Math.floor(m / 12),
            monthsPart: m === null ? null : m % 12,
            requiredMonthlyForHorizon: req,
            isCurrentRatio:
              input.targetMode === 'ratio' &&
              Math.abs(input.downPaymentRatioPct - ratio) < 0.01,
          }
        })
      : []

  // Build yearly cumulative savings series (Year 0 to N)
  const reachYearsCeil =
    monthsToReach !== null ? Math.ceil(monthsToReach / 12) : 0
  const horizonYearsCeil =
    targetHorizonMonths !== null ? Math.ceil(targetHorizonMonths / 12) : 0
  const chartYears = Math.max(
    3,
    Math.min(
      30,
      Math.max(reachYearsCeil, horizonYearsCeil, monthsToReach === null ? 10 : 0)
    )
  )

  const monthlyRate = input.annualReturnPct / 100 / 12
  const showRecCurve =
    requiredMonthlyForTarget !== null &&
    Math.abs(requiredMonthlyForTarget - input.monthlySavings) > 1

  const yearlySeries: YearlySavingsPoint[] = []
  let curBalance = input.existingSavings
  let recBalance = input.existingSavings
  let cumPrincipal = input.existingSavings

  const initialProgress =
    totalTargetAmount <= 0
      ? 100
      : Math.min(100, round2((curBalance / totalTargetAmount) * 100))

  yearlySeries.push({
    year: 0,
    annualDeposit: 0,
    annualReturn: 0,
    cumulativePrincipal: round2(cumPrincipal),
    cumulativeSavings: round2(curBalance),
    recommendedCumulativeSavings: showRecCurve ? round2(recBalance) : null,
    targetLine: totalTargetAmount,
    remainingGap: round2(Math.max(0, totalTargetAmount - curBalance)),
    progressPct: initialProgress,
  })

  for (let year = 1; year <= chartYears; year++) {
    const startCur = curBalance
    const annualDeposit = round2(input.monthlySavings * 12)
    for (let m = 0; m < 12; m++) {
      curBalance = curBalance * (1 + monthlyRate) + input.monthlySavings
      if (showRecCurve && requiredMonthlyForTarget !== null) {
        recBalance =
          recBalance * (1 + monthlyRate) + requiredMonthlyForTarget
      }
    }
    cumPrincipal += annualDeposit
    const annualReturn = round2(Math.max(0, curBalance - startCur - annualDeposit))
    const progress =
      totalTargetAmount <= 0
        ? 100
        : Math.min(100, round2((curBalance / totalTargetAmount) * 100))

    yearlySeries.push({
      year,
      annualDeposit,
      annualReturn,
      cumulativePrincipal: round2(cumPrincipal),
      cumulativeSavings: round2(curBalance),
      recommendedCumulativeSavings: showRecCurve ? round2(recBalance) : null,
      targetLine: totalTargetAmount,
      remainingGap: round2(Math.max(0, totalTargetAmount - curBalance)),
      progressPct: progress,
    })
  }

  return {
    targetMode: input.targetMode,
    housePrice: round2(input.housePrice),
    downPaymentRatioPct: round2(input.downPaymentRatioPct),
    effectiveRatioPct,
    closingFeeRatePct: round2(input.closingFeeRatePct),
    baseDownPayment,
    estimatedClosingFees,
    totalTargetAmount,
    existingSavings: round2(input.existingSavings),
    fundingGap,
    surplusAmount,
    alreadyCovered,
    monthlySavings: round2(input.monthlySavings),
    annualReturnPct: round2(input.annualReturnPct),
    monthsToReach,
    reachYearsPart,
    reachMonthsPart,
    targetYears: input.targetYears,
    targetHorizonMonths,
    requiredMonthlyForTarget,
    monthlyDiffToTarget,
    projectedBalanceAtHorizon,
    horizonGap,
    horizonSurplus,
    alreadyCoveredByGrowthInHorizon,
    isLongHorizon,
    housePriceGrowthRiskExtra,
    recommendedRenovationReserve,
    conclusionLevel,
    ratioComparisons,
    yearlySeries,
  }
}

export function parseAndCalculateDownPaymentPlan(
  raw: DownPaymentPlannerRawInput
): DownPaymentPlannerOutcome {
  const parsed = parseAndValidateDownPaymentInput(raw)
  if ('errors' in parsed) {
    return { ok: false, errors: parsed.errors }
  }
  return { ok: true, data: calculateDownPaymentPlan(parsed.input) }
}
