export type DepositMode = 'lump-sum' | 'regular'
export type InterestType = 'simple' | 'compound'
export type TermUnit = 'months' | 'years'

export type RatePresetId =
  | 'demand'
  | 'fixed-3m'
  | 'fixed-6m'
  | 'fixed-1y'
  | 'fixed-2y'
  | 'fixed-3y'
  | 'fixed-5y'

export interface DepositRatePreset {
  id: RatePresetId
  ratePercent: number
  termValue: number | null
  termUnit: TermUnit | null
}

export const DEPOSIT_RATE_PRESETS: DepositRatePreset[] = [
  { id: 'demand', ratePercent: 0.35, termValue: null, termUnit: null },
  { id: 'fixed-3m', ratePercent: 1.1, termValue: 3, termUnit: 'months' },
  { id: 'fixed-6m', ratePercent: 1.3, termValue: 6, termUnit: 'months' },
  { id: 'fixed-1y', ratePercent: 1.5, termValue: 1, termUnit: 'years' },
  { id: 'fixed-2y', ratePercent: 2.1, termValue: 2, termUnit: 'years' },
  { id: 'fixed-3y', ratePercent: 2.75, termValue: 3, termUnit: 'years' },
  { id: 'fixed-5y', ratePercent: 2.75, termValue: 5, termUnit: 'years' },
]

export const MIN_TERM_MONTHS = 3
export const MAX_TERM_MONTHS = 60
export const MAX_AMOUNT = 1_000_000_000
export const MAX_RATE_PERCENT = 100

export interface DepositInterestInput {
  mode: DepositMode
  interestType: InterestType
  /** Principal for lump-sum mode, or monthly deposit for regular mode */
  amount: number
  termValue: number
  termUnit: TermUnit
  /** Annual interest rate in percentage, e.g. 1.5 for 1.5% */
  annualRatePercent: number
}

export interface DepositPeriodRow {
  period: number
  monthsElapsed: number
  depositThisPeriod: number
  cumulativePrincipal: number
  periodInterest: number
  cumulativeInterest: number
  totalAmount: number
}

export interface InterestComparisonSummary {
  totalInterest: number
  finalAmount: number
  avgMonthlyInterest: number
}

export interface DepositInterestResult {
  mode: DepositMode
  interestType: InterestType
  amount: number
  totalMonths: number
  annualRatePercent: number
  totalPrincipal: number
  totalInterest: number
  finalAmount: number
  avgMonthlyInterest: number
  principalRatio: number
  interestRatio: number
  effectiveAnnualYield: number
  simpleComparison: InterestComparisonSummary
  compoundComparison: InterestComparisonSummary
  compoundAdvantage: number
  schedule: DepositPeriodRow[]
}

export type DepositErrorCode =
  | 'invalid_amount'
  | 'zero_amount'
  | 'amount_out_of_range'
  | 'invalid_term'
  | 'term_out_of_range'
  | 'invalid_rate'
  | 'rate_out_of_range'

export type DepositCalculationOutput =
  | { ok: true; data: DepositInterestResult }
  | { ok: false; errors: DepositErrorCode[] }

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

function resolveTotalMonths(termValue: number, termUnit: TermUnit): number {
  if (!Number.isFinite(termValue)) return NaN
  const raw = termUnit === 'years' ? termValue * 12 : termValue
  // Guard floating-point drift like 0.25 * 12 or 1.5 * 12
  const rounded = Math.round(raw)
  return Math.abs(raw - rounded) < 1e-9 ? rounded : NaN
}

export function validateDepositInput(
  input: DepositInterestInput
): { errors: DepositErrorCode[]; totalMonths: number } {
  const errors: DepositErrorCode[] = []

  if (!Number.isFinite(input.amount) || input.amount < 0) {
    errors.push('invalid_amount')
  } else if (input.amount === 0) {
    errors.push('zero_amount')
  } else if (input.amount > MAX_AMOUNT) {
    errors.push('amount_out_of_range')
  }

  const totalMonths = resolveTotalMonths(input.termValue, input.termUnit)
  if (!Number.isFinite(totalMonths) || !Number.isInteger(totalMonths) || input.termValue <= 0) {
    errors.push('invalid_term')
  } else if (totalMonths < MIN_TERM_MONTHS || totalMonths > MAX_TERM_MONTHS) {
    errors.push('term_out_of_range')
  }

  if (!Number.isFinite(input.annualRatePercent) || input.annualRatePercent < 0) {
    errors.push('invalid_rate')
  } else if (input.annualRatePercent > MAX_RATE_PERCENT) {
    errors.push('rate_out_of_range')
  }

  return { errors, totalMonths }
}

function computeLumpSum(
  principal: number,
  totalMonths: number,
  annualRate: number,
  interestType: InterestType
): {
  summary: InterestComparisonSummary
  schedule: DepositPeriodRow[]
} {
  const schedule: DepositPeriodRow[] = []
  let balance = principal
  let cumulativeInterest = 0
  let monthsProcessed = 0
  let periodIndex = 0

  while (monthsProcessed < totalMonths) {
    periodIndex += 1
    const stepMonths = Math.min(12, totalMonths - monthsProcessed)
    monthsProcessed += stepMonths

    let periodInterest: number
    if (interestType === 'simple') {
      periodInterest = principal * annualRate * (stepMonths / 12)
      cumulativeInterest += periodInterest
      balance = principal + cumulativeInterest
    } else {
      periodInterest = balance * annualRate * (stepMonths / 12)
      cumulativeInterest += periodInterest
      balance += periodInterest
    }

    schedule.push({
      period: periodIndex,
      monthsElapsed: monthsProcessed,
      depositThisPeriod: periodIndex === 1 ? round2(principal) : 0,
      cumulativePrincipal: round2(principal),
      periodInterest: round2(periodInterest),
      cumulativeInterest: round2(cumulativeInterest),
      totalAmount: round2(balance),
    })
  }

  const totalInterest = round2(cumulativeInterest)
  const finalAmount = round2(principal + totalInterest)
  const avgMonthlyInterest = round2(totalInterest / totalMonths)

  return {
    summary: { totalInterest, finalAmount, avgMonthlyInterest },
    schedule,
  }
}

function computeRegular(
  monthlyDeposit: number,
  totalMonths: number,
  annualRate: number,
  interestType: InterestType
): {
  summary: InterestComparisonSummary
  schedule: DepositPeriodRow[]
} {
  const schedule: DepositPeriodRow[] = []
  const monthlyRate = annualRate / 12
  let compoundedBase = 0
  let accruedInYear = 0
  let cumulativePrincipal = 0
  let cumulativeInterest = 0

  for (let m = 1; m <= totalMonths; m++) {
    cumulativePrincipal += monthlyDeposit

    let periodInterest: number
    if (interestType === 'simple') {
      // Standard 零存整取积数法: each deposit at start of month earns simple monthly rate
      periodInterest = cumulativePrincipal * monthlyRate
      cumulativeInterest += periodInterest
    } else {
      // Annual compounding: deposits in current year accrue simple monthly interest on
      // compoundedBase + current year's deposits, and settle/compound every 12 months.
      compoundedBase += monthlyDeposit
      periodInterest = compoundedBase * monthlyRate
      accruedInYear += periodInterest
      cumulativeInterest += periodInterest

      if (m % 12 === 0) {
        compoundedBase += accruedInYear
        accruedInYear = 0
      }
    }

    const totalAmount = cumulativePrincipal + cumulativeInterest

    schedule.push({
      period: m,
      monthsElapsed: m,
      depositThisPeriod: round2(monthlyDeposit),
      cumulativePrincipal: round2(cumulativePrincipal),
      periodInterest: round2(periodInterest),
      cumulativeInterest: round2(cumulativeInterest),
      totalAmount: round2(totalAmount),
    })
  }

  const totalInterest = round2(cumulativeInterest)
  const finalAmount = round2(cumulativePrincipal + totalInterest)
  const avgMonthlyInterest = round2(totalInterest / totalMonths)

  return {
    summary: { totalInterest, finalAmount, avgMonthlyInterest },
    schedule,
  }
}

/**
 * Calculate bank deposit interest for both Lump-Sum (整存整取) and
 * Regular Monthly Deposit (零存整取) under Simple or Annual Compounding.
 */
export function calculateDepositInterest(
  input: DepositInterestInput
): DepositCalculationOutput {
  const { errors, totalMonths } = validateDepositInput(input)
  if (errors.length > 0) {
    return { ok: false, errors }
  }

  const annualRate = input.annualRatePercent / 100

  const simpleRes =
    input.mode === 'lump-sum'
      ? computeLumpSum(input.amount, totalMonths, annualRate, 'simple')
      : computeRegular(input.amount, totalMonths, annualRate, 'simple')

  const compoundRes =
    input.mode === 'lump-sum'
      ? computeLumpSum(input.amount, totalMonths, annualRate, 'compound')
      : computeRegular(input.amount, totalMonths, annualRate, 'compound')

  const active = input.interestType === 'simple' ? simpleRes : compoundRes
  const totalPrincipal = round2(
    input.mode === 'lump-sum' ? input.amount : input.amount * totalMonths
  )
  const finalAmount = active.summary.finalAmount
  const totalInterest = active.summary.totalInterest

  const principalRatio =
    finalAmount > 0 ? round2((totalPrincipal / finalAmount) * 100) : 0
  const interestRatio = finalAmount > 0 ? round2(100 - principalRatio) : 0

  const years = totalMonths / 12
  const effectiveAnnualYield =
    totalPrincipal > 0 && years > 0
      ? round2(((totalInterest / totalPrincipal) / years) * 100)
      : 0

  const compoundAdvantage = round2(
    compoundRes.summary.totalInterest - simpleRes.summary.totalInterest
  )

  return {
    ok: true,
    data: {
      mode: input.mode,
      interestType: input.interestType,
      amount: round2(input.amount),
      totalMonths,
      annualRatePercent: input.annualRatePercent,
      totalPrincipal,
      totalInterest,
      finalAmount,
      avgMonthlyInterest: active.summary.avgMonthlyInterest,
      principalRatio,
      interestRatio,
      effectiveAnnualYield,
      simpleComparison: simpleRes.summary,
      compoundComparison: compoundRes.summary,
      compoundAdvantage,
      schedule: active.schedule,
    },
  }
}
